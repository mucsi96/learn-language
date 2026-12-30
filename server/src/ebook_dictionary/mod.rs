//! Explains a German word the learner highlights in an e-book, for the
//! dictionary plugin of the e-reader. The plugin is installed on devices, so the
//! path, the request and the text of the answer stay as they are.

use axum::Router;
use axum::extract::State;
use axum::routing::post;
use serde::{Deserialize, Deserializer, Serialize};

use crate::AppState;
use crate::ai::AiClient;
use crate::api_tokens::DictionaryToken;
use crate::chat_answers;
use crate::chat_model_settings::{self, ChatTask};
use crate::db::DbPool;
use crate::error::AppError;
use crate::extract;

mod question;

use question::Explanation;

/// The lookup's path under `/api`. E-readers call it without a sign-in, so it is
/// exempt from the check for requests forged by other sites.
pub const PATH: &str = "/dictionary";

pub fn routes() -> Router<AppState> {
    Router::new().route(PATH, post(explain))
}

/// A highlighted word and where it stands. Serialized, it is what a model is
/// told about them.
#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
struct Lookup {
    book_title: String,
    #[serde(default, deserialize_with = "given")]
    #[serde(skip_serializing_if = "Option::is_none")]
    author: Option<String>,
    /// The text around the word, up to a whole page.
    #[serde(default, deserialize_with = "given")]
    #[serde(skip_serializing_if = "Option::is_none")]
    sentence: Option<String>,
    highlighted_word: String,
    #[serde(skip_serializing)]
    target_language: TargetLanguage,
}

/// A text the plugin may leave blank, which is the same as not sending it.
fn given<'de, D: Deserializer<'de>>(deserializer: D) -> Result<Option<String>, D::Error> {
    let text = Option::<String>::deserialize(deserializer)?;
    Ok(text
        .map(|text| text.trim().to_owned())
        .filter(|text| !text.is_empty()))
}

/// The language a word is explained in.
#[derive(Clone, Copy, Deserialize)]
enum TargetLanguage {
    #[serde(rename = "en")]
    English,
    #[serde(rename = "hu")]
    Hungarian,
}

/// Answers the explanation as the text the e-reader shows.
async fn explain(
    _: DictionaryToken,
    State(ai): State<AiClient>,
    State(pool): State<DbPool>,
    extract::Json(lookup): extract::Json<Lookup>,
) -> Result<String, AppError> {
    // A task of its own goes on when the e-reader gives up waiting: the model's
    // answer is paid for, so the call has to be logged.
    let explanation = tokio::spawn(async move { look_up(&ai, &pool, &lookup).await }).await??;
    Ok(reader_text(&explanation))
}

/// Has the primary translation model explain the word. No other model takes
/// over when it fails.
async fn look_up(ai: &AiClient, pool: &DbPool, lookup: &Lookup) -> Result<Explanation, AppError> {
    let task = ChatTask::Translation;
    // The connection goes back to the pool before the model is asked.
    let model = {
        let mut conn = pool.get().await?;
        chat_model_settings::primary_model(&mut conn, task).await?
    }
    .ok_or_else(|| AppError::unavailable("no primary chat model configured for Translation"))?;
    let question = question::question(lookup);
    chat_answers::logged_answer(ai, pool, model, task, &question, question::read_explanation)
        .await
        .map_err(AppError::internal)
}

/// Switches on the e-reader's bold markup when a text starts with it.
const MARKUP: char = '\u{FFF1}';
const BOLD_START: char = '\u{FFF2}';
const BOLD_END: char = '\u{FFF3}';

/// The explanation as the e-reader shows it: the translation in bold, then the
/// example above its translation, then the word's forms, if it has any.
fn reader_text(explanation: &Explanation) -> String {
    let Explanation {
        translation,
        example,
        example_translation,
        forms,
    } = explanation;
    let text = format!(
        "{MARKUP}{BOLD_START}{translation}{BOLD_END}\n\n\
         {example}\n\
         {example_translation}"
    );
    if forms.is_empty() {
        text
    } else {
        format!("{text}\n\n{}", forms.join(", "))
    }
}
