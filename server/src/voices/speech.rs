//! Has a voice read a text.

use std::error::Error;

use axum::extract::State;
use axum::http::header;
use axum::response::IntoResponse;
use serde::Deserialize;

use super::store::StoredVoice;
use super::{Language, models, sound, store};
use crate::ai::{self, AiClient};
use crate::auth::CreateDeck;
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::extract;
use crate::model_usage;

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
struct SpokenText(String);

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

/// Answers the text read by one of the learner's voices, also a disabled one or
/// one without a gender, as a WAV file.
pub async fn speech(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    State(pool): State<DbPool>,
    State(ai): State<AiClient>,
    extract::Path(id): extract::Path<i32>,
    extract::Json(request): extract::Json<SpeechRequest>,
) -> Result<impl IntoResponse, AppError> {
    let voice = store::find(&mut conn, id)
        .await?
        .ok_or(AppError::NotFound)?;
    // Returned to the pool: a connection is not kept while the provider answers.
    drop(conn);
    // In a task of its own: when the learner leaves, this handler is dropped, but
    // the call is paid for all the same and has to be logged.
    let audio = tokio::spawn(async move { read_aloud(&ai, &pool, &voice, &request).await })
        .await
        .map_err(Failure::from)
        .flatten()
        .map_err(|source| match ai::billing_refusal(source.as_ref()) {
            Some(provider) => AppError::ProviderBilling(provider),
            None => AppError::BadGateway {
                message: "Audio generation failed",
                source,
            },
        })?;
    Ok(([(header::CONTENT_TYPE, "audio/wav")], audio))
}

/// Has `voice` read the requested text, logs the call, whether or not it brought
/// audio, and returns a WAV file without silence.
async fn read_aloud(
    ai: &AiClient,
    pool: &DbPool,
    voice: &StoredVoice,
    request: &SpeechRequest,
) -> Result<Vec<u8>, Failure> {
    let text = request.text.0.as_str();
    let context = request
        .context
        .as_deref()
        .filter(|context| !context.trim().is_empty());
    let model = models::find(&voice.model).ok_or("the voice's model is not offered")?;
    let language = Language::parse(&voice.language).ok_or("the voice's language is not offered")?;
    let characters = u32::try_from(text.chars().count())?;
    let (answer, time) =
        model_usage::timed(ai.speak(model, &voice.voice_id, language, text, context)).await;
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
