//! Completes a draft card and tells the learner how it went as an event stream
//! that lasts as long as the work.

use axum::extract::State;
use axum::response::Sse;
use axum::response::sse::{Event, KeepAlive};
use chrono::Utc;
use futures_util::{Stream, future, stream};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use tokio::sync::{mpsc, watch};
use tokio::task::JoinSet;

use self::draft::{Classification, SentenceDraft, WordDraft};
use self::questions::{Language, Speaker};
use super::{Readiness, UnknownStoredValue, WordType, store};
use crate::ai::AiClient;
use crate::auth::CreateDeck;
use crate::chat_answers::{self, AllFailed, BestAnswer, Failure, Question};
use crate::chat_model_settings::{self, ChatModel, ChatTask, TaskModels};
use crate::db::DbPool;
use crate::error::AppError;
use crate::extract;
use crate::images::{self, ImageCalls, NewPicture};
use crate::sources::CardType;
use crate::usage_limits::{self, Kind, Turns};

mod draft;
mod questions;

pub(crate) use questions::WordTranslation;

const NO_CLASSIFICATION_MODEL: &str = "No primary chat model configured for Classification";
pub(crate) const NO_TRANSLATION_MODEL: &str = "No primary chat model configured for Translation";

/// The draft a learner asks to complete.
#[derive(Deserialize)]
pub struct CardToComplete {
    id: String,
}

/// What the learner is told about a card's completion. Every stream ends with
/// `Completed` or `Failed`. A card's `text` is what the learner knows it by:
/// its German word or sentence, or a simple card's front.
#[derive(Serialize)]
#[serde(
    tag = "type",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
