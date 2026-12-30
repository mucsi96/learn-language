//! Has the answers that learners type to a card's question judged.

use axum::extract::State;
use axum::routing::post;
use axum::{Json, Router};
use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::AppState;
use crate::ai::AiClient;
use crate::auth::ReadDecks;
use crate::cards::{self, CardQuery};
use crate::chat_answers::{self, Failure};
use crate::chat_model_settings::{self, ChatTask};
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::extract;
use crate::sources;

mod question;

use question::Verdict;

pub fn routes() -> Router<AppState> {
    Router::new().route("/card/answer-check", post(check))
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct CheckRequest {
    answer: TypedAnswer,
}

/// What the learner typed: not blank, and without surrounding whitespace.
#[derive(Deserialize)]
#[serde(try_from = "String")]
struct TypedAnswer(String);

impl TryFrom<String> for TypedAnswer {
    type Error = &'static str;

    fn try_from(text: String) -> Result<Self, Self::Error> {
        let text = text.trim();
        if text.is_empty() {
            Err("there is no answer to check")
        } else {
            Ok(Self(text.to_owned()))
        }
    }
}

#[derive(Serialize)]
struct CheckedAnswer {
    correct: bool,
    /// What is wrong with a wrong answer, if the model told.
    #[serde(skip_serializing_if = "Option::is_none")]
    explanation: Option<String>,
}

impl From<Verdict> for CheckedAnswer {
    fn from(verdict: Verdict) -> Self {
        match verdict {
            Verdict::Right => Self {
                correct: true,
                explanation: None,
            },
            Verdict::Wrong { explanation } => Self {
                correct: false,
                explanation,
            },
        }
    }
}

/// Has the primary answer check model judge the typed answer to the card as it
/// is stored now. No other model takes over when it fails. Everything that makes
/// a check pointless is refused before the model is asked. A card the source
/// does not hold is not found.
async fn check(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
    State(pool): State<DbPool>,
    State(ai): State<AiClient>,
    extract::Query(CardQuery { source_id, id }): extract::Query<CardQuery>,
    extract::Json(CheckRequest { answer }): extract::Json<CheckRequest>,
) -> Result<Json<CheckedAnswer>, AppError> {
    let task = ChatTask::AnswerCheck;
    let (_, _, _, content) = cards::store::find(&mut conn, &source_id, &id)
        .await?
        .ok_or(AppError::NotFound)?;
    let typing_practice = sources::typing_practice(&mut conn, &source_id)
        .await?
        .ok_or(AppError::NotFound)?;
    if !typing_practice {
        return Err(AppError::Invalid(
            "The source has typing practice turned off".into(),
        ));
    }
    let (front, back) = card_text(&content, "frontText")
        .zip(card_text(&content, "backText"))
        .ok_or(AppError::Invalid(
            "The card has no front or back text".into(),
        ))?;
    let language = sources::ai_language(&mut conn, &source_id)
        .await?
        .ok_or(AppError::NotFound)?;
    let model = chat_model_settings::primary_model(&mut conn, task)
        .await?
        .ok_or(AppError::Conflict(
            "No primary chat model configured for Answer Check".into(),
        ))?;
    // Returned to the pool: a connection is not kept while the model thinks.
    drop(conn);
    let question = question::question(front, back, &answer, language);
    // In a task of its own: when the learner leaves, this handler is dropped, but
    // the call is paid for all the same and has to be logged.
    let verdict = tokio::spawn(async move {
        chat_answers::logged_answer(&ai, &pool, model, task, &question, question::read_verdict)
            .await
    })
    .await
    .map_err(Failure::from)
    .flatten()
    .map_err(|source| AppError::failed_ai_work("The answer could not be checked", source))?;
    Ok(Json(verdict.into()))
}

/// The text stored under `name` in a card's `content`, unless it is blank.
fn card_text<'a>(content: &'a Value, name: &str) -> Option<&'a str> {
    content[name]
        .as_str()
        .filter(|text| !text.trim().is_empty())
}
