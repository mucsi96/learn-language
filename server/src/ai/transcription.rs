use std::time::Duration;

use axum::body::Bytes;
use reqwest::multipart::{Form, Part};

use super::{AiClient, AiError};
use crate::chat_model_settings::Provider;

/// How long a transcription may take: a learner is waiting for it.
const TIMEOUT: Duration = Duration::from_mins(1);

/// OpenAI's model that transcribes speech.
pub const TRANSCRIPTION_MODEL: &str = "gpt-transcribe";

/// The language learners speak in, by its ISO code.
const SPOKEN_LANGUAGE: &str = "hu";

/// Recorded speech in one of the formats browsers record in.
pub struct Recording {
    /// OpenAI tells the format by the name and the content type.
    file_name: &'static str,
    content_type: &'static str,
    data: Bytes,
}

impl Recording {
    /// Recognises the format by its first bytes, whatever the sender calls it.
    /// `None` when `data` is no WebM, MP4 or Ogg.
    pub fn read(data: Bytes) -> Option<Self> {
        let (file_name, content_type) = match data[..] {
            [0x1A, 0x45, 0xDF, 0xA3, ..] => ("recording.webm", "audio/webm"),
            [_, _, _, _, b'f', b't', b'y', b'p', ..] => ("recording.mp4", "audio/mp4"),
            [b'O', b'g', b'g', b'S', ..] => ("recording.ogg", "audio/ogg"),
            _ => return None,
        };
        Some(Self {
            file_name,
            content_type,
            data,
        })
    }
}

impl AiClient {
    /// Has OpenAI write down what is said in `recording`. The text as OpenAI
    /// gives it, which is blank when nothing was said. `None` when the answer
    /// holds no text.
    pub(crate) async fn transcribe(&self, recording: Recording) -> Result<Option<String>, AiError> {
        let file = Part::stream(recording.data)
            .file_name(recording.file_name)
            .mime_str(recording.content_type)?;
        let form = Form::new()
            .part("file", file)
            .text("model", TRANSCRIPTION_MODEL)
            .text("languages[]", SPOKEN_LANGUAGE);
        let provider = Provider::OpenAi;
        let request = self
            .request(provider, "/v1/audio/transcriptions")
            .timeout(TIMEOUT)
            .multipart(form);
        let answer = self.answer(provider, request).await?;
        Ok(answer["text"].as_str().map(str::to_owned))
    }
}
