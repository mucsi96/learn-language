//! The AI providers: asks their chat models, has their image models draw, lists
//! the voices they offer, has them read and has speech transcribed.
//! What a provider's requests and answers look like stays in here. A refusal for
//! billing reasons is remembered here, whatever becomes of the work.

use std::error::Error;
use std::time::Duration;

use reqwest::{RequestBuilder, Response};
use serde_json::Value;

use crate::chat_model_settings::Provider;
use crate::db::DbPool;
use crate::provider_billing::{self, BillingProvider};

mod chat;
mod image;
mod refusal;
mod speech;
mod transcription;
mod voice;

pub use chat::Tokens;
pub use image::{ImageTokens, Picture};
pub use speech::{SAMPLE_RATE, Sound};
pub use transcription::{Recording, TRANSCRIPTION_MODEL};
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
    /// Where billing trouble is remembered.
    pool: DbPool,
}

/// A call the provider refused or did not answer.
#[derive(Debug, thiserror::Error)]
pub enum AiError {
    #[error("{} refused the call for billing reasons: {source}", provider.name())]
    Billing {
        provider: BillingProvider,
        source: reqwest::Error,
    },
    #[error("the AI provider did not answer the call: {0}")]
    Unanswered(#[from] reqwest::Error),
}

/// The provider that refused a call for billing reasons, if that is what
/// `failure` is.
pub fn billing_refusal(failure: &(dyn Error + Send + Sync + 'static)) -> Option<BillingProvider> {
    match failure.downcast_ref()? {
        AiError::Billing { provider, .. } => Some(*provider),
        AiError::Unanswered(_) => None,
    }
}

/// The provider whose billing trouble is told to the learner, if it is.
fn billing_provider(provider: Provider) -> Option<BillingProvider> {
    match provider {
        Provider::OpenAi => Some(BillingProvider::OpenAi),
        Provider::Anthropic => Some(BillingProvider::Anthropic),
        Provider::Xai => Some(BillingProvider::Xai),
        Provider::Google => None,
    }
}

/// A number of tokens as a provider reports it, if it does.
fn token_count(reported: &Value) -> Option<u32> {
    reported.as_u64()?.try_into().ok()
}

impl AiClient {
    pub fn new(endpoints: Endpoints, pool: DbPool) -> Result<Self, reqwest::Error> {
        let http = reqwest::Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .build()?;
        Ok(Self {
            http,
            endpoints,
            pool,
        })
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
        let request = self.request(provider, path).timeout(timeout).json(body);
        self.answer(provider, request).await
    }

    /// A request to post to the provider's `path`, with the key it knows the
    /// product by.
    fn request(&self, provider: Provider, path: &str) -> RequestBuilder {
        let Endpoint { base_url, api_key } = match provider {
            Provider::OpenAi => &self.endpoints.openai,
            Provider::Anthropic => &self.endpoints.anthropic,
            Provider::Xai => &self.endpoints.xai,
            Provider::Google => &self.endpoints.gemini,
        };
        let request = self.http.post(format!("{base_url}{path}"));
        match provider {
            Provider::OpenAi | Provider::Xai => request.bearer_auth(api_key),
            Provider::Anthropic => request
                .header("x-api-key", api_key)
                .header("anthropic-version", ANTHROPIC_VERSION),
            Provider::Google => request.header("x-goog-api-key", api_key),
        }
    }

    /// Sends `request` to `provider`. The JSON of a successful answer.
    async fn answer(&self, provider: Provider, request: RequestBuilder) -> Result<Value, AiError> {
        let answer = request.send().await?;
        let answer = self.accepted(billing_provider(provider), answer).await?;
        Ok(answer.json().await?)
    }

    /// The `answer` if it is no refusal. A refusal for billing reasons is
    /// remembered before the caller learns of it. `provider` is `None` for one
    /// whose billing refusals are not told apart.
    async fn accepted(
        &self,
        provider: Option<BillingProvider>,
        answer: Response,
    ) -> Result<Response, AiError> {
        let Err(source) = answer.error_for_status_ref() else {
            return Ok(answer);
        };
        let Some(provider) = provider else {
            return Err(source.into());
        };
        let status = answer.status();
        // The status alone can tell the reason, so a body that cannot be read is no failure.
        let body = answer.json().await.unwrap_or_default();
        if !refusal::is_billing(provider, status, &body) {
            return Err(source.into());
        }
        provider_billing::remember(&self.pool, provider).await;
        Err(AiError::Billing { provider, source })
    }
}