enum CompletionEvent {
    /// The models are being asked for `step`. Told again whenever the number of
    /// pictures being drawn or waiting changes.
    Progress {
        text: String,
        step: Step,
        /// How many pictures of the card are being drawn.
        active_images: usize,
        /// How many have their scene but wait for their image model to be asked.
        waiting_images: usize,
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
    /// Everything a vocabulary card misses, in all languages at the same time.
    Translations,
    /// Who says the card's sentences.
    Speakers,
    /// Pictures of the card's sentence or examples, with the scenes they show.
    Images,
    /// A sentence in one language.
    #[serde(untagged)]
    Translation(Language),
}

/// Completes a draft. Whatever keeps it from being completed is told as an
/// event, too. When the learner leaves, the stream is dropped and the work
/// with it, so the card stays a draft.
///
/// The query names the card, so the request has no body: this answer begins at
/// once, and a gateway still sending a body then may cut the connection.
pub async fn complete(
    _: CreateDeck,
    State(pool): State<DbPool>,
    State(ai): State<AiClient>,
    State(turns): State<Turns>,
    extract::Query(CardToComplete { id }): extract::Query<CardToComplete>,
) -> Sse<impl Stream<Item = Result<Event, axum::Error>>> {
    let (sender, events) = mpsc::channel(1);
    let mut work = JoinSet::new();
    work.spawn(async move {
        let outcome = match complete_draft(&ai, &pool, &turns, &id, &sender).await {
            Ok(text) => CompletionEvent::Completed { text },
            Err(error) => CompletionEvent::Failed {
                reason: error.report().1.into_owned(),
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
/// gets what the models tell about it and waits in review, a vocabulary or
/// sentence card with new pictures. Each step is told to `events` as it begins.
/// Returns what the learner knows the card by.
async fn complete_draft(
    ai: &AiClient,
    pool: &DbPool,
    turns: &Turns,
    id: &str,
    events: &mpsc::Sender<CompletionEvent>,
) -> Result<String, AppError> {
    let mut conn = pool.get().await?;
    let store::Draft { card_type, data } = store::find_draft(&mut conn, id).await?;
    let card_type = CardType::parse(&card_type)
        .ok_or_else(|| AppError::internal(UnknownStoredValue::CardType(card_type)))?;
    // Not kept while the models think.
    drop(conn);
    let unusable = |reason: &'static str| AppError::Conflict(reason.into());
    // Made last, so a card that fails before costs no picture.
    let mut pictures = Vec::new();
    let (text, completed, readiness) = match card_type {
        CardType::Simple => {
            let front = data["frontText"].as_str();
            let text = front.filter(|front| !front.trim().is_empty()).unwrap_or(id);
            (text, data.clone(), Readiness::Ready)
        }
        CardType::Vocabulary => {
            let draft = WordDraft::read(&data).map_err(unusable)?;
            let completed = complete_word(ai, pool, &draft, events).await?;
            let (word, examples) = (draft.word(), draft.examples());
            pictures = make_pictures(ai, pool, turns, word, examples, events).await?;
            let completed = draft::replace_pictures(completed, &pictures);
            (draft.word(), completed, Readiness::InReview)
        }
        CardType::Speech | CardType::Grammar => {
            let draft = SentenceDraft::read(card_type, &data).map_err(unusable)?;
            let translations = translate_sentence(ai, pool, &draft, events).await?;
            let (sentence, asked) = (draft.sentence(), [draft.question_text()]);
            // Only now: without a primary model, the translations are still asked for.
            let classifiers =
                task_models(pool, ChatTask::Classification, NO_CLASSIFICATION_MODEL).await?;
            let speakers = speakers(ai, pool, &classifiers, sentence, &asked, events).await?;
            let mut completed = draft::note_speakers(draft.completed(&translations), &speakers);
            if card_type == CardType::Speech {
                pictures = make_pictures(ai, pool, turns, sentence, &[sentence], events).await?;
                completed = draft::replace_pictures(completed, &pictures);
            }
            (sentence, completed, Readiness::InReview)
        }
    };
    let pictures: Vec<_> = pictures.into_iter().flatten().collect();
    let mut conn = pool.get().await?;
    let now = Utc::now().naive_utc();
    store::complete(&mut conn, id, &data, &completed, &pictures, readiness, now).await?;
    Ok(text.to_owned())
}

/// Tells the learner that the models are about to be asked for `step` of the
/// card known by `text`.
async fn begin(events: &mpsc::Sender<CompletionEvent>, text: &str, step: Step) {
    tell_progress(events, text, step, ImageCalls::default()).await;
}

/// Tells the learner how far `step` of the card known by `text` is.
async fn tell_progress(
    events: &mpsc::Sender<CompletionEvent>,
    text: &str,
    step: Step,
    images: ImageCalls,
) {
    let progress = CompletionEvent::Progress {
        text: text.to_owned(),
        step,
        active_images: images.active,
        waiting_images: images.waiting,
    };
    // Fails only when nobody listens any more.
    let _ = events.send(progress).await;
}

/// Has the models classify the draft's word, then translate what it misses and
/// then tell who says its examples. Returns the content to store.
async fn complete_word(
    ai: &AiClient,
    pool: &DbPool,
    draft: &WordDraft<'_>,
    events: &mpsc::Sender<CompletionEvent>,
) -> Result<Value, AppError> {
    // Both before the first question, so a card that lacks a primary model costs nothing.
    let classifiers = task_models(pool, ChatTask::Classification, NO_CLASSIFICATION_MODEL).await?;
    let translators = if draft.missing().is_empty() {
        None
    } else {
        Some(task_models(pool, ChatTask::Translation, NO_TRANSLATION_MODEL).await?)
    };
    let classification = classify(ai, pool, &classifiers, draft, events).await?;
    let translations = match translators {
        Some(models) => translate_word(ai, pool, &models, draft, events).await?,
        None => Vec::new(),
    };
    let (word, examples) = (draft.word(), draft.examples());
    let speakers = speakers(ai, pool, &classifiers, word, examples, events).await?;
    let completed = draft.completed(&classification, &translations);
    Ok(draft::note_speakers(completed, &speakers))
}

/// Has the models tell the word type of the draft's word and then, only for a
/// noun, its gender.
async fn classify(
    ai: &AiClient,
    pool: &DbPool,
    models: &TaskModels,
    draft: &WordDraft<'_>,
    events: &mpsc::Sender<CompletionEvent>,
) -> Result<Classification, AppError> {
    let task = ChatTask::Classification;
    let (word, examples) = (draft.word(), draft.examples());

    begin(events, word, Step::WordType).await;
    let question = questions::word_type(word, examples);
    let word_type = ask(ai, pool, models, task, question, questions::read_word_type).await?;
    if word_type.content != WordType::Noun {
        let gender = None;
        return Ok(Classification { word_type, gender });
    }

    begin(events, word, Step::Gender).await;
    let question = questions::gender(word, examples);
    let gender = ask(ai, pool, models, task, question, questions::read_gender).await?;
    let gender = Some(gender.content);
    Ok(Classification { word_type, gender })
}

/// Has the models translate what the draft's word and examples miss, into all
/// languages at the same time. Returns the answers in the order of what is
/// missing.
async fn translate_word(
    ai: &AiClient,
    pool: &DbPool,
    models: &TaskModels,
    draft: &WordDraft<'_>,
    events: &mpsc::Sender<CompletionEvent>,
) -> Result<Vec<BestAnswer<Vec<String>>>, AppError> {
    let (word, examples) = (draft.word(), draft.examples());
    begin(events, word, Step::Translations).await;
    let answers = draft.missing().iter().map(|missing| {
        let (language, count) = (missing.language, missing.texts.len());
        let question = questions::word_translations(language, word, examples, &missing.texts);
        let read = move |text: &str| questions::read_translations(language, count, text);
        ask(ai, pool, models, ChatTask::Translation, question, read)
    });
    all_answers(answers).await
}

/// Has the `models` of Translation translate the German `word` into Hungarian, in
/// the sense its `examples` use, and these, too. Returns the word's translation,
/// followed by those of the examples in their order.
pub(crate) async fn hungarian_translation(
    ai: &AiClient,
    pool: &DbPool,
    models: &TaskModels,
    word: &str,
    examples: &[String],
) -> Result<BestAnswer<Vec<String>>, AllFailed> {
    let question = hungarian_question(word, examples);
    let count = 1 + examples.len();
    let read = move |text: &str| questions::read_translations(Language::Hungarian, count, text);
    chat_answers::best_answer(ai, pool, models, ChatTask::Translation, question, read).await
}

/// Has only `model`, the primary one of Translation, translate the German `word` into
/// Hungarian, in the sense its `examples` use, and these, too. An example it leaves
/// untranslated is no failure.
pub(crate) async fn primary_hungarian_translation(
    ai: &AiClient,
    pool: &DbPool,
    model: &ChatModel,
    word: &str,
    examples: &[String],
) -> Result<WordTranslation, Failure> {
    let question = hungarian_question(word, examples);
    let read = |text: &str| questions::read_word_translation(examples.len(), text);
    chat_answers::logged_answer(ai, pool, model, ChatTask::Translation, &question, read).await
}

/// Asks for the Hungarian translation of the German `word`, followed by those of its
/// `examples`.
fn hungarian_question(word: &str, examples: &[String]) -> Question {
    let examples: Vec<_> = examples.iter().map(String::as_str).collect();
    let texts = [&[word], examples.as_slice()].concat();
    questions::word_translations(Language::Hungarian, word, &examples, &texts)
}

/// Has the models translate the draft's sentence into each language it misses,
/// one after the other: the learner sees each step, and a failed one saves the
/// calls of the next.
async fn translate_sentence(
    ai: &AiClient,
    pool: &DbPool,
    draft: &SentenceDraft<'_>,
    events: &mpsc::Sender<CompletionEvent>,
) -> Result<Vec<(Language, BestAnswer<String>)>, AppError> {
    if draft.missing().is_empty() {
        return Ok(Vec::new());
    }
    let task = ChatTask::Translation;
    let models = task_models(pool, task, NO_TRANSLATION_MODEL).await?;
    let mut translations = Vec::new();
    for &language in draft.missing() {
        begin(events, draft.sentence(), Step::Translation(language)).await;
        let question = questions::sentence_translation(language, draft.question_text());
        let read = move |text: &str| questions::read_translations(language, 1, text)?.pop();
        let translation = ask(ai, pool, &models, task, question, read).await?;
        translations.push((language, translation));
    }
    Ok(translations)
}

/// Has the models tell who says each of the `sentences` of the card known by
/// `text`, about all of them at the same time. Returns the speakers in the order
/// of the sentences. Without sentences, there is nothing to ask.
async fn speakers(
    ai: &AiClient,
    pool: &DbPool,
    models: &TaskModels,
    text: &str,
    sentences: &[&str],
    events: &mpsc::Sender<CompletionEvent>,
) -> Result<Vec<Speaker>, AppError> {
    if sentences.is_empty() {
        return Ok(Vec::new());
    }
    begin(events, text, Step::Speakers).await;
    let answers = sentences.iter().map(|sentence| {
        let question = questions::speaker(sentence);
        let task = ChatTask::Classification;
        ask(ai, pool, models, task, question, questions::read_speaker)
    });
    let speakers = all_answers(answers).await?;
    Ok(speakers.into_iter().map(|answer| answer.content).collect())
}

/// Makes the pictures of each of the `sentences` of the card known by `text`,
/// all at the same time as far as `turns` allows, with every enabled image
/// model. Returns a list for each sentence, in their order, or no list when no
/// model is enabled, today's limit is already reached or none can describe the
/// scenes, which does not keep the card from being completed. Tells `events` how
/// many are being drawn and how many wait, whenever that changes.
async fn make_pictures(
    ai: &AiClient,
    pool: &DbPool,
    turns: &Turns,
    text: &str,
    sentences: &[&str],
    events: &mpsc::Sender<CompletionEvent>,
) -> Result<Vec<Vec<NewPicture>>, AppError> {
    if sentences.is_empty() {
        return Ok(Vec::new());
    }
    let mut conn = pool.get().await?;
    let models = images::pictures_to_make(&mut conn).await?;
    if models.is_empty() {
        return Ok(Vec::new());
    }
    let today = usage_limits::today(&mut conn, Kind::Images).await?;
    if today.is_reached() {
        tracing::warn!(reason = today.reason(), "no pictures");
        return Ok(Vec::new());
    }
    let task = ChatTask::ImageDescription;
    let Some(chat_model) = chat_model_settings::primary_model(&mut conn, task).await? else {
        tracing::warn!("no pictures: Image Description has no primary chat model");
        return Ok(Vec::new());
    };
    // Not kept while the models work.
    drop(conn);
    let (calls, mut changes) = watch::channel(ImageCalls::default());
    // Owns `calls`, so the changes end with the last drawing.
    let illustrate = async {
        let calls = calls;
        let illustrations = sentences.iter().map(|sentence| {
            images::illustrate(ai, pool, turns, chat_model, &models, sentence, &calls)
        });
        future::join_all(illustrations).await
    };
    let tell_changes = async {
        loop {
            let images = *changes.borrow_and_update();
            tell_progress(events, text, Step::Images, images).await;
            if changes.changed().await.is_err() {
                break;
            }
        }
    };
    let (pictures, ()) = tokio::join!(illustrate, tell_changes);
    Ok(pictures)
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

/// Waits for all `answers` to questions asked at the same time, also when one has
/// failed, and returns them in their order. When several fail, a billing refusal
/// is the failure returned: an ordinary one must not hide it.
async fn all_answers<T>(
    answers: impl Iterator<Item = impl Future<Output = Result<BestAnswer<T>, AppError>>>,
) -> Result<Vec<BestAnswer<T>>, AppError> {
    let mut answers = future::join_all(answers).await;
    if let Some(refused) = answers
        .iter()
        .position(|answer| matches!(answer, Err(AppError::ProviderBilling(_))))
    {
        answers.swap(0, refused);
    }
    answers.into_iter().collect()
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
        .map_err(AppError::from)
}
