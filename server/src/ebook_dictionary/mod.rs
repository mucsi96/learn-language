//! Explains a German word the learner highlights in an e-book, for the
//! dictionary plugin of the e-reader. The plugin is installed on devices, so the
//! path, the request and the text of the answer stay as they are.

use std::str::FromStr;

use axum::Router;
use axum::extract::State;
use axum::routing::post;
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::ai::{self, AiClient};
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

/// Why no word can be explained, as the plugin shows it to the reader.
const NO_TRANSLATION_MODEL: &str = "No primary chat model configured for Translation";

pub fn routes() -> Router<AppState> {
    Router::new().route(PATH, post(explain))
}

/// What the plugin sends. Every text is optional here, so that a missing one can
/// be named to the reader.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct LookupRequest {
    book_title: Option<String>,
    author: Option<String>,
    target_language: Option<String>,
    sentence: Option<String>,
    highlighted_word: Option<String>,
}

/// A highlighted word and where it stands. Serialized, it is what a model is
/// told about them.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Lookup {
    book_title: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    author: Option<String>,
    /// The text around the word, up to a whole page.
    #[serde(skip_serializing_if = "Option::is_none")]
    sentence: Option<String>,
    highlighted_word: String,
    #[serde(skip_serializing)]
    target_language: TargetLanguage,
}

impl TryFrom<LookupRequest> for Lookup {
    type Error = AppError;

    fn try_from(request: LookupRequest) -> Result<Self, AppError> {
        Ok(Self {
            book_title: required(request.book_title, "Book title is required")?,
            author: request.author.and_then(given),
            sentence: request.sentence.and_then(given),
            highlighted_word: required(request.highlighted_word, "Highlighted word is required")?,
            target_language: required(request.target_language, "Target language is required")?
                .parse()?,
        })
    }
}

/// The text without surrounding whitespace. A blank one is the same as none.
fn given(text: String) -> Option<String> {
    let text = text.trim();
    (!text.is_empty()).then(|| text.to_owned())
}

/// The text, or a refusal with the `reason` when it is missing or blank.
fn required(text: Option<String>, reason: &'static str) -> Result<String, AppError> {
    text.and_then(given).ok_or(AppError::Invalid(reason.into()))
}

/// The language a word is explained in.
#[derive(Clone, Copy)]
enum TargetLanguage {
    English,
    Hungarian,
}

impl FromStr for TargetLanguage {
    type Err = AppError;

    fn from_str(code: &str) -> Result<Self, AppError> {
        match code {
            "en" => Ok(Self::English),
            "hu" => Ok(Self::Hungarian),
            _ => Err(AppError::Invalid(
                format!("Unsupported target language: {code}").into(),
            )),
        }
    }
}

/// Answers the explanation as the text the e-reader shows.
async fn explain(
    _: DictionaryToken,
    State(ai): State<AiClient>,
    State(pool): State<DbPool>,
    request: Result<extract::Json<LookupRequest>, AppError>,
) -> Result<String, AppError> {
    // The plugin shows a refusal to the reader, so it says what is wrong.
    let extract::Json(request) = request.map_err(|error| match error {
        AppError::BadRequest => AppError::Invalid(
            "The request must be a JSON object with the text fields of a lookup".into(),
        ),
        other => other,
    })?;
    let lookup = Lookup::try_from(request)?;
    // A task of its own goes on when the e-reader gives up waiting: the model's
    // answer is paid for, so the call has to be logged.
    let explanation = tokio::spawn(async move { look_up(&ai, &pool, &lookup).await }).await??;
    Ok(reader_text(&explanation))
}

/// Has the primary translation model explain the word. No other model takes
/// over when it fails. The reader is told of what only the learner can put
/// right: a missing primary model and trouble with the provider's billing.
async fn look_up(ai: &AiClient, pool: &DbPool, lookup: &Lookup) -> Result<Explanation, AppError> {
    let task = ChatTask::Translation;
    // The connection goes back to the pool before the model is asked.
    let model = {
        let mut conn = pool.get().await?;
        chat_model_settings::primary_model(&mut conn, task).await?
    }
    .ok_or(AppError::NotReady(NO_TRANSLATION_MODEL.into()))?;
    let question = question::question(lookup);
    chat_answers::logged_answer(ai, pool, model, task, &question, question::read_explanation)
        .await
        .map_err(|failure| match ai::billing_refusal(failure.as_ref()) {
            Some(provider) => AppError::NotReady(provider.reason().into()),
            None => AppError::internal(failure),
        })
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
