//! Has the chat models find the words in areas of a source's pages.

use axum::Json;
use axum::extract::State;
use futures_util::future;
use serde::{Deserialize, Serialize};
use tokio::task::spawn_blocking;

use super::pdf_page::{self, Area, PlacedArea, Undrawable, Unreadable};
use crate::ai::AiClient;
use crate::auth::CreateDeck;
use crate::chat_answers;
use crate::chat_model_settings::{self, ChatTask, TaskModels};
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::extract;
use crate::{cards, documents, known_words, sources};

mod question;

use question::FoundWord;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct WordsRequest {
    source_id: String,
    /// In the order the models get their pictures.
    areas: Vec<SelectedArea>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct SelectedArea {
    /// The PDF it was selected on, one of the source's.
    file_name: String,
    /// The number of its page, from 1.
    page: usize,
    edges: Area,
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
    if areas.is_empty() {
        return Err(AppError::Invalid("No area is selected".into()));
    }
    let task = ChatTask::Extraction;
    let (file_names, areas) = by_pdf(areas);
    for file_name in &file_names {
        sources::document_to_show(&mut conn, &source_id, Some(file_name))
            .await?
            .ok_or(AppError::NotFound)?;
    }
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
    let mut pdfs = Vec::with_capacity(file_names.len());
    for file_name in &file_names {
        let pdf = documents::content(&mut conn, file_name).await?;
        pdfs.push(pdf.ok_or(AppError::NotFound)?);
    }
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
        word: translated_word,
        examples: translations.collect(),
        model: answer.model.name,
    })
}

/// The file names of the PDFs that the areas are on, each once, and the areas in
/// their order, which name their PDF by its position there.
fn by_pdf(areas: Vec<SelectedArea>) -> (Vec<String>, Vec<PlacedArea>) {
    let mut file_names: Vec<String> = Vec::new();
    let areas = areas
        .into_iter()
        .map(|area| {
            let known = file_names.iter().position(|name| *name == area.file_name);
            let pdf = known.unwrap_or_else(|| {
                file_names.push(area.file_name);
                file_names.len() - 1
            });
            PlacedArea {
                pdf,
                page: area.page,
                edges: area.edges,
            }
        })
        .collect();
    (file_names, areas)
}

impl From<Undrawable> for AppError {
    fn from(reason: Undrawable) -> Self {
        match reason {
            Undrawable::Unreadable => Unreadable.into(),
            Undrawable::NoSuchPage => Self::Invalid("The PDF has no such page".into()),
            Undrawable::OutsidePage => Self::Invalid("An area reaches beyond its page".into()),
        }
    }
}
