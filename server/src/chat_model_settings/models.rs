//! The chat models the product offers.

use serde::{Deserialize, Serialize};

/// The company that runs a model.
#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "UPPERCASE")]
pub enum Provider {
    OpenAi,
    Anthropic,
    Xai,
    Google,
}

/// Every offered model with its provider, in the order the Data Models page
/// shows them.
pub const MODELS: [(&str, Provider); 19] = [
    ("gpt-6.1-sol", Provider::OpenAi),
    ("gpt-6-astra", Provider::OpenAi),
    ("gpt-6-sol", Provider::OpenAi),
    ("gpt-5.5", Provider::OpenAi),
    ("gpt-5.6-sol", Provider::OpenAi),
    ("gpt-5.6-terra", Provider::OpenAi),
    ("gpt-5.6-luna", Provider::OpenAi),
    ("claude-sonnet-4-5", Provider::Anthropic),
    ("claude-sonnet-5", Provider::Anthropic),
    ("claude-haiku-4-5", Provider::Anthropic),
    ("claude-opus-4-8", Provider::Anthropic),
    ("claude-opus-5-5", Provider::Anthropic),
    ("grok-4.6", Provider::Xai),
    ("grok-4.3", Provider::Xai),
    ("gemini-3.1-pro-preview", Provider::Google),
    ("gemini-3-flash-preview", Provider::Google),
    ("gemini-3.5-flash", Provider::Google),
    ("gemini-3.6-flash", Provider::Google),
    ("gemini-3.7-flash", Provider::Google),
];

/// The name of an offered model.
#[derive(PartialEq, Eq, PartialOrd, Ord, Deserialize)]
#[serde(try_from = "String")]
pub struct ModelName(String);

impl ModelName {
    pub fn as_str(&self) -> &str {
        &self.0
    }
}

impl TryFrom<String> for ModelName {
    type Error = &'static str;

    fn try_from(name: String) -> Result<Self, Self::Error> {
        if MODELS.iter().any(|(offered, _)| *offered == name) {
            Ok(Self(name))
        } else {
            Err("not a model the product offers")
        }
    }
}
