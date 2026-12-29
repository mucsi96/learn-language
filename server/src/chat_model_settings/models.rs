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

/// What a provider charges for a million tokens, in US cents.
pub struct TokenPrice {
    pub input: u64,
    /// Also for the tokens a model spends on thinking.
    pub output: u64,
}

/// A chat model the product offers, by the name its provider knows it by.
pub struct ChatModel {
    pub name: &'static str,
    pub provider: Provider,
    pub price: TokenPrice,
}

/// Every offered model, in the order the Data Models page shows them.
pub static MODELS: [ChatModel; 19] = [
    ChatModel {
        name: "gpt-6.1-sol",
        provider: Provider::OpenAi,
        price: TokenPrice {
            input: 200,
            output: 1_000,
        },
    },
    ChatModel {
        name: "gpt-6-astra",
        provider: Provider::OpenAi,
        price: TokenPrice {
            input: 1_000,
            output: 5_000,
        },
    },
    ChatModel {
        name: "gpt-6-sol",
        provider: Provider::OpenAi,
        price: TokenPrice {
            input: 200,
            output: 1_000,
        },
    },
    ChatModel {
        name: "gpt-5.5",
        provider: Provider::OpenAi,
        price: TokenPrice {
            input: 500,
            output: 3_000,
        },
    },
    ChatModel {
        name: "gpt-5.6-sol",
        provider: Provider::OpenAi,
        price: TokenPrice {
            input: 500,
            output: 3_000,
        },
    },
    ChatModel {
        name: "gpt-5.6-terra",
        provider: Provider::OpenAi,
        price: TokenPrice {
            input: 200,
            output: 1_200,
        },
    },
    ChatModel {
        name: "gpt-5.6-luna",
        provider: Provider::OpenAi,
        price: TokenPrice {
            input: 20,
            output: 120,
        },
    },
    ChatModel {
        name: "claude-sonnet-4-5",
        provider: Provider::Anthropic,
        price: TokenPrice {
            input: 300,
            output: 1_500,
        },
    },
    ChatModel {
        name: "claude-sonnet-5",
        provider: Provider::Anthropic,
        price: TokenPrice {
            input: 200,
            output: 1_000,
        },
    },
    ChatModel {
        name: "claude-haiku-4-5",
        provider: Provider::Anthropic,
        price: TokenPrice {
            input: 100,
            output: 500,
        },
    },
    ChatModel {
        name: "claude-opus-4-8",
        provider: Provider::Anthropic,
        price: TokenPrice {
            input: 500,
            output: 2_500,
        },
    },
    ChatModel {
        name: "claude-opus-5-5",
        provider: Provider::Anthropic,
        price: TokenPrice {
            input: 400,
            output: 2_000,
        },
    },
    ChatModel {
        name: "grok-4.6",
        provider: Provider::Xai,
        price: TokenPrice {
            input: 200,
            output: 600,
        },
    },
    ChatModel {
        name: "grok-4.3",
        provider: Provider::Xai,
        price: TokenPrice {
            input: 125,
            output: 250,
        },
    },
    ChatModel {
        name: "gemini-3.1-pro-preview",
        provider: Provider::Google,
        price: TokenPrice {
            input: 200,
            output: 1_200,
        },
    },
    ChatModel {
        name: "gemini-3-flash-preview",
        provider: Provider::Google,
        price: TokenPrice {
            input: 50,
            output: 300,
        },
    },
    ChatModel {
        name: "gemini-3.5-flash",
        provider: Provider::Google,
        price: TokenPrice {
            input: 150,
            output: 750,
        },
    },
    ChatModel {
        name: "gemini-3.6-flash",
        provider: Provider::Google,
        price: TokenPrice {
            input: 150,
            output: 750,
        },
    },
    ChatModel {
        name: "gemini-3.7-flash",
        provider: Provider::Google,
        price: TokenPrice {
            input: 150,
            output: 750,
        },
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
