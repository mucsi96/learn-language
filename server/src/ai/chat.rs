use std::time::Duration;

use serde_json::{Value, json};

use super::{AiClient, AiError, token_count};
use crate::chat_model_settings::{ChatModel, Provider};

/// Leaves room for models that think before they answer.
const TIMEOUT: Duration = Duration::from_mins(5);

/// What a chat model answered.
pub struct ChatAnswer {
    /// `None` when the answer holds no text, as when the model declines.
    pub text: Option<String>,
    /// `None` when the provider does not report them.
    pub tokens: Option<Tokens>,
}

/// The tokens a chat call used.
#[derive(Clone, Copy)]
pub struct Tokens {
    pub input: u32,
    /// Includes those spent on thinking.
    pub output: u32,
}

impl AiClient {
    /// Asks `model` for JSON that follows `schema`. The answered text can
    /// still be anything, so the caller has to parse it.
    pub(crate) async fn ask(
        &self,
        model: &ChatModel,
        prompt: &str,
        schema: &Value,
    ) -> Result<ChatAnswer, AiError> {
        match model.provider {
            Provider::OpenAi => {
                // Not stored at the provider: the prompts hold the learner's sentences.
                let request = json!({
                    "model": model.name,
                    "input": prompt,
                    "store": false,
                    "text": {
                        "format": {
                            "type": "json_schema",
                            "name": "answer",
                            "strict": true,
                            "schema": schema,
                        },
                    },
                });
                let answer = self.post_openai("/v1/responses", &request, TIMEOUT).await?;
                Ok(ChatAnswer {
                    text: response_text(&answer),
                    tokens: response_tokens(&answer["usage"]),
                })
            }
            provider @ (Provider::Anthropic | Provider::Xai | Provider::Google) => {
                Err(AiError::UnsupportedProvider(provider))
            }
        }
    }
}

/// The text of a Responses API answer: the `output_text` parts of its
/// messages, among which there can also be what the model thought.
fn response_text(answer: &Value) -> Option<String> {
    let parts: Vec<&str> = answer["output"]
        .as_array()?
        .iter()
        .filter(|item| item["type"] == "message")
        .filter_map(|message| message["content"].as_array())
        .flatten()
        .filter(|part| part["type"] == "output_text")
        .filter_map(|part| part["text"].as_str())
        .collect();
    (!parts.is_empty()).then(|| parts.concat())
}

/// The tokens of a Responses API answer. All but the input is output: not every
/// provider counts thinking among its `output_tokens`, but the total has it.
fn response_tokens(usage: &Value) -> Option<Tokens> {
    let input = token_count(&usage["input_tokens"])?;
    let total = token_count(&usage["total_tokens"])?;
    Some(Tokens {
        input,
        output: total.checked_sub(input)?,
    })
}
