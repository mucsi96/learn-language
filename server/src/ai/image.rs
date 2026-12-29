use std::time::Duration;

use base64::Engine;
use base64::prelude::BASE64_STANDARD;
use serde_json::{Value, json};

use super::{AiClient, AiError, token_count};
use crate::chat_model_settings::Provider;
use crate::image_model_settings::ImageModel;

/// How long a picture may take before the learner is told that it failed.
const TIMEOUT: Duration = Duration::from_mins(10);

/// What an image model answered.
pub struct Drawing {
    /// `None` when the answer holds no picture that can be read.
    pub picture: Option<Picture>,
    /// `None` when the provider does not report them.
    pub tokens: Option<ImageTokens>,
}

/// The tokens an image call used, by what they are charged as.
#[derive(Clone, Copy)]
pub struct ImageTokens {
    pub text_input: u32,
    pub image_input: u32,
    pub output: u32,
}

/// A picture's bytes and their media type.
pub struct Picture {
    pub content_type: String,
    pub data: Vec<u8>,
}

impl AiClient {
    /// Has `model` draw one square picture of what `prompt` describes.
    pub(crate) async fn draw(&self, model: &ImageModel, prompt: &str) -> Result<Drawing, AiError> {
        // Compressed WebP keeps the database and a phone's downloads small.
        let request = json!({
            "model": model.provider_model,
            "prompt": prompt,
            "size": "1024x1024",
            "quality": "medium",
            "output_format": "webp",
            "output_compression": 80,
        });
        let answer = self
            .post(
                Provider::OpenAi,
                "/v1/images/generations",
                &request,
                TIMEOUT,
            )
            .await?;
        Ok(Drawing {
            picture: picture(&answer),
            tokens: tokens(&answer["usage"]),
        })
    }
}

fn picture(answer: &Value) -> Option<Picture> {
    let data = BASE64_STANDARD
        .decode(answer["data"][0]["b64_json"].as_str()?)
        .ok()?;
    let format = answer["output_format"].as_str().unwrap_or("webp");
    Some(Picture {
        content_type: format!("image/{format}"),
        data,
    })
}

fn tokens(usage: &Value) -> Option<ImageTokens> {
    let input = &usage["input_tokens_details"];
    Some(ImageTokens {
        text_input: token_count(&input["text_tokens"])?,
        image_input: token_count(&input["image_tokens"])?,
        output: token_count(&usage["output_tokens"])?,
    })
}
