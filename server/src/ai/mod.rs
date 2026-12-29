//! The AI providers: asks their chat models, has their image models draw, lists
//! the voices they offer and has them read.
//! What a provider's requests and answers look like stays in here.

use std::time::Duration;

use serde_json::Value;

use crate::chat_model_settings::Provider;

mod chat;
mod image;
mod speech;
mod voice;

pub use chat::Tokens;
pub use image::{ImageTokens, Picture};
pub use speech::{SAMPLE_RATE, Sound};
pub use voice::AccountVoice;

/// The version of Anthropic's API whose requests and answers are used here.
const ANTHROPIC_VERSION: &str = "2026-10-21";

/// Where a provider is reached, and the key it knows the product by.
#[derive(Clone)]
pub struct Endpoint {
    pub base_url: String,
    /// Paid for by the owner, so it is never logged.
    pub api_key: String,
}

/// Every provider's endpoint.
#[derive(Clone)]
pub struct Endpoints {
    pub openai: Endpoint,
    pub anthropic: Endpoint,
    pub xai: Endpoint,
    pub gemini: Endpoint,
    pub elevenlabs: Endpoint,
}

/// Talks to the AI providers.
#[derive(Clone)]
pub struct AiClient {
    http: reqwest::Client,
    endpoints: Endpoints,
}

/// A call the provider refused or did not answer.
#[derive(Debug, thiserror::Error)]
pub enum AiError {
    #[error("the AI provider did not answer the call: {0}")]
    Unanswered(#[from] reqwest::Error),
    #[error("there is no way to ask this model yet")]
    Unsupported,
}

/// A number of tokens as a provider reports it, if it does.
fn token_count(reported: &Value) -> Option<u32> {
    reported.as_u64()?.try_into().ok()
}

impl AiClient {
    pub fn new(endpoints: Endpoints) -> Result<Self, reqwest::Error> {
        let http = reqwest::Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .build()?;
        Ok(Self { http, endpoints })
    }

    /// Posts `body` to the provider's `path`. The JSON of a successful answer
    /// that was complete within `timeout`.
    async fn post(
        &self,
        provider: Provider,
        path: &str,
        body: &Value,
        timeout: Duration,
    ) -> Result<Value, AiError> {
        let Endpoint { base_url, api_key } = match provider {
            Provider::OpenAi => &self.endpoints.openai,
            Provider::Anthropic => &self.endpoints.anthropic,
            Provider::Xai => &self.endpoints.xai,
            Provider::Google => &self.endpoints.gemini,
        };
        let request = self.http.post(format!("{base_url}{path}"));
        let request = match provider {
            Provider::OpenAi | Provider::Xai => request.bearer_auth(api_key),
            Provider::Anthropic => request
                .header("x-api-key", api_key)
                .header("anthropic-version", ANTHROPIC_VERSION),
            Provider::Google => request.header("x-goog-api-key", api_key),
        };
        let answer = request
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
