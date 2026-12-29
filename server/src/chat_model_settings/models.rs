//! The chat models the product offers.

use serde::{Deserialize, Serialize};

/// The company that runs a model.
#[derive(Clone, Copy, Debug, Serialize)]
#[serde(rename_all = "UPPERCASE")]
pub enum Provider {
    OpenAi,
    Anthropic,
    Xai,
    Google,
}

/// A chat model the product offers, by the name its provider knows it by.
pub struct ChatModel {
    pub name: &'static str,
    pub provider: Provider,
}

/// Every offered model, in the order the Data Models page shows them.
pub static MODELS: [ChatModel; 19] = [
    ChatModel {
        name: "gpt-6.1-sol",
        provider: Provider::OpenAi,
    },
    ChatModel {
        name: "gpt-6-astra",
        provider: Provider::OpenAi,
    },
    ChatModel {
        name: "gpt-6-sol",
        provider: Provider::OpenAi,
    },
    ChatModel {
        name: "gpt-5.5",
        provider: Provider::OpenAi,
    },
    ChatModel {
        name: "gpt-5.6-sol",
        provider: Provider::OpenAi,
    },
    ChatModel {
        name: "gpt-5.6-terra",
        provider: Provider::OpenAi,
    },
    ChatModel {
        name: "gpt-5.6-luna",
        provider: Provider::OpenAi,
    },
    ChatModel {
        name: "claude-sonnet-4-5",
        provider: Provider::Anthropic,
    },
    ChatModel {
        name: "claude-sonnet-5",
        provider: Provider::Anthropic,
    },
    ChatModel {
        name: "claude-haiku-4-5",
        provider: Provider::Anthropic,
    },
    ChatModel {
        name: "claude-opus-4-8",
        provider: Provider::Anthropic,
    },
    ChatModel {
        name: "claude-opus-5-5",
        provider: Provider::Anthropic,
    },
    ChatModel {
        name: "grok-4.6",
        provider: Provider::Xai,
    },
    ChatModel {
        name: "grok-4.3",
        provider: Provider::Xai,
    },
    ChatModel {
        name: "gemini-3.1-pro-preview",
        provider: Provider::Google,
    },
    ChatModel {
        name: "gemini-3-flash-preview",
        provider: Provider::Google,
    },
    ChatModel {
        name: "gemini-3.5-flash",
        provider: Provider::Google,
    },
    ChatModel {
        name: "gemini-3.6-flash",
        provider: Provider::Google,
    },
    ChatModel {
        name: "gemini-3.7-flash",
        provider: Provider::Google,
    },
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
        if MODELS.iter().any(|model| model.name == name) {
            Ok(Self(name))
        } else {
            Err("not a model the product offers")
        }
    }
}
