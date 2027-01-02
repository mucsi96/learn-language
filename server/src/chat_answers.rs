//! Asks chat models a question and logs every call they answer: one model, or
//! every model enabled for a task, of which the primary one counts.

use std::error::Error;
use std::sync::Arc;

use serde::Serializer;
use serde_json::{Map, Value};
use uuid::Uuid;

use crate::ai::{self, AiClient, Picture};
use crate::chat_model_settings::{ChatModel, ChatTask, TaskModels};
use crate::db::DbPool;
use crate::model_usage;
use crate::provider_billing::BillingProvider;

/// What a chat model is asked, and the JSON schema its answer follows.
pub struct Question {
    pub prompt: String,
    /// What the prompt is about, in this order. Most questions need none.
    pub pictures: Vec<Picture>,
    pub schema: Value,
}

/// Why a model gave no usable answer, for the server's log and
/// `ai::billing_refusal`.
pub type Failure = Box<dyn Error + Send + Sync>;

/// The model answered, but not what it was asked for.
#[derive(Debug, thiserror::Error)]
#[error("the answer is not what was asked for")]
pub struct UnusableAnswer;

/// Asks `model` and logs the call. Returns what `read` makes of the answer, which
/// it gets as it is logged: `laid_out`. An answer it makes nothing of is logged
/// with an empty response.
pub async fn logged_answer<T>(
    ai: &AiClient,
    pool: &DbPool,
    model: &ChatModel,
    task: ChatTask,
    question: &Question,
    read: impl FnOnce(&str) -> Option<T>,
) -> Result<T, Failure> {
    answer_to_request(ai, pool, model, task, Uuid::new_v4(), question, read).await
}

/// Asks `model` and logs the call as one that answered `request`, which it shares
/// with the other models asked the same question at the same time.
async fn answer_to_request<T>(
    ai: &AiClient,
    pool: &DbPool,
    model: &ChatModel,
    task: ChatTask,
    request: Uuid,
    question: &Question,
    read: impl FnOnce(&str) -> Option<T>,
) -> Result<T, Failure> {
    let call = ai.ask(
        model,
        &question.prompt,
        &question.pictures,
        &question.schema,
    );
    let (answer, time) = model_usage::timed(call).await;
    let answer = answer?;
    let text = answer
        .text
        .and_then(|text| laid_out(&text, &question.schema))
        .unwrap_or_default();
    let content = read(&text);
    let response = if content.is_some() { &text } else { "" };
    // Only now: a connection is not kept while the model thinks.
    let mut conn = pool.get().await?;
    model_usage::log_chat(
        &mut conn,
        model,
        task,
        request,
        answer.tokens,
        response,
        time,
    )
    .await?;
    content.ok_or_else(|| UnusableAnswer.into())
}

/// The answered `text` in the one layout answers are remembered in, so that they
/// can be compared line by line: only the values the `schema` requires, in its
/// order, each on its own line. `None` when the text is no JSON object.
fn laid_out(text: &str, schema: &Value) -> Option<String> {
    let answer: Map<String, Value> = serde_json::from_str(text).ok()?;
    let asked_for = schema["required"].as_array()?;
    let values = asked_for
        .iter()
        .filter_map(|name| answer.get_key_value(name.as_str()?));
    let mut layout = Vec::new();
    // Written value by value, because a `Map` would sort them by name.
    serde_json::Serializer::pretty(&mut layout)
        .collect_map(values)
        .ok()?;
    String::from_utf8(layout).ok()
}

/// The answer that counts, and the model that gave it.
pub struct BestAnswer<T> {
    pub model: &'static ChatModel,
    pub content: T,
}

/// No model gave a usable answer. The message is for the learner.
#[derive(Debug, thiserror::Error)]
#[error("Primary model {primary} failed and no other models succeeded")]
pub struct AllFailed {
    primary: &'static str,
    /// The first of the models' providers that refused for billing reasons, if any did.
    pub billing: Option<BillingProvider>,
}

/// Asks all `models` at the same time and waits for every one of them. The
/// primary model's answer counts or, when it failed, that of the first model
/// that succeeded. Calls already made are logged even when the caller gives up
/// waiting, because they are paid for.
pub async fn best_answer<T: Send + 'static>(
    ai: &AiClient,
    pool: &DbPool,
    TaskModels { models, primary }: &TaskModels,
    task: ChatTask,
    question: Question,
    read: impl FnOnce(&str) -> Option<T> + Copy + Send + 'static,
) -> Result<BestAnswer<T>, AllFailed> {
    let question = Arc::new(question);
    let request = Uuid::new_v4();
    // Tasks of their own go on when this future is dropped.
    let calls: Vec<_> = models
        .iter()
        .map(|&model| {
            let (ai, pool, question) = (ai.clone(), pool.clone(), question.clone());
            tokio::spawn(async move {
                answer_to_request(&ai, &pool, model, task, request, &question, read)
                    .await
                    .map(|content| BestAnswer { model, content })
                    .inspect_err(|error| {
                        tracing::error!(?error, model = model.name, "asking a chat model failed");
                    })
            })
        })
        .collect();
    let mut answers = Vec::new();
    let mut billing = None;
    for call in calls {
        match call.await {
            Ok(Ok(answer)) => answers.push(answer),
            Ok(Err(failure)) => {
                billing = billing.or_else(|| ai::billing_refusal(failure.as_ref()));
            }
            // A call that panicked has failed, too.
            Err(_) => {}
        }
    }
    let best = answers
        .iter()
        .position(|answer| answer.model.name == primary.name)
        .unwrap_or(0);
    answers.into_iter().nth(best).ok_or(AllFailed {
        primary: primary.name,
        billing,
    })
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;

    #[test]
    fn lays_out_the_values_asked_for_in_their_order() {
        let schema = json!({ "required": ["word", "example", "forms"] });
        let whole = r#"{
  "word": "das Haus",
  "example": " Das \"Haus\" ist groß.\n",
  "forms": [
    "die Häuser",
    "des Hauses"
  ]
}"#;
        let cases = [
            // On one line, in another order and with a value nobody asked for.
            (
                r#"{"forms":["die Häuser","des Hauses"],"remark":"neuter","example":" Das \"Haus\" ist groß.\n","word":"das Haus"}"#,
                Some(whole),
            ),
            // Spread over lines, with an escaped letter.
            (
                "\n{\t\"word\"\n:\"das Haus\",\r\n\"example\": \" Das \\\"Haus\\\" ist gro\\u00df.\\n\",\n\n\"forms\": [ \"die Häuser\"\n, \"des Hauses\" ] }\n",
                Some(whole),
            ),
            (whole, Some(whole)),
            (
                r#"{ "forms": [], "word": null }"#,
                Some("{\n  \"word\": null,\n  \"forms\": []\n}"),
            ),
            (r#"{ "remark": "neuter" }"#, Some("{}")),
            (r#"["das Haus"]"#, None),
            (r#""das Haus""#, None),
            (r#"{ "word": "das Haus" "#, None),
            (r#"{ "word": "das Haus" } Gern!"#, None),
            ("Sorry, I cannot help with that.", None),
            ("", None),
        ];
        for (text, expected) in cases {
            assert_eq!(laid_out(text, &schema).as_deref(), expected, "{text}");
        }
    }
}
