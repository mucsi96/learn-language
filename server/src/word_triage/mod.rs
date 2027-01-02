//! The words of uploaded word lists, which wait at a word triage source for the learner
//! to decide on them.

use std::time::Duration;

use axum::routing::get;
use axum::{Json, Router};
use chrono::Utc;
use diesel_async::AsyncPgConnection;
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::CreateDeck;
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::extract;
use crate::sources;

mod store;

/// How long after expired words were deleted it is done again.
const CLEANUP_PAUSE: Duration = Duration::from_secs(30 * 60);

pub fn routes() -> Router<AppState> {
    Router::new().route("/word-triage", get(find_queue))
}

/// Deletes the words that have waited too long, at once and then regularly until the
/// server stops. They count no longer anyway, so a failure waits for the next time.
pub async fn delete_expired_words(pool: DbPool) {
    loop {
        match delete_expired(&pool).await {
            Ok(0) => {}
            Ok(deleted) => tracing::info!(deleted, "deleted expired words"),
            Err(error) => tracing::error!(%error, "cannot delete expired words"),
        }
        tokio::time::sleep(CLEANUP_PAUSE).await;
    }
}

async fn delete_expired(pool: &DbPool) -> Result<usize, AppError> {
    let mut conn = pool.get().await?;
    Ok(store::delete_expired(&mut conn, Utc::now().naive_utc()).await?)
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct WordsQuery {
    /// The identifier of the source the words wait at.
    source_id: String,
}

/// The words that wait at a source, as far as the learner sees them.
#[derive(Serialize)]
struct WordQueue {
    remaining: i64,
    /// None when no words wait.
    next: Option<NextWord>,
}

#[derive(Serialize)]
struct NextWord {
    lemma: String,
    /// The first of its example sentences, if it has any.
    sentence: Option<String>,
}

async fn find_queue(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(WordsQuery { source_id }): extract::Query<WordsQuery>,
) -> Result<Json<WordQueue>, AppError> {
    require_word_triage(&mut conn, &source_id).await?;
    Ok(Json(queue(&mut conn, &source_id).await?))
}

/// The words that wait at the source `source_id` now.
async fn queue(conn: &mut AsyncPgConnection, source_id: &str) -> diesel::QueryResult<WordQueue> {
    let next = store::next_waiting(conn, source_id, Utc::now().naive_utc()).await?;
    Ok(match next {
        None => WordQueue {
            remaining: 0,
            next: None,
        },
        Some(word) => WordQueue {
            remaining: word.waiting,
            next: Some(NextWord {
                sentence: word.examples[0].as_str().map(String::from),
                lemma: word.lemma,
            }),
        },
    })
}

/// Refuses a source that does not exist or is of another type.
async fn require_word_triage(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> Result<(), AppError> {
    match sources::is_word_triage(conn, source_id).await? {
        None => Err(AppError::NotFound),
        Some(true) => Ok(()),
        Some(false) => Err(AppError::Invalid(
            "Only a word triage source can import words".into(),
        )),
    }
}
