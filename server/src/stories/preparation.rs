//! Prepares a story: reads its text, unless that is kept from before, and has the primary
//! model of Extraction find the words in it that are worth learning. It goes on whether or
//! not anybody waits for it.

use std::time::Duration;

use diesel_async::pooled_connection::bb8::RunError;
use serde_json::{Value, json};
use uuid::Uuid;

use super::question;
use super::storage::{self, StorageError, StoryStorage, UnusableText};
use super::store::{self, Claim};
use super::vocabulary::{self, UnusableWords};
use crate::ai::{AiClient, AiError};
use crate::chat_answers::{self, Failure, UnusableAnswer};
use crate::chat_model_settings::{self, ChatTask};
use crate::db::DbPool;
use crate::error::AppError;
use crate::sources::CollectionPath;

/// How long a preparation counts as going on. Longer than the storage and the model together
/// may take, so that only one that was interrupted is ever started again.
const LEASE: Duration = Duration::from_mins(6);

/// Why a story could not be prepared, as the learner reads it.
#[derive(Debug, thiserror::Error)]
enum PreparationError {
    #[error("No primary chat model configured for Extraction")]
    NoPrimaryModel,
    #[error("{}", .0.reason())]
    Storage(#[from] StorageError),
    #[error(transparent)]
    Text(#[from] UnusableText),
    #[error("{}", model_reason(.0))]
    Model(AiError),
    #[error("The model's answer has no list of words")]
    NoWordList,
    #[error(transparent)]
    Words(#[from] UnusableWords),
    #[error("Internal server error")]
    Internal(Failure),
}

fn model_reason(error: &AiError) -> String {
    match error {
        AiError::Billing { provider, .. } => provider.reason(),
        AiError::Refused { reason, .. } => reason.clone(),
        AiError::Unanswered(_) => "The model did not answer".to_owned(),
    }
}

impl From<Failure> for PreparationError {
    fn from(failure: Failure) -> Self {
        match failure.downcast::<AiError>() {
            Ok(error) => Self::Model(*error),
            Err(failure) if failure.is::<UnusableAnswer>() => Self::NoWordList,
            Err(failure) => Self::Internal(failure),
        }
    }
}

impl From<RunError> for PreparationError {
    fn from(error: RunError) -> Self {
        Self::Internal(error.into())
    }
}

impl From<diesel::result::Error> for PreparationError {
    fn from(error: diesel::result::Error) -> Self {
        Self::Internal(error.into())
    }
}

/// Starts preparing the story `id` of the `collection`, unless it is prepared or being
/// prepared, or there is none. Returns as soon as that is decided.
pub async fn start(
    ai: AiClient,
    pool: DbPool,
    storage: StoryStorage,
    collection: CollectionPath,
    id: Uuid,
) -> Result<(), AppError> {
    // In a task of its own: when the learner leaves, the handler is dropped, and a claimed
    // story that nobody prepares would wait for the end of its lease.
    tokio::spawn(async move {
        let claim = store::claim(&mut *pool.get().await?, &collection, id, LEASE).await?;
        if let Some(claim) = claim {
            tokio::spawn(async move { prepare(&ai, &pool, &storage, &collection, &claim).await });
        }
        Ok(())
    })
    .await?
}

/// Prepares the claimed story and remembers how that ended.
async fn prepare(
    ai: &AiClient,
    pool: &DbPool,
    storage: &StoryStorage,
    collection: &CollectionPath,
    claim: &Claim,
) {
    let outcome = find_words(ai, pool, storage, collection, claim)
        .await
        .inspect_err(|error| tracing::error!(?error, story = %claim.id, "preparing a story failed"))
        .map_err(|error| error.to_string());
    let remembered: Result<(), Failure> = async {
        store::finish(&mut *pool.get().await?, claim, outcome).await?;
        Ok(())
    }
    .await;
    if let Err(error) = remembered {
        // Its lease ends, and then it can be prepared again.
        tracing::error!(?error, story = %claim.id, "remembering a preparation failed");
    }
}

/// What is remembered of the claimed story once it is prepared: its text without the title,
/// and the words found in it.
async fn find_words(
    ai: &AiClient,
    pool: &DbPool,
    storage: &StoryStorage,
    collection: &CollectionPath,
    claim: &Claim,
) -> Result<Value, PreparationError> {
    let task = ChatTask::Extraction;
    // The connection goes back to the pool before the storage and the model are asked.
    let model = chat_model_settings::primary_model(&mut *pool.get().await?, task)
        .await?
        .ok_or(PreparationError::NoPrimaryModel)?;
    let transcript = match &claim.transcript {
        Some(kept) => kept.clone(),
        None => read_transcript(pool, storage, collection, claim).await?,
    };
    let question = question::question(&transcript);
    let found =
        chat_answers::logged_answer(ai, pool, model, task, &question, vocabulary::read_words)
            .await?;
    let words = vocabulary::usable_words(found, &transcript)?;
    Ok(json!({ "transcript": transcript, "words": words }))
}

/// The text of the claimed story without the title, read from the storage and then kept, so
/// that the story never needs the storage again.
async fn read_transcript(
    pool: &DbPool,
    storage: &StoryStorage,
    collection: &CollectionPath,
    claim: &Claim,
) -> Result<String, PreparationError> {
    let text = storage.text(collection, &claim.folder).await?;
    let transcript = storage::transcript(&text, &claim.title)?;
    store::keep_text(&mut *pool.get().await?, claim, transcript).await?;
    Ok(transcript.to_owned())
}
