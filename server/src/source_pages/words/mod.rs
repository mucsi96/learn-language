//! Has the chat models find the words in areas of a page.

use axum::Json;
use axum::extract::State;
use serde::Deserialize;
use tokio::task::spawn_blocking;

use super::pdf_page::{self, Area, Undrawable, Unreadable};
use crate::ai::AiClient;
use crate::auth::CreateDeck;
use crate::chat_answers;
use crate::chat_model_settings::{self, ChatTask};
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::extract;
use crate::{documents, known_words, sources};

mod question;

use question::FoundWords;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct WordsRequest {
    source_id: String,
    /// The PDF shown. Required, as another one may have been opened since.
    file_name: String,
    /// The number of the page, from 1.
    page: usize,
    areas: Vec<Area>,
}

/// The words in the areas of a page, all areas together, by the answer of the
/// models enabled for extraction that counts, without those the learner knows.
/// A request that makes no sense is refused before any model is asked.
pub async fn find(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    State(pool): State<DbPool>,
    State(ai): State<AiClient>,
    extract::Json(request): extract::Json<WordsRequest>,
) -> Result<Json<FoundWords>, AppError> {
    let WordsRequest {
        source_id,
        file_name,
        page,
        areas,
    } = request;
    if areas.is_empty() {
        return Err(AppError::Invalid("No area is selected".into()));
    }
    let task = ChatTask::Extraction;
    let document = sources::document_to_show(&mut conn, &source_id, Some(&file_name))
        .await?
        .ok_or(AppError::NotFound)?;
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
    let pdf = documents::content(&mut conn, &document.file_name)
        .await?
        .ok_or(AppError::NotFound)?;
    // Returned to the pool: a connection is not kept while the models think.
    drop(conn);
    let pictures = spawn_blocking(move || pdf_page::pictures(pdf, page, &areas)).await??;
    let question = question::question(pictures, layout);
    let answer =
        chat_answers::best_answer(&ai, &pool, &models, task, question, question::read_words)
            .await?;
    // Only now: words can become known while the models think.
    let mut conn = pool.get().await?;
    let known = known_words::store::words(&mut conn).await?;
    Ok(Json(answer.content.without(&known.into_iter().collect())))
}

impl From<Undrawable> for AppError {
    fn from(reason: Undrawable) -> Self {
        match reason {
            Undrawable::Unreadable => Unreadable.into(),
            Undrawable::NoSuchPage => Self::Invalid("The PDF has no such page".into()),
            Undrawable::OutsidePage => Self::Invalid("An area reaches beyond the page".into()),
        }
    }
}
