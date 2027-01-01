//! Has the chat models find the sentences in areas of a source's pages, as they are
//! printed or with their blanks filled in as gaps.

use axum::Json;
use axum::extract::State;
use serde::{Deserialize, Serialize};
use tokio::task::spawn_blocking;

use super::areas::{self, SelectedArea, Selection};
use super::pdf_page;
use crate::ai::{AiClient, Picture};
use crate::auth::CreateDeck;
use crate::cards;
use crate::chat_answers::{self, Question};
use crate::chat_model_settings::ChatTask;
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::extract;
use crate::sources::{self, CardType, LanguageLevel};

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
    /// In German, as it is printed; for grammar cards with each gap in square brackets.
    sentence: String,
    /// The identifier that the sentence's card has, if there is one.
    card_id: String,
    /// The name of the model that found it.
    extraction_model: &'static str,
}

/// The complete sentences in areas of a source's pages, for sentence cards.
pub async fn find(
    _: CreateDeck,
    conn: DbConn,
    State(pool): State<DbPool>,
    State(ai): State<AiClient>,
    extract::Json(request): extract::Json<SentencesRequest>,
) -> Result<Json<SentencesAnswer>, AppError> {
    find_for(
        CardType::Speech,
        question::question,
        conn,
        &pool,
        &ai,
        request,
    )
    .await
}

/// The complete sentences in areas of a source's pages with their printed blanks
/// filled in as gaps, for grammar cards.
pub async fn find_for_grammar(
    _: CreateDeck,
    conn: DbConn,
    State(pool): State<DbPool>,
    State(ai): State<AiClient>,
    extract::Json(request): extract::Json<SentencesRequest>,
) -> Result<Json<SentencesAnswer>, AppError> {
    find_for(
        CardType::Grammar,
        question::grammar_question,
        conn,
        &pool,
        &ai,
        request,
    )
    .await
}

/// The sentences for cards of `card_type` in the requested areas, all areas together,
/// by the answer to `question` that counts of the models enabled for extraction.
/// A request that makes no sense, such as one for a source without cards of that
/// type, is refused before any model is asked.
async fn find_for(
    card_type: CardType,
    question: fn(Vec<Picture>, LanguageLevel) -> Question,
    DbConn(mut conn): DbConn,
    pool: &DbPool,
    ai: &AiClient,
    SentencesRequest { source_id, areas }: SentencesRequest,
) -> Result<Json<SentencesAnswer>, AppError> {
    let Selection { pdfs, areas, .. } = areas::locate(&mut conn, &source_id, areas).await?;
    super::require_card_type(&mut conn, &source_id, card_type).await?;
    let level = sources::language_level(&mut conn, &source_id)
        .await?
        .ok_or(AppError::Invalid("The source has no language level".into()))?;
    let models = super::extraction_models(&mut conn).await?;
    // Returned to the pool: a connection is not kept while the models think.
    drop(conn);
    let pictures = spawn_blocking(move || pdf_page::pictures(pdfs, &areas)).await??;
    let answer = chat_answers::best_answer(
        ai,
        pool,
        &models,
        ChatTask::Extraction,
        question(pictures, level),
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
