//! Studying a source's cards.

use axum::routing::get;
use axum::{Json, Router};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::ReadDecks;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;

#[cfg_attr(
    not(test),
    expect(dead_code, reason = "grading cards schedules them with it")
)]
mod schedule;
mod store;

pub fn routes() -> Router<AppState> {
    // The source identifier travels in the query: an empty one is allowed,
    // and a path segment could not carry it.
    Router::new().route("/study/next-card", get(next_card))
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
