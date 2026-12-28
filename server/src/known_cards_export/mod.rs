//! The German words a tool outside the app downloads with an API token.

use std::collections::BTreeSet;

use axum::routing::get;
use axum::{Json, Router};
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::api_tokens::KnownCardsExportToken;
use crate::cards;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;
use crate::known_words;

/// The export's path under `/api`. Tools call it without a sign-in, so it is
/// exempt from the check for requests forged by other sites.
pub const PATH: &str = "/known-cards";

pub fn routes() -> Router<AppState> {
    Router::new().route(PATH, get(export))
}

/// The cards whose words are exported, next to the known words themselves.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct ExportQuery {
    /// The source groups' identifiers, one `groupId` for each. Without any, the
    /// cards of all sources count.
    #[serde(default)]
    group_id: Vec<String>,
}

#[derive(Serialize)]
struct KnownCards {
    /// Ordered by code point, whatever the database's collation: umlauts and ß
    /// come after z.
    words: BTreeSet<String>,
}

/// Every known word and the German word of every card, or only of the cards in
/// the groups the tool names.
async fn export(
    _: KnownCardsExportToken,
    DbConn(mut conn): DbConn,
    extract::Query(ExportQuery {
        group_id: mut group_ids,
    }): extract::Query<ExportQuery>,
) -> Result<Json<KnownCards>, AppError> {
    group_ids.retain(|id| !id.is_empty());
    let known_words = known_words::store::words(&mut conn).await?;
    let card_words = if group_ids.is_empty() {
        cards::store::words(&mut conn).await?
    } else {
        cards::store::words_in_groups(&mut conn, &group_ids).await?
    };
    Ok(Json(KnownCards {
        words: exported(known_words.into_iter().chain(card_words)),
    }))
}

/// The words in the form a tool gets them: lowercase and without surrounding
/// whitespace, otherwise as they are kept. Blank words are left out.
fn exported(words: impl IntoIterator<Item = String>) -> BTreeSet<String> {
    words
        .into_iter()
        .map(|word| word.trim().to_lowercase())
        .filter(|word| !word.is_empty())
        .collect()
}
