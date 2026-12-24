//! The learner's learning sources: the textbooks, word lists and card sets
//! their flashcards come from.

use axum::routing::get;
use axum::{Json, Router};
use serde::Serialize;

use crate::AppState;
use crate::auth::ReadDecks;
use crate::db::DbConn;
use crate::error::AppError;

mod store;

pub fn routes() -> Router<AppState> {
    Router::new().route("/sources", get(list))
}

/// A source as the Sources page lists it.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SourceSummary {
    id: String,
    name: String,
    language_level: String,
}

impl From<store::Source> for SourceSummary {
    fn from(source: store::Source) -> Self {
        Self {
            id: source.id,
            name: source.name.unwrap_or_default(),
            language_level: source.language_level.unwrap_or_default(),
        }
    }
}

async fn list(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
) -> Result<Json<Vec<SourceSummary>>, AppError> {
    let mut sources = store::list(&mut conn).await?;
    // By code point, so the order never depends on the database's collation.
    sources.sort_by(|a, b| a.id.cmp(&b.id));
    Ok(Json(sources.into_iter().map(SourceSummary::from).collect()))
}
