//! Studying a source's cards.

use axum::http::StatusCode;
use axum::routing::{get, post};
use axum::{Json, Router};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::{CreateDeck, ReadDecks};
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;

mod schedule;
mod store;

pub fn routes() -> Router<AppState> {
    // The source identifier travels in the query: an empty one is allowed,
    // and a path segment could not carry it.
    Router::new()
        .route("/study/next-card", get(next_card))
        .route("/study/grades", post(grade))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct NextCardQuery {
    /// The source's identifier, which may be empty.
    source_id: String,
    /// The end of the learner's day: only cards due before it are studied.
    due_before: DateTime<Utc>,
}

/// A card as the study page shows it.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct StudyCard {
    id: String,
    front_text: String,
    back_text: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    topic: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    category: Option<String>,
}

impl From<store::DueCard> for StudyCard {
    fn from(store::DueCard { id, texts }: store::DueCard) -> Self {
        Self {
            id,
            front_text: texts.front_text,
            back_text: texts.back_text,
            topic: texts.topic,
            category: texts.category,
        }
    }
}

/// The card to study next: the source's ready card due earliest before the
/// end of the learner's day, or `null` when every due card is studied.
async fn next_card(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Query(NextCardQuery {
        source_id,
        due_before,
    }): extract::Query<NextCardQuery>,
) -> Result<Json<Option<StudyCard>>, AppError> {
    let card = store::next_card(&mut conn, &source_id, due_before.naive_utc())
        .await
        .map_err(AppError::internal)?;
    Ok(Json(card.map(StudyCard::from)))
}

/// How the learner says they remembered a card.
#[derive(Clone, Copy, Deserialize)]
#[serde(rename_all = "UPPERCASE")]
enum Grade {
    /// They did not know it.
    Incorrect,
    /// They knew it.
    Correct,
}

impl From<Grade> for schedule::Rating {
    fn from(grade: Grade) -> Self {
        match grade {
            Grade::Incorrect => Self::Again,
            Grade::Correct => Self::Good,
        }
    }
}

/// A grading of a card the learner studied.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Grading {
    card_id: String,
    grade: Grade,
    /// Milliseconds from the card being shown to its answer last revealed.
    reveal_duration_ms: Option<u32>,
}

/// Schedules the card from how the learner remembered it, and records the
/// grading. Drafts are not studied, so they cannot be graded either.
async fn grade(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(Grading {
        card_id,
        grade,
        reveal_duration_ms,
    }): extract::Json<Grading>,
) -> Result<StatusCode, AppError> {
    let now = Utc::now();
    let graded = store::grade(&mut conn, &card_id, grade.into(), reveal_duration_ms, now)
        .await
        .map_err(AppError::internal)?;
    if !graded {
        return Err(AppError::NotFound);
    }
    Ok(StatusCode::NO_CONTENT)
}
