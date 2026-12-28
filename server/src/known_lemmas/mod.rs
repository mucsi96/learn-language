//! What other apps in the same cluster can ask about the learner's words.
//! They have no session, so these routes take no sign-in and stay outside
//! `/api`, the only path the gateway forwards to the server.

use axum::routing::get;
use axum::{Json, Router};
use serde::Serialize;

use crate::AppState;
use crate::db::DbConn;
use crate::error::AppError;
use crate::source_groups::{self, SourceGroup};
use crate::sources::CardType;

pub fn routes() -> Router<AppState> {
    Router::new().route("/internal/word-sources", get(word_sources))
}

/// The source groups and card types an app can ask for words by.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct WordSources {
    source_groups: Vec<SourceGroup>,
    card_types: [CardType; 4],
}

async fn word_sources(DbConn(mut conn): DbConn) -> Result<Json<WordSources>, AppError> {
    Ok(Json(WordSources {
        source_groups: source_groups::store::list(&mut conn).await?,
        card_types: CardType::ALL,
    }))
}
