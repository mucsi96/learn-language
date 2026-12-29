//! Completes a draft card and tells the learner how it went as an event stream
//! that lasts as long as the work.

use axum::extract::State;
use axum::response::Sse;
use axum::response::sse::{Event, KeepAlive};
use futures_util::{Stream, stream};
use serde::{Deserialize, Serialize};
use tokio::sync::mpsc;
use tokio::task::JoinSet;

use self::draft::{Classification, Draft, SentenceDraft, WordDraft};
use self::questions::Language;
use super::{Readiness, UnknownStoredValue, WordType, store};
use crate::ai::AiClient;
use crate::auth::CreateDeck;
use crate::chat_answers::{self, BestAnswer, Question};
use crate::chat_model_settings::{self, ChatTask, TaskModels};
use crate::db::DbPool;
use crate::error::AppError;
use crate::extract;
use crate::sources::CardType;

mod draft;
mod questions;

/// The draft a learner asks to complete.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct CardToComplete {
    id: String,
}

/// What the learner is told about a card's completion. Every stream ends with
/// `Completed` or `Failed`. A card's `text` is what the learner knows it by:
/// its German word or sentence, or a simple card's front.
#[derive(Serialize)]
#[serde(tag = "type", rename_all = "camelCase")]
enum CompletionEvent {
    /// The models are being asked for `step`.
    Progress {
        text: String,
        step: Step,
    },
    Completed {
        text: String,
    },
    Failed {
        /// Why the card stays an unchanged draft, as shown to the learner.
        reason: String,
    },
}

/// What the models are asked for while the learner waits.
#[derive(Serialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
enum Step {
    WordType,
    Gender,
    Hungarian,
    English,
}

impl From<Language> for Step {
    fn from(language: Language) -> Self {
        match language {
            Language::Hungarian => Self::Hungarian,
            Language::English => Self::English,
        }
    }
}

/// Completes a draft. Whatever keeps it from being completed is told as an
/// event, too. When the learner leaves, the stream is dropped and the work
/// with it, so the card stays a draft.
pub async fn complete(
    _: CreateDeck,
    State(pool): State<DbPool>,
    State(ai): State<AiClient>,
    extract::Json(CardToComplete { id }): extract::Json<CardToComplete>,
) -> Sse<impl Stream<Item = Result<Event, axum::Error>>> {
    let (sender, events) = mpsc::channel(1);
    let mut work = JoinSet::new();
    work.spawn(async move {
        let outcome = match complete_draft(&ai, &pool, &id, &sender).await {
            Ok(text) => CompletionEvent::Completed { text },
            Err(error) => CompletionEvent::Failed {
                reason: error.report().1.to_owned(),
            },
        };
        // Fails only when nobody listens any more.
        let _ = sender.send(outcome).await;
    });
    // The stream owns `work`: dropping a `JoinSet` aborts its tasks.
    let stream = stream::unfold((events, work), |(mut events, work)| async move {
        let event = events.recv().await?;
        Some((Event::default().json_data(event), (events, work)))
    });
    Sse::new(stream).keep_alive(KeepAlive::default())
}

/// Completes the draft `id`: a simple one is ready to study as it is, any other
/// gets what the models tell about it and waits in review. Each step is told to
/// `events` as it begins. Returns what the learner knows the card by.
async fn complete_draft(
    ai: &AiClient,
    pool: &DbPool,
    id: &str,
    events: &mpsc::Sender<CompletionEvent>,
) -> Result<String, AppError> {
    let mut conn = pool.get().await?;
    let store::Draft { card_type, data } = store::find_draft(&mut conn, id).await?;
    let card_type = CardType::parse(&card_type)
        .ok_or_else(|| AppError::internal(UnknownStoredValue::CardType(card_type)))?;
    if let CardType::Simple = card_type {
        store::complete(&mut conn, id, &data, &data, Readiness::Ready).await?;
        let front = data["frontText"].as_str();
        return Ok(front
            .filter(|front| !front.trim().is_empty())
            .unwrap_or(id)
            .to_owned());
    }
    let draft =
        Draft::read(card_type, &data).map_err(|reason| AppError::Conflict(reason.into()))?;
    // Not kept while the models think.
    drop(conn);
    let completed = match &draft {
        Draft::Word(word) => word.completed(&classify(ai, pool, word, events).await?),
        Draft::Sentence(sentence) => {
            sentence.completed(&missing_translations(ai, pool, sentence, events).await?)
        }
    };
    let mut conn = pool.get().await?;
    store::complete(&mut conn, id, &data, &completed, Readiness::InReview).await?;
    Ok(draft.text().to_owned())
}

