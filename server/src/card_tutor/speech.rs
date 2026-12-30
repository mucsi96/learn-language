//! Turns what the learner says into text, so that a question can be spoken.

use axum::Json;
use axum::extract::State;
use serde::Serialize;

use crate::ai::{AiClient, Recording};
use crate::auth::ReadDecks;
use crate::chat_answers::Failure;
use crate::db::DbPool;
use crate::error::AppError;
use crate::extract;
use crate::model_usage::{self, CallTime};

/// The largest recording that is transcribed, in bytes. The 15 seconds that the
/// app records at most take far less in every format.
pub const MAX_RECORDING_LEN: usize = 10 * 1024 * 1024;

#[derive(Serialize)]
pub struct Transcription {
    /// Blank when nothing was said.
    text: String,
}

/// Answers what is said in the recording that is the request's body. Neither
/// the recording nor its text is kept.
pub async fn transcribe(
    _: ReadDecks,
    State(pool): State<DbPool>,
    State(ai): State<AiClient>,
    extract::Bytes(body): extract::Bytes,
) -> Result<Json<Transcription>, AppError> {
    let recording = Recording::read(body).ok_or(AppError::BadRequest)?;
    // In a task of its own: when the learner leaves, this handler is dropped, but
    // the call is paid for all the same and has to be logged.
    let text = tokio::spawn(async move { logged_transcription(&ai, &pool, recording).await })
        .await
        .map_err(Failure::from)
        .flatten()
        .map_err(|source| {
            AppError::failed_ai_work("The speech could not be transcribed", source)
        })?;
    Ok(Json(Transcription { text }))
}

/// Has `recording` transcribed and logs the call, whether or not it brought a
/// text. The text is of use to the learner even when the call cannot be logged.
async fn logged_transcription(
    ai: &AiClient,
    pool: &DbPool,
    recording: Recording,
) -> Result<String, Failure> {
    let (answer, time) = model_usage::timed(ai.transcribe(recording)).await;
    let text = answer?;
    if let Err(error) = log(pool, text.as_deref().unwrap_or_default(), time).await {
        tracing::error!(?error, "logging a transcription failed");
    }
    text.ok_or_else(|| "the answer has no text".into())
}

async fn log(pool: &DbPool, text: &str, time: CallTime) -> Result<(), Failure> {
    let characters = u32::try_from(text.chars().count())?;
    let mut conn = pool.get().await?;
    model_usage::log_transcription(&mut conn, characters, time).await?;
    Ok(())
}
