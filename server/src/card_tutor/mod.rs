//! Answers the learner's questions about a card, as a teacher of German would,
//! and writes down those that are spoken.

use axum::extract::{DefaultBodyLimit, State};
use axum::routing::post;
use axum::{Json, Router};
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::ai::AiClient;
use crate::auth::ReadDecks;
use crate::cards;
use crate::chat_answers::{self, Failure};
use crate::chat_model_settings::{self, ChatTask};
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::extract;
use crate::sources;

mod question;
mod speech;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/card/explanation", post(explain))
        .route(
            "/transcription",
            post(speech::transcribe).layer(DefaultBodyLimit::max(speech::MAX_RECORDING_LEN)),
        )
}

/// The card a question is about.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CardQuery {
    /// The source's identifier, which may be empty.
    source_id: String,
    id: String,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct ExplanationRequest {
    question: AskedText,
    /// The conversation before the question, in its order.
    earlier: Vec<Exchange>,
}

/// An earlier question with its answer, if it got one.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Exchange {
    question: AskedText,
    answer: Option<String>,
}

/// What the learner asks: not blank, and without surrounding whitespace.
#[derive(Deserialize)]
#[serde(try_from = "String")]
struct AskedText(String);

impl TryFrom<String> for AskedText {
    type Error = &'static str;

    fn try_from(text: String) -> Result<Self, Self::Error> {
        let text = text.trim();
        if text.is_empty() {
            Err("there is no question to answer")
        } else {
            Ok(Self(text.to_owned()))
        }
    }
}

#[derive(Serialize)]
struct Explanation {
    answer: String,
}

/// Has the primary explanation model answer a question about the card as it is
/// stored now, given the conversation before it. No other model takes over when
/// it fails. A card the source does not hold is not found.
async fn explain(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
    State(pool): State<DbPool>,
    State(ai): State<AiClient>,
    extract::Query(CardQuery { source_id, id }): extract::Query<CardQuery>,
    extract::Json(ExplanationRequest { question, earlier }): extract::Json<ExplanationRequest>,
) -> Result<Json<Explanation>, AppError> {
    let task = ChatTask::Explanation;
    let (_, _, _, content) = cards::store::find(&mut conn, &source_id, &id)
        .await?
        .ok_or(AppError::NotFound)?;
    let language = sources::ai_language(&mut conn, &source_id)
        .await?
        .ok_or(AppError::NotFound)?;
    let model = chat_model_settings::primary_model(&mut conn, task)
        .await?
        .ok_or(AppError::Conflict(
            "No primary chat model configured for Explanation".into(),
        ))?;
    // Returned to the pool: a connection is not kept while the model thinks.
    drop(conn);
    let material = question::learning_material(&content);
    let question = question::question(&material, language, &earlier, &question);
    // In a task of its own: when the learner leaves, this handler is dropped, but
    // the call is paid for all the same and has to be logged.
    let answer = tokio::spawn(async move {
        chat_answers::logged_answer(
            &ai,
            &pool,
            model,
            task,
            &question,
            question::read_explanation,
        )
        .await
    })
    .await
    .map_err(Failure::from)
    .flatten()
    .map_err(|source| AppError::failed_ai_work("The question could not be answered", source))?;
    Ok(Json(Explanation { answer }))
}
