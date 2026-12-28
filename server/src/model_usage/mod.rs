//! The log of every AI call the product made, with its usage, cost and time.

use axum::routing::get;
use axum::{Json, Router};
use bigdecimal::{BigDecimal, ToPrimitive};
use chrono::{DateTime, TimeDelta, Utc};
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;

mod store;

pub fn routes() -> Router<AppState> {
    Router::new().route("/model-usage-logs", get(list))
}

/// The kind of model a call was made to, as stored and on the wire.
#[derive(Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "UPPERCASE")]
enum CallType {
    Chat,
    Image,
    Audio,
}

impl CallType {
    const ALL: [Self; 3] = [Self::Chat, Self::Image, Self::Audio];

    fn as_str(self) -> &'static str {
        match self {
            Self::Chat => "CHAT",
            Self::Image => "IMAGE",
            Self::Audio => "AUDIO",
        }
    }

    /// The type a stored value names, if any.
    fn parse(stored: &str) -> Option<Self> {
        Self::ALL
            .into_iter()
            .find(|call_type| call_type.as_str() == stored)
    }
}

/// What a call can be looked up by having been made for. Besides the tasks a
/// chat model can be chosen for, these are the tasks of other models and one
/// the product no longer does.
#[derive(Clone, Copy, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
enum Task {
    Translation,
    Extraction,
    Classification,
    DuplicateDetection,
    ImageGeneration,
    ImageDescription,
    AudioGeneration,
    Explanation,
    AnswerCheck,
    Transcription,
    LessonDescription,
    CardGeneration,
    SourceContentExtraction,
}

impl Task {
    /// The task as the database stores it.
    fn as_str(self) -> &'static str {
        match self {
            Self::Translation => "TRANSLATION",
            Self::Extraction => "EXTRACTION",
            Self::Classification => "CLASSIFICATION",
            Self::DuplicateDetection => "DUPLICATE_DETECTION",
            Self::ImageGeneration => "IMAGE_GENERATION",
            Self::ImageDescription => "IMAGE_DESCRIPTION",
            Self::AudioGeneration => "AUDIO_GENERATION",
            Self::Explanation => "EXPLANATION",
            Self::AnswerCheck => "ANSWER_CHECK",
            Self::Transcription => "TRANSCRIPTION",
            Self::LessonDescription => "LESSON_DESCRIPTION",
            Self::CardGeneration => "CARD_GENERATION",
            Self::SourceContentExtraction => "SOURCE_CONTENT_EXTRACTION",
        }
    }
}

/// A day of the learner, who alone knows when it starts: from `start` up to,
/// but not including, `end`.
#[derive(Clone, Copy)]
struct Day {
    start: DateTime<Utc>,
    end: DateTime<Utc>,
}

impl Day {
    /// The day the clocks are set back is the longest. The limit keeps a
    /// "day" from covering the whole log.
    const LONGEST: TimeDelta = TimeDelta::hours(25);

    fn new(start: DateTime<Utc>, end: DateTime<Utc>) -> Option<Self> {
        let length = end - start;
        (length > TimeDelta::zero() && length <= Self::LONGEST).then_some(Self { start, end })
    }
}

/// Which calls are meant: those that match everything given.
#[derive(Deserialize)]
#[serde(try_from = "CallFilterInput")]
struct CallFilter {
    day: Option<Day>,
    call_type: Option<CallType>,
    task: Option<Task>,
}

/// A filter as the query string carries it.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct CallFilterInput {
    day_start: Option<DateTime<Utc>>,
    day_end: Option<DateTime<Utc>>,
    #[serde(rename = "type")]
    call_type: Option<CallType>,
    task: Option<Task>,
}

impl TryFrom<CallFilterInput> for CallFilter {
    type Error = &'static str;

    fn try_from(input: CallFilterInput) -> Result<Self, Self::Error> {
        let day = match (input.day_start, input.day_end) {
            (None, None) => None,
            (Some(start), Some(end)) => Some(Day::new(start, end).ok_or("not a day")?),
            _ => return Err("a day needs both its start and its end"),
        };
        Ok(Self {
            day,
            call_type: input.call_type,
            task: input.task,
        })
    }
}

/// A remembered call as the usage log shows it.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Call {
    id: i32,
    created_at: DateTime<Utc>,
    #[serde(rename = "type")]
    call_type: CallType,
    model: String,
    /// As stored: a call stays in the log when its task is no longer known.
    task: String,
    input_tokens: Option<i64>,
    output_tokens: Option<i64>,
    input_characters: Option<i64>,
    image_count: Option<i32>,
    calls_per_dollar: u64,
    processing_time_ms: Option<i64>,
    /// Only what can be opened: the answer of a chat model, unless it is empty.
    response: Option<String>,
}

impl TryFrom<store::StoredCall> for Call {
    type Error = String;

    fn try_from(stored: store::StoredCall) -> Result<Self, Self::Error> {
        let call_type = CallType::parse(&stored.model_type)
            .ok_or_else(|| format!("call {} has an unknown type", stored.id))?;
        Ok(Self {
            id: stored.id,
            created_at: stored.created_at.and_utc(),
            call_type,
            model: stored.model_name,
            task: stored.operation_type,
            input_tokens: stored.input_tokens,
            output_tokens: stored.output_tokens,
            input_characters: stored.input_characters,
            image_count: stored.image_count,
            calls_per_dollar: calls_per_dollar(stored.cost_usd.as_ref()),
            processing_time_ms: stored.processing_time_ms,
            response: stored
                .response_content
                .filter(|text| call_type == CallType::Chat && !text.is_empty()),
        })
    }
}

/// How many calls of this cost one US dollar pays for, rounded down; 0 when
/// the call cost nothing or its cost is not known. Costs are stored in whole
/// millionths of a dollar, so integers keep the division exact.
fn calls_per_dollar(cost_usd: Option<&BigDecimal>) -> u64 {
    const MILLIONTHS: u64 = 1_000_000;
    cost_usd
        .and_then(|cost| (cost * BigDecimal::from(MILLIONTHS)).to_u64())
        .and_then(|cost| MILLIONTHS.checked_div(cost))
        .unwrap_or(0)
}

/// The calls that match the filter, newest first.
async fn list(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(filter): extract::Query<CallFilter>,
) -> Result<Json<Vec<Call>>, AppError> {
    let calls = store::list(&mut conn, &filter)
        .await?
        .into_iter()
        .map(Call::try_from)
        .collect::<Result<_, _>>()
        .map_err(AppError::internal)?;
    Ok(Json(calls))
}
