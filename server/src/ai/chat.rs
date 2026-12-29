use std::time::Duration;

use serde_json::{Value, json};

use super::{AiClient, AiError};
use crate::chat_model_settings::{ChatModel, Provider};

/// Leaves room for models that think before they answer.
const TIMEOUT: Duration = Duration::from_mins(5);

/// What a chat model answered.
pub struct ChatAnswer {
    /// `None` when the answer holds no text, as when the model declines.
    pub text: Option<String>,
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
