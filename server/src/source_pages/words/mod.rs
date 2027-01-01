//! Has the chat models find the words in areas of a source's pages.

use axum::Json;
use axum::extract::State;
use futures_util::future;
use serde::{Deserialize, Serialize};
use tokio::task::spawn_blocking;

use super::areas::{self, SelectedArea, Selection};
use super::pdf_page;
use crate::ai::AiClient;
use crate::auth::CreateDeck;
use crate::chat_answers;
use crate::chat_model_settings::{self, ChatTask, TaskModels};
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::extract;
use crate::{cards, known_words, sources};

mod question;

use question::FoundWord;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct WordsRequest {
    source_id: String,
    /// In the order the models get their pictures.
    areas: Vec<SelectedArea>,
}

/// The words found, as the learner's page gets them.
#[derive(Serialize)]
pub struct WordsAnswer {
    words: Vec<TranslatedWord>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct TranslatedWord {
    #[serde(flatten)]
    found: FoundWord,
    /// The name of the model that found it.
    extraction_model: &'static str,
    /// `null` when the word could not be translated.
    translation: Option<Translation>,
}

/// A found word in Hungarian.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Translation {
    /// The identifier that the word's card has, if there is one.
    card_id: String,
    /// What the identifiers of cards that may be duplicates of the word's begin with.
    card_id_prefix: String,
    word: String,
    /// In the order of the word's examples.
    examples: Vec<String>,
    /// The name of the model that gave all of these.
    model: &'static str,
}

/// The words in areas of a source's pages, all areas together, by the answer of the
/// models enabled for extraction that counts, without those the learner knows. Each
/// is translated into Hungarian with its examples, which gives the identifier of its
/// card.
/// A request that makes no sense is refused before any model is asked.
pub async fn find(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    State(pool): State<DbPool>,
    State(ai): State<AiClient>,
    extract::Json(request): extract::Json<WordsRequest>,
) -> Result<Json<WordsAnswer>, AppError> {
    let WordsRequest { source_id, areas } = request;
    let Selection { pdfs, areas, .. } = areas::locate(&mut conn, &source_id, areas).await?;
    let task = ChatTask::Extraction;
    let models = chat_model_settings::task_models(&mut conn, task)
        .await?
        .ok_or(AppError::Conflict(
            "No primary chat model configured for Extraction".into(),
        ))?;
    let layout = sources::word_layout(&mut conn, &source_id)
        .await?
        .ok_or(AppError::Invalid(
            "The source has no format type or no language level".into(),
        ))?;
    // Returned to the pool: a connection is not kept while the models think.
    drop(conn);
    let pictures = spawn_blocking(move || pdf_page::pictures(pdfs, &areas)).await??;
    let question = question::question(pictures, layout);
    let answer =
        chat_answers::best_answer(&ai, &pool, &models, task, question, question::read_words)
            .await?;
    // Only now: words can become known while the models think.
    let mut conn = pool.get().await?;
    let known = known_words::store::words(&mut conn).await?;
    let found = answer.content.without(&known.into_iter().collect()).words;
    let translators = chat_model_settings::task_models(&mut conn, ChatTask::Translation).await?;
    drop(conn);
    let words = future::join_all(found.into_iter().map(async |found| {
        let translation = match &translators {
            Some(models) => translation(&ai, &pool, models, &found).await,
            None => None,
        };
        TranslatedWord {
            found,
            extraction_model: answer.model.name,
            translation,
        }
    }))
    .await;
    Ok(Json(WordsAnswer { words }))
}

/// The `found` word and its examples in Hungarian. `None` when no model could
/// translate them: the word is found all the same, and the failures are logged where
/// the models are asked.
async fn translation(
    ai: &AiClient,
    pool: &DbPool,
    models: &TaskModels,
    found: &FoundWord,
) -> Option<Translation> {
    let FoundWord { word, examples, .. } = found;
    let answer = cards::hungarian_translation(ai, pool, models, word, examples)
        .await
        .ok()?;
    let mut translations = answer.content.into_iter();
    let translated_word = translations.next()?;
    Some(Translation {
        card_id: cards::word_id(word, &translated_word),
        card_id_prefix: cards::word_id_prefix(word),
        word: translated_word,
        examples: translations.collect(),
        model: answer.model.name,
    })
}
