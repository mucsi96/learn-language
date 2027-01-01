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
    /// The identifier that its card has, if there is one; `null` when the word
    /// could not be translated.
    card_id: Option<String>,
}

/// The words in areas of a source's pages, all areas together, by the answer of the
/// models enabled for extraction that counts, without those the learner knows. Each
/// tells the identifier of its card, for which it is translated into Hungarian.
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
        let card_id = match &translators {
            Some(models) => card_id(&ai, &pool, models, &found).await,
            None => None,
        };
        TranslatedWord { found, card_id }
    }))
    .await;
    Ok(Json(WordsAnswer { words }))
}

/// The identifier that the `found` word's card has, by its translation. `None` when
/// no model could translate it: the word is found all the same, and the failures
/// are logged where the models are asked.
async fn card_id(
    ai: &AiClient,
    pool: &DbPool,
    models: &TaskModels,
    found: &FoundWord,
) -> Option<String> {
    let FoundWord { word, examples, .. } = found;
    let translation = cards::hungarian_translation(ai, pool, models, word, examples)
        .await
        .ok()?;
    Some(cards::word_id(word, &translation))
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
