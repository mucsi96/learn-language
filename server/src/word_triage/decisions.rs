//! What the learner decides about a waiting word.

use axum::http::StatusCode;
use chrono::Utc;
use diesel_async::{AsyncConnection, AsyncPgConnection};
use serde::Deserialize;

use super::{WordsQuery, require_word_triage, store};
use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::error::AppError;
use crate::{extract, known_words, sources};

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct DecisionInput {
    word_id: i32,
    decision: Decision,
}

#[derive(Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
enum Decision {
    /// The learner knows the word already.
    Known,
}

/// Saves a decision on a word that waits at the source. The word waits no longer then.
pub async fn decide(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(WordsQuery { source_id }): extract::Query<WordsQuery>,
    extract::Json(DecisionInput { word_id, decision }): extract::Json<DecisionInput>,
) -> Result<StatusCode, AppError> {
    match decision {
        Decision::Known => {
            conn.transaction(async |conn| {
                let word = take_word(conn, &source_id, word_id).await?;
                known_words::add_word_alone(conn, &word).await
            })
            .await?;
        }
    }
    Ok(StatusCode::NO_CONTENT)
}

/// Ends the waiting of the word `word_id` at the source `source_id` and returns the word;
/// call it inside a transaction. Of several decisions on one word only the first finds it.
async fn take_word(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    word_id: i32,
) -> Result<String, AppError> {
    // Uploads and deleting the source lock it first, too, so none of them blocks another
    // for good.
    require_word_triage(sources::lock_word_triage(conn, source_id).await?)?;
    // The time only now: the lock may have been waited for.
    store::take(conn, source_id, word_id, Utc::now().naive_utc())
        .await?
        .ok_or(AppError::NotFound)
}
