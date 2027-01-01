//! Has the chat models look for cards that new words of a source may be duplicates of.

use axum::Json;
use axum::extract::State;
use serde::{Deserialize, Serialize};

use crate::ai::AiClient;
use crate::auth::CreateDeck;
use crate::chat_answers;
use crate::chat_model_settings::{self, ChatTask};
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::extract;
use crate::{cards, sources};

mod question;

use question::{Comparison, Duplicate, NewWord};

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct DuplicatesRequest {
    /// The source's identifier, which may be empty.
    source_id: String,
    words: Vec<WordInput>,
}

/// A word that is to get a card.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct WordInput {
    word: String,
    /// In Hungarian.
    translation: String,
}

#[derive(Serialize)]
pub struct DuplicatesAnswer {
    /// Only the words with a match.
    duplicates: Vec<Duplicate>,
}

/// The words that may be duplicates of cards of the source or its group, by the
/// answer of the models enabled for duplicate detection that counts. There are none
/// when no card begins like a word or the task has no primary model; no model is
/// asked then.
pub async fn find(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    State(pool): State<DbPool>,
    State(ai): State<AiClient>,
    extract::Json(request): extract::Json<DuplicatesRequest>,
) -> Result<Json<DuplicatesAnswer>, AppError> {
    let DuplicatesRequest { source_id, words } = request;
    let group_id = sources::group_id(&mut conn, &source_id)
        .await?
        .ok_or(AppError::NotFound)?;
    let words: Vec<_> = words
        .into_iter()
        .map(|WordInput { word, translation }| NewWord {
            id: cards::word_id(&word, &translation),
            word,
            hungarian: translation,
        })
        .collect();
    let beginnings: Vec<_> = words
        .iter()
        .map(|word| cards::store::beginning(&word.id))
        .collect();
    let cards =
        cards::store::beginning_with(&mut conn, &source_id, group_id.as_deref(), &beginnings)
            .await?;
    let comparison = Comparison::new(words, cards);
    let task = ChatTask::DuplicateDetection;
    let models = chat_model_settings::task_models(&mut conn, task).await?;
    // Returned to the pool: a connection is not kept while the models think.
    drop(conn);
    let duplicates = match models {
        Some(models) if !comparison.is_empty() => {
            let question = question::question(&comparison);
            let answer = chat_answers::best_answer(
                &ai,
                &pool,
                &models,
                task,
                question,
                question::read_pairs,
            )
            .await?;
            question::matches_by_word(&answer.content, &comparison)
        }
        _ => Vec::new(),
    };
    Ok(Json(DuplicatesAnswer { duplicates }))
}
