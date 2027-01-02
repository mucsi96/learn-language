//! What the learner decides about waiting words, until the triage is finished.

use std::slice;

use axum::Json;
use axum::extract::State;
use axum::http::StatusCode;
use chrono::Utc;
use diesel_async::{AsyncConnection, AsyncPgConnection};
use serde::Deserialize;

use super::{Queue, WordsQuery, require_word_triage, store};
use crate::ai::AiClient;
use crate::auth::CreateDeck;
use crate::cards::{self, ExampleSentence, NewCard, WordTranslation};
use crate::chat_model_settings::{self, ChatTask};
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::{extract, known_words, sources};

/// How many of a word's sentences become examples of its card.
const MAX_EXAMPLES: usize = 3;

/// The page the cards are from: a word list has no others.
const CARD_PAGE: i32 = 1;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct DecisionInput {
    word_id: i32,
    decision: Decision,
}

#[derive(Clone, Copy, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum Decision {
    /// The learner knows the word already.
    Known,
    /// The learner wants a card of the word.
    Learn,
}

impl Decision {
    /// As the app sends it, and the status of a word decided so.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Known => "KNOWN",
            Self::Learn => "LEARN",
        }
    }
}

/// Saves a decision on a word that waits at the source. The word waits no longer then, but
/// the decision is remembered until the triage is finished.
pub async fn decide(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    State(pool): State<DbPool>,
    State(ai): State<AiClient>,
    extract::Query(WordsQuery { source_id }): extract::Query<WordsQuery>,
    extract::Json(DecisionInput { word_id, decision }): extract::Json<DecisionInput>,
) -> Result<StatusCode, AppError> {
    match decision {
        Decision::Known => {
            conn.transaction(async |conn| {
                let word = lock_waiting(conn, &source_id, word_id).await?;
                let created = known_words::add_word_alone(conn, &word).await?;
                store::decide(conn, word_id, decision, Some(created), None).await?;
                Ok::<_, AppError>(())
            })
            .await?;
        }
        Decision::Learn => {
            // `learn` takes its connections itself, as it keeps none while the model thinks.
            drop(conn);
            // In a task of its own: when the learner leaves, this handler is dropped, but
            // the translation is paid for all the same, so it is logged and used.
            tokio::spawn(async move { learn(&ai, &pool, &source_id, word_id).await }).await??;
        }
    }
    Ok(StatusCode::NO_CONTENT)
}

/// Undoes the decision on a word: it waits at the source again, and the known word or the
/// draft card that the decision added is deleted. A card that is no longer a draft is
/// refused, and nothing changes then. Nothing changes either for a word that still waits.
pub async fn undo(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Path(word_id): extract::Path<i32>,
    extract::Query(WordsQuery { source_id }): extract::Query<WordsQuery>,
) -> Result<StatusCode, AppError> {
    conn.transaction(async |conn| {
        require_word_triage(sources::lock_word_triage(conn, &source_id).await?)?;
        // The time only now: the lock may have been waited for.
        let (word, known_word_created, card_id) =
            store::find_remembered(conn, &source_id, word_id, Utc::now().naive_utc())
                .await?
                .ok_or(AppError::NotFound)?;
        if known_word_created == Some(true) {
            known_words::remove_word(conn, &word).await?;
        }
        if let Some(card_id) = card_id
            && !cards::store::delete_draft(conn, &source_id, &card_id).await?
        {
            return Err(AppError::Conflict(
                "The card created for this word is no longer a draft".into(),
            ));
        }
        store::forget_decision(conn, word_id).await?;
        Ok::<_, AppError>(())
    })
    .await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Finishes the triage of a source: its decisions are forgotten, but not the known words
/// and cards they led to. Answers the queue, as words may still wait.
pub async fn finish(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(WordsQuery { source_id }): extract::Query<WordsQuery>,
) -> Result<Json<Queue>, AppError> {
    let queue = conn
        .transaction(async |conn| {
            require_word_triage(sources::lock_word_triage(conn, &source_id).await?)?;
            store::delete_decided(conn, &source_id).await?;
            // The time only now: the lock may have been waited for.
            let queue = store::queue(conn, &source_id, Utc::now().naive_utc()).await?;
            Ok::<_, AppError>(queue)
        })
        .await?;
    Ok(Json(queue))
}

/// Has the primary model of Translation translate the word `word_id`, which waits at the
/// source `source_id`, and makes a draft card of it there. A card that exists stays as it
/// is, and the word is decided all the same.
async fn learn(
    ai: &AiClient,
    pool: &DbPool,
    source_id: &str,
    word_id: i32,
) -> Result<(), AppError> {
    // The connection goes back to the pool before the model is asked.
    let (word, sentences, model) = {
        let mut conn = pool.get().await?;
        require_word_triage(sources::is_word_triage(&mut conn, source_id).await?)?;
        let (word, sentences) = store::find(&mut conn, source_id, word_id, Utc::now().naive_utc())
            .await?
            .ok_or(AppError::NotFound)?;
        let mut sentences: Vec<String> =
            serde_json::from_value(sentences).map_err(AppError::internal)?;
        sentences.truncate(MAX_EXAMPLES);
        let model = chat_model_settings::primary_model(&mut conn, ChatTask::Translation)
            .await?
            .ok_or(AppError::Conflict(cards::NO_TRANSLATION_MODEL.into()))?;
        (word, sentences, model)
    };
    let WordTranslation {
        word: hungarian,
        examples,
    } = cards::primary_hungarian_translation(ai, pool, model, &word, &sentences)
        .await
        .map_err(|source| AppError::failed_ai_work("The word could not be translated", source))?;
    let examples = sentences
        .into_iter()
        .zip(examples)
        .map(|(german, hungarian)| ExampleSentence { german, hungarian })
        .collect();
    let forms = Vec::new();
    let card = NewCard::found_word(source_id, CARD_PAGE, word, hungarian, forms, examples, None)
        .map_err(|problem| AppError::Invalid(problem.into()))?;
    let mut conn = pool.get().await?;
    conn.transaction(async |conn| {
        // Another decision may have been made while the model was thinking.
        lock_waiting(conn, source_id, word_id).await?;
        let existing =
            cards::store::add(conn, slice::from_ref(&card), Utc::now().naive_utc()).await?;
        let added = existing.is_empty().then_some(card.id());
        store::decide(conn, word_id, Decision::Learn, None, added).await?;
        Ok(())
    })
    .await
}

/// The word `word_id`, which waits at the source `source_id` and can be decided on until the
/// transaction ends; call it inside one. Of several decisions on one word only the first
/// finds it waiting.
async fn lock_waiting(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    word_id: i32,
) -> Result<String, AppError> {
    // Uploads and deleting the source lock it first, too, so none of them blocks another
    // for good.
    require_word_triage(sources::lock_word_triage(conn, source_id).await?)?;
    // The time only now: the lock may have been waited for.
    let (word, _) = store::find(conn, source_id, word_id, Utc::now().naive_utc())
        .await?
        .ok_or(AppError::NotFound)?;
    Ok(word)
}
