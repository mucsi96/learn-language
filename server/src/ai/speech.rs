use std::time::Duration;

use percent_encoding::{AsciiSet, NON_ALPHANUMERIC, utf8_percent_encode};
use serde_json::json;

use super::{AiClient, AiError, Endpoint};
use crate::voices::{Language, VoiceModel, VoiceProvider};

/// How long a text may take: a learner is waiting to hear it.
const TIMEOUT: Duration = Duration::from_mins(1);

/// The samples per second of every `Sound`.
pub const SAMPLE_RATE: u32 = 24_000;

/// The 16-bit samples of one channel, `SAMPLE_RATE` for each second.
pub type Sound = Vec<i16>;

/// What is encoded in a segment of a path. The usual identifiers stay as they are.
const SEGMENT: &AsciiSet = &NON_ALPHANUMERIC.remove(b'-').remove(b'_');

impl AiClient {
    /// Has `model` read `text` in `language` with the voice its provider knows
    /// as `voice_id`. `None` when the answer holds no audio.
    pub(crate) async fn speak(
        &self,
        model: &VoiceModel,
        voice_id: &str,
        language: Language,
        text: &str,
    ) -> Result<Option<Sound>, AiError> {
        match model.provider {
            VoiceProvider::ElevenLabs => {
                self.speak_elevenlabs(model, voice_id, language, text).await
            }
            VoiceProvider::Google => Err(AiError::Unsupported),
        }
    }

    /// ElevenLabs answers with nothing but the samples.
    async fn speak_elevenlabs(
        &self,
        model: &VoiceModel,
        voice_id: &str,
        language: Language,
        text: &str,
    ) -> Result<Option<Sound>, AiError> {
        let Endpoint { base_url, api_key } = &self.endpoints.elevenlabs;
        let voice = utf8_percent_encode(voice_id, SEGMENT);
        let request = json!({
            "text": text,
            "model_id": model.name,
            "language_code": language.as_str(),
        });
        let answer = self
            .http
            .post(format!(
                "{base_url}/v1/text-to-speech/{voice}?output_format=pcm_{SAMPLE_RATE}"
            ))
            .header("xi-api-key", api_key)
            .timeout(TIMEOUT)
            .json(&request)
            .send()
            .await?
            .error_for_status()?
            .bytes()
            .await?;
        Ok(samples(&answer))
    }
}

/// The samples in `bytes`, little-endian as both providers send them.
fn samples(bytes: &[u8]) -> Option<Sound> {
    let (samples, _) = bytes.as_chunks();
    (!samples.is_empty()).then(|| samples.iter().copied().map(i16::from_le_bytes).collect())
}
