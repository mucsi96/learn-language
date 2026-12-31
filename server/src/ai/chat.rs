use std::iter;
use std::time::Duration;

use base64::Engine;
use base64::prelude::BASE64_STANDARD;
use serde_json::{Value, json};

use super::{AiClient, AiError, Picture, token_count};
use crate::chat_model_settings::{ChatModel, Provider};

/// Leaves room for models that think before they answer.
const TIMEOUT: Duration = Duration::from_mins(5);

/// Anthropic requires a limit. It includes thinking, so it is far more than an
/// answer needs.
const ANTHROPIC_MAX_TOKENS: u32 = 16_000;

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
    /// Asks `model` for JSON that follows `schema`. It sees the `pictures` before
    /// it reads the `prompt`. The answered text can still be anything, so the
    /// caller has to parse it.
    pub(crate) async fn ask(
        &self,
        model: &ChatModel,
        prompt: &str,
        pictures: &[Picture],
        schema: &Value,
    ) -> Result<ChatAnswer, AiError> {
        match model.provider {
            Provider::OpenAi | Provider::Xai => {
                self.ask_responses(model, prompt, pictures, schema).await
            }
            Provider::Anthropic => self.ask_messages(model, prompt, pictures, schema).await,
            Provider::Google => {
                self.ask_generate_content(model, prompt, pictures, schema)
                    .await
            }
        }
    }

    /// The Responses API, which OpenAI and xAI share.
    async fn ask_responses(
        &self,
        model: &ChatModel,
        prompt: &str,
        pictures: &[Picture],
        schema: &Value,
    ) -> Result<ChatAnswer, AiError> {
        let mut format = json!({ "type": "json_schema", "name": "answer", "schema": schema });
        // xAI documents no such option: it always follows the schema.
        if matches!(model.provider, Provider::OpenAi) {
            format["strict"] = json!(true);
        }
        // Not stored at the provider: the prompts hold the learner's sentences.
        let request = json!({
            "model": model.name,
            "input": responses_input(prompt, pictures),
            "store": false,
            "text": { "format": format },
        });
        let answer = self
            .post(model.provider, "/v1/responses", &request, TIMEOUT)
            .await?;
        // Besides messages, the output can hold what the model thought.
        let messages = items(&answer["output"])
            .filter(|item| item["type"] == "message")
            .flat_map(|message| items(&message["content"]))
            .filter(|part| part["type"] == "output_text");
        Ok(ChatAnswer {
            text: joined_text(messages),
            tokens: responses_tokens(&answer["usage"]),
        })
    }

    /// Anthropic's Messages API.
    async fn ask_messages(
        &self,
        model: &ChatModel,
        prompt: &str,
        pictures: &[Picture],
        schema: &Value,
    ) -> Result<ChatAnswer, AiError> {
        let request = json!({
            "model": model.name,
            "max_tokens": ANTHROPIC_MAX_TOKENS,
            "messages": [{ "role": "user", "content": messages_content(prompt, pictures) }],
            "output_config": { "format": { "type": "json_schema", "schema": schema } },
        });
        let answer = self
            .post(model.provider, "/v1/messages", &request, TIMEOUT)
            .await?;
        let texts = items(&answer["content"]).filter(|block| block["type"] == "text");
        Ok(ChatAnswer {
            text: joined_text(texts),
            tokens: messages_tokens(&answer["usage"]),
        })
    }

    /// Google's Gemini API.
    async fn ask_generate_content(
        &self,
        model: &ChatModel,
        prompt: &str,
        pictures: &[Picture],
        schema: &Value,
    ) -> Result<ChatAnswer, AiError> {
        let request = json!({
            "contents": [{ "role": "user", "parts": generate_content_parts(prompt, pictures) }],
            "generationConfig": {
                "responseFormat": {
                    "text": { "mimeType": "APPLICATION_JSON", "schema": schema },
                },
            },
        });
        let path = format!("/v1beta/models/{}:generateContent", model.name);
        let answer = self.post(model.provider, &path, &request, TIMEOUT).await?;
        let texts = items(&answer["candidates"][0]["content"]["parts"])
            .filter(|part| part["thought"] != true);
        Ok(ChatAnswer {
            text: joined_text(texts),
            tokens: generate_content_tokens(&answer["usageMetadata"]),
        })
    }
}

/// The question for the Responses API: a plain text, or a message with pictures.
fn responses_input(prompt: &str, pictures: &[Picture]) -> Value {
    if pictures.is_empty() {
        return json!(prompt);
    }
    let images = pictures.iter().map(|picture| {
        let Picture { content_type, .. } = picture;
        let data = base64(picture);
        json!({
            "type": "input_image",
            "image_url": format!("data:{content_type};base64,{data}"),
            "detail": "high",
        })
    });
    let text = json!({ "type": "input_text", "text": prompt });
    let content: Vec<Value> = images.chain(iter::once(text)).collect();
    json!([{ "role": "user", "content": content }])
}

/// The question for the Messages API: a plain text, or blocks with pictures.
fn messages_content(prompt: &str, pictures: &[Picture]) -> Value {
    if pictures.is_empty() {
        return json!(prompt);
    }
    let images = pictures.iter().map(|picture| {
        let source = json!({
            "type": "base64",
            "media_type": picture.content_type,
            "data": base64(picture),
        });
        json!({ "type": "image", "source": source })
    });
    let text = json!({ "type": "text", "text": prompt });
    images.chain(iter::once(text)).collect()
}

/// The question for the Gemini API, which always has parts.
fn generate_content_parts(prompt: &str, pictures: &[Picture]) -> Value {
    let images = pictures.iter().map(|picture| {
        json!({
            "inlineData": { "mimeType": picture.content_type, "data": base64(picture) },
        })
    });
    images
        .chain(iter::once(json!({ "text": prompt })))
        .collect()
}

fn base64(picture: &Picture) -> String {
    BASE64_STANDARD.encode(&picture.data)
}

/// The items of a list in an answer, none when there is no list.
fn items(list: &Value) -> impl Iterator<Item = &Value> {
    list.as_array().into_iter().flatten()
}

/// The `text` of all `parts` in a row, `None` when no part has one.
fn joined_text<'a>(parts: impl Iterator<Item = &'a Value>) -> Option<String> {
    let texts: Vec<&str> = parts.filter_map(|part| part["text"].as_str()).collect();
    (!texts.is_empty()).then(|| texts.concat())
}

/// All but the input is output: OpenAI counts thinking among its
/// `output_tokens` and xAI does not, but the total has it for both.
fn responses_tokens(usage: &Value) -> Option<Tokens> {
    let input = token_count(&usage["input_tokens"])?;
    let total = token_count(&usage["total_tokens"])?;
    Some(Tokens {
        input,
        output: total.checked_sub(input)?,
    })
}

/// Anthropic counts thinking among its `output_tokens`.
fn messages_tokens(usage: &Value) -> Option<Tokens> {
    Some(Tokens {
        input: token_count(&usage["input_tokens"])?,
        output: token_count(&usage["output_tokens"])?,
    })
}

/// Google counts thinking apart, and leaves that count out when there was none.
fn generate_content_tokens(usage: &Value) -> Option<Tokens> {
    let answer = token_count(&usage["candidatesTokenCount"])?;
    let thinking = token_count(&usage["thoughtsTokenCount"]).unwrap_or(0);
    Some(Tokens {
        input: token_count(&usage["promptTokenCount"])?,
        output: answer.checked_add(thinking)?,
    })
}
