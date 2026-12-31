//! Has a voice read a text.

use std::error::Error;

use axum::extract::State;
use axum::http::header;
use axum::response::IntoResponse;
use diesel_async::AsyncPgConnection;
use serde::Deserialize;

use super::models::VoiceModel;
use super::{Language, models, sound, store};
use crate::ai::AiClient;
use crate::auth::CreateDeck;
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::extract;
use crate::model_usage;
use crate::usage_limits::{Turn, Turns, Work};

/// Why a text could not be read, for the server's log and `ai::billing_refusal`.
type Failure = Box<dyn Error + Send + Sync>;

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct SpeechRequest {
    text: SpokenText,
    /// A sentence `text` is pronounced as in, without being read itself. A
    /// blank one counts as none.
    context: Option<String>,
}

/// A text to read exactly as it is written, not blank.
#[derive(Deserialize)]
#[serde(try_from = "String")]
pub struct SpokenText(String);

impl TryFrom<String> for SpokenText {
    type Error = &'static str;

    fn try_from(text: String) -> Result<Self, Self::Error> {
        if text.trim().is_empty() {
            Err("there is no text to read")
        } else {
            Ok(Self(text))
        }
    }
}

/// A text that one of the learner's voices can read.
pub struct ReadableText {
    text: String,
    /// Not blank.
    context: Option<String>,
    /// The voice's identifier at its provider.
    voice_id: String,
    model: &'static VoiceModel,
    language: Language,
}

/// Finds what the learner's voice `voice_id` needs to read `text`, pronounced as
/// in `context`. It may be disabled or without a gender. Fails when there is no
/// such voice or it can read nothing, because what it needs is not offered.
pub async fn prepare(
    conn: &mut AsyncPgConnection,
    voice_id: i32,
    SpokenText(text): SpokenText,
    context: Option<String>,
) -> Result<ReadableText, AppError> {
    let voice = store::find(conn, voice_id)
        .await?
        .ok_or(AppError::NotFound)?;
    let model =
        models::find(&voice.model).ok_or_else(|| failed("the voice's model is not offered"))?;
    let language = Language::parse(&voice.language)
        .ok_or_else(|| failed("the voice's language is not offered"))?;
    Ok(ReadableText {
        text,
        context: context.filter(|context| !context.trim().is_empty()),
        voice_id: voice.voice_id,
        model,
        language,
    })
}

/// What the caller is told when a text could not be read because of `source`.
fn failed(source: impl Into<Failure>) -> AppError {
    AppError::failed_ai_work("Audio generation failed", source.into())
}

/// Answers the text read by one of the learner's voices as a WAV file.
pub async fn speech(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    State(pool): State<DbPool>,
    State(ai): State<AiClient>,
    State(turns): State<Turns>,
    extract::Path(id): extract::Path<i32>,
    extract::Json(SpeechRequest { text, context }): extract::Json<SpeechRequest>,
) -> Result<impl IntoResponse, AppError> {
    let text = prepare(&mut conn, id, text, context).await?;
    // Returned to the pool: a connection is not kept while the text waits or the
    // provider answers.
    drop(conn);
    let turn = turns
        .wait_for(Work::Listening, &pool)
        .await
        .map_err(|reason| AppError::Conflict(reason.into()))?;
    // In a task of its own: when the learner leaves, this handler is dropped, but
    // the call is paid for all the same and has to be logged.
    let audio = tokio::spawn(async move { read_aloud(&ai, &pool, &text, &turn).await })
        .await
        .map_err(failed)
        .flatten()?;
    Ok(([(header::CONTENT_TYPE, "audio/wav")], audio))
}

/// Has the voice read `text`, logs the call, whether or not it brought audio, and
/// returns a WAV file without silence. The caller lends the turn of this text and
/// ends it afterwards, once it has dealt with the outcome.
pub async fn read_aloud(
    ai: &AiClient,
    pool: &DbPool,
    text: &ReadableText,
    _turn: &Turn,
) -> Result<Vec<u8>, AppError> {
    record(ai, pool, text).await.map_err(failed)
}

async fn record(
    ai: &AiClient,
    pool: &DbPool,
    ReadableText {
        text,
        context,
        voice_id,
        model,
        language,
    }: &ReadableText,
) -> Result<Vec<u8>, Failure> {
    let characters = u32::try_from(text.chars().count())?;
    let (answer, time) =
        model_usage::timed(ai.speak(model, voice_id, *language, text, context.as_deref())).await;
    let answer = answer?;
    // Only now: a connection is not kept while the provider answers.
    let mut conn = pool.get().await?;
    model_usage::log_audio(&mut conn, model, characters, time).await?;
    let samples = sound::without_silence(&answer.ok_or("the answer has no audio")?);
    if samples.is_empty() {
        return Err("the answer has only silence".into());
    }
    Ok(sound::wav(&samples))
}
