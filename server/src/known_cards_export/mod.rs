//! The German words a tool outside the app downloads with an API token.

use std::collections::BTreeSet;

use axum::routing::get;
use axum::{Json, Router};
use serde::Serialize;

use crate::AppState;
use crate::api_tokens::KnownCardsExportToken;
use crate::db::DbConn;
use crate::error::AppError;
use crate::known_words;

/// The export's path under `/api`. Tools call it without a sign-in, so it is
/// exempt from the check for requests forged by other sites.
pub const PATH: &str = "/known-cards";

pub fn routes() -> Router<AppState> {
    Router::new().route(PATH, get(export))
}

#[derive(Serialize)]
struct KnownCards {
    /// Ordered by code point, whatever the database's collation: umlauts and ß
    /// come after z.
    words: BTreeSet<String>,
}

/// Every known word.
async fn export(
    _: KnownCardsExportToken,
    DbConn(mut conn): DbConn,
) -> Result<Json<KnownCards>, AppError> {
    let known_words = known_words::store::words(&mut conn).await?;
    Ok(Json(KnownCards {
        words: known_words.into_iter().collect(),
    }))
}
