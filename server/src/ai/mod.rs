//! The AI providers: asks their chat models and has their image models draw.
//! What a provider's requests and answers look like stays in here.

use std::time::Duration;

use serde_json::Value;

use crate::chat_model_settings::Provider;

mod chat;
mod image;

pub use chat::Tokens;
pub use image::{ImageTokens, Picture};

/// Where a provider is reached, and the key it knows the product by.
#[derive(Clone)]
pub struct Endpoint {
    pub base_url: String,
    /// Paid for by the owner, so it is never logged.
    pub api_key: String,
}

/// Talks to the AI providers.
#[derive(Clone)]
pub struct AiClient {
    http: reqwest::Client,
    openai: Endpoint,
}

/// A call the provider refused or did not answer.
#[derive(Debug, thiserror::Error)]
pub enum AiError {
    #[error("the AI provider did not answer the call: {0}")]
    Unanswered(#[from] reqwest::Error),
    #[error("{0:?} cannot be asked")]
    UnsupportedProvider(Provider),
}

/// A number of tokens as a provider reports it, if it does.
fn token_count(reported: &Value) -> Option<u32> {
    reported.as_u64()?.try_into().ok()
}

impl AiClient {
    pub fn new(openai: Endpoint) -> Result<Self, reqwest::Error> {
        let http = reqwest::Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .build()?;
        Ok(Self { http, openai })
    }

    /// Posts `body` to OpenAI's `path`. The JSON of a successful answer that
    /// was complete within `timeout`.
    async fn post_openai(
        &self,
        path: &str,
        body: &Value,
        timeout: Duration,
    ) -> Result<Value, AiError> {
        let answer = self
            .http
            .post(format!("{}{path}", self.openai.base_url))
            .bearer_auth(&self.openai.api_key)
            .timeout(timeout)
            .json(body)
            .send()
            .await?
            .error_for_status()?
            .json()
            .await?;
        Ok(answer)
    }
}
