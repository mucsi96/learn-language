//! Has the chat models find the sentences in areas of a source's pages.

use axum::Json;
use axum::extract::State;
use serde::{Deserialize, Serialize};
use tokio::task::spawn_blocking;

use super::areas::{self, SelectedArea, Selection};
use super::pdf_page;
use crate::ai::AiClient;
use crate::auth::CreateDeck;
use crate::cards;
use crate::chat_answers;
use crate::chat_model_settings::ChatTask;
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::extract;
use crate::sources::{self, CardType};

mod question;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct SentencesRequest {
    source_id: String,
    /// In the order the models get their pictures.
    areas: Vec<SelectedArea>,
}

/// The sentences found, as the learner's page gets them.
#[derive(Serialize)]
pub struct SentencesAnswer {
    sentences: Vec<FoundSentence>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct FoundSentence {
    /// In German, as it is printed.
    sentence: String,
    /// The identifier that the sentence's card has, if there is one.
    card_id: String,
    /// The name of the model that found it.
    extraction_model: &'static str,
}

/// The complete sentences in areas of a source's pages, all areas together, by the
/// answer of the models enabled for extraction that counts.
/// A request that makes no sense, such as one for a source without sentence cards,
/// is refused before any model is asked.
pub async fn find(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    State(pool): State<DbPool>,
    State(ai): State<AiClient>,
    extract::Json(request): extract::Json<SentencesRequest>,
) -> Result<Json<SentencesAnswer>, AppError> {
    let SentencesRequest { source_id, areas } = request;
    let Selection { pdfs, areas, .. } = areas::locate(&mut conn, &source_id, areas).await?;
    let holds_sentences = sources::holds_card_type(&mut conn, &source_id, CardType::Speech).await?;
    if !holds_sentences.ok_or(AppError::NotFound)? {
        return Err(AppError::Invalid(
            "The source does not hold sentence cards".into(),
        ));
    }
    let level = sources::language_level(&mut conn, &source_id)
        .await?
        .ok_or(AppError::Invalid("The source has no language level".into()))?;
    let models = super::extraction_models(&mut conn).await?;
    // Returned to the pool: a connection is not kept while the models think.
    drop(conn);
    let pictures = spawn_blocking(move || pdf_page::pictures(pdfs, &areas)).await??;
    let answer = chat_answers::best_answer(
        &ai,
        &pool,
        &models,
        ChatTask::Extraction,
        question::question(pictures, level),
        question::read_sentences,
    )
    .await?;
    let sentences = answer
        .content
        .into_iter()
        .map(|sentence| FoundSentence {
            card_id: cards::sentence_id(&sentence),
            sentence,
            extraction_model: answer.model.name,
        })
        .collect();
    Ok(Json(SentencesAnswer { sentences }))
}