/// Tells the learner that the models are about to be asked for `step` of the
/// card known by `text`.
async fn begin(events: &mpsc::Sender<CompletionEvent>, text: &str, step: Step) {
    let text = text.to_owned();
    // Fails only when nobody listens any more.
    let _ = events.send(CompletionEvent::Progress { text, step }).await;
}

/// Has the models tell the word type of the draft's word and then, only for a
/// noun, its gender.
async fn classify(
    ai: &AiClient,
    pool: &DbPool,
    draft: &WordDraft<'_>,
    events: &mpsc::Sender<CompletionEvent>,
) -> Result<Classification, AppError> {
    let task = ChatTask::Classification;
    let no_primary = "No primary chat model configured for Classification";
    let models = task_models(pool, task, no_primary).await?;
    let (word, examples) = (draft.word(), draft.examples());

    begin(events, word, Step::WordType).await;
    let question = questions::word_type(word, examples);
    let word_type = ask(ai, pool, &models, task, question, questions::read_word_type).await?;
    if word_type.content != WordType::Noun {
        let gender = None;
        return Ok(Classification { word_type, gender });
    }

    begin(events, word, Step::Gender).await;
    let question = questions::gender(word, examples);
    let gender = ask(ai, pool, &models, task, question, questions::read_gender).await?;
    let gender = Some(gender.content);
    Ok(Classification { word_type, gender })
}

/// Has the models translate the draft's sentence into each language it misses,
/// one after the other: the learner sees each step, and a failed one saves the
/// calls of the next.
async fn missing_translations(
    ai: &AiClient,
    pool: &DbPool,
    draft: &SentenceDraft<'_>,
    events: &mpsc::Sender<CompletionEvent>,
) -> Result<Vec<(Language, BestAnswer<String>)>, AppError> {
    if draft.missing().is_empty() {
        return Ok(Vec::new());
    }
    let task = ChatTask::Translation;
    let no_primary = "No primary chat model configured for Translation";
    let models = task_models(pool, task, no_primary).await?;
    let mut translations = Vec::new();
    for &language in draft.missing() {
        begin(events, draft.sentence(), language.into()).await;
        let question = questions::translation(language, draft.question_text());
        let read = move |text: &str| questions::read_translation(language, text);
        let translation = ask(ai, pool, &models, task, question, read).await?;
        translations.push((language, translation));
    }
    Ok(translations)
}

/// The models enabled for `task`, of which one has to be the primary one:
/// without it, the learner is told `no_primary`.
async fn task_models(
    pool: &DbPool,
    task: ChatTask,
    no_primary: &'static str,
) -> Result<TaskModels, AppError> {
    let mut conn = pool.get().await?;
    chat_model_settings::task_models(&mut conn, task)
        .await?
        .ok_or(AppError::Conflict(no_primary.into()))
}

/// Has all `models` answer `question` and returns the answer that counts, as
/// `read` finds it in the text.
async fn ask<T: Send + 'static>(
    ai: &AiClient,
    pool: &DbPool,
    models: &TaskModels,
    task: ChatTask,
    question: Question,
    read: impl FnOnce(&str) -> Option<T> + Copy + Send + 'static,
) -> Result<BestAnswer<T>, AppError> {
    chat_answers::best_answer(ai, pool, models, task, question, read)
        .await
        .map_err(|failed| AppError::Conflict(failed.to_string().into()))
}
