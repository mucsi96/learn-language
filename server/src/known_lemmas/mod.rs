//! What other apps in the same cluster can ask about the learner's words.
//! They have no session, so these routes take no sign-in and stay outside
//! `/api`, the only path the gateway forwards to the server.

use std::collections::BTreeSet;

use axum::routing::get;
use axum::{Json, Router};
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::cards;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;
use crate::known_words;
use crate::source_groups::{self, SourceGroup};
use crate::sources::CardType;

mod lemma;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/internal/known-lemmas", get(known_lemmas))
        .route("/internal/word-sources", get(word_sources))
}

/// The cards whose words count as known, next to the known words themselves.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct KnownLemmasQuery {
    /// The source groups' identifiers, one `groupId` for each.
    #[serde(default)]
    group_id: Vec<String>,
    card_type: CardType,
}

#[derive(Serialize)]
struct KnownLemmas {
    lemmas: BTreeSet<String>,
}

/// The lemmas of every known word and of the groups' cards of the type. Only
/// vocabulary cards have a German word; the other types add nothing.
async fn known_lemmas(
    DbConn(mut conn): DbConn,
    extract::Query(KnownLemmasQuery {
        group_id: mut group_ids,
        card_type,
    }): extract::Query<KnownLemmasQuery>,
) -> Result<Json<KnownLemmas>, AppError> {
    group_ids.retain(|id| !id.is_empty());
    if group_ids.is_empty() {
        return Err(AppError::Invalid(
            "At least one source group is needed".into(),
        ));
    }
    let known_words = known_words::store::words(&mut conn).await?;
    let card_words = match card_type {
        CardType::Vocabulary => cards::store::words_in_groups(&mut conn, &group_ids).await?,
        CardType::Speech | CardType::Grammar | CardType::Simple => Vec::new(),
    };
    Ok(Json(KnownLemmas {
        lemmas: lemma::lemmas(known_words.into_iter().chain(card_words)),
    }))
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
