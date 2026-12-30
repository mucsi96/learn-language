//! The log of every AI call the product made, with its usage, cost and time.

use std::collections::HashMap;
use std::time::{Duration, Instant};

use axum::http::StatusCode;
use axum::routing::{get, put};
use axum::{Json, Router};
use bigdecimal::{BigDecimal, ToPrimitive};
use chrono::{DateTime, TimeDelta, Utc};
use diesel_async::AsyncPgConnection;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::AppState;
use crate::ai::{ImageTokens, TRANSCRIPTION_MODEL, Tokens};
use crate::auth::CreateDeck;
use crate::chat_model_settings::{self, ChatModel, ChatTask};
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;
use crate::image_model_settings::ImageModel;
use crate::voices::VoiceModel;

mod cost;
mod store;

pub use store::image_calls_since;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/model-usage-logs", get(list).delete(clear))
        .route("/model-usage-logs/summary", get(summary))
        .route(
            "/model-usage-logs/{id}/rating",
            put(rate).delete(clear_rating),
        )
}

/// When an AI call was made and how long it took.
#[derive(Clone, Copy)]
pub struct CallTime {
    began: DateTime<Utc>,
    took: Duration,
}

impl CallTime {
    fn took_ms(self) -> i64 {
        i64::try_from(self.took.as_millis()).unwrap_or(i64::MAX)
    }
}

/// Makes an AI call and measures its time, to log the call with.
pub async fn timed<T>(call: impl Future<Output = T>) -> (T, CallTime) {
    let began = Utc::now();
    let clock = Instant::now();
    let answer = call.await;
    let took = clock.elapsed();
    (answer, CallTime { began, took })
}

/// Remembers a chat call the provider answered. Calls with the same `request`
/// answered the same question, asked at the same time. `response` is the answer,
/// empty when it cannot be read as what was asked for. Without reported `tokens`
/// the cost is not known either.
pub async fn log_chat(
    conn: &mut AsyncPgConnection,
    model: &ChatModel,
    task: ChatTask,
    request: Uuid,
    tokens: Option<Tokens>,
    response: &str,
    time: CallTime,
) -> diesel::QueryResult<()> {
    let call = store::NewCall {
        model_name: model.name,
        model_type: CallType::Chat.as_str(),
        operation_type: task.as_str(),
        operation_id: Some(request.to_string()),
        input_tokens: tokens.map(|tokens| tokens.input.into()),
        output_tokens: tokens.map(|tokens| tokens.output.into()),
        input_characters: None,
        image_count: None,
        cost_usd: tokens.map(|tokens| cost::of_chat(&model.price, tokens)),
        processing_time_ms: time.took_ms(),
        response_content: Some(response),
        created_at: time.began.naive_utc(),
    };
    store::add(conn, call).await
}

/// Remembers a call for one picture the provider answered. Without reported
/// `tokens` the cost is not known either.
pub async fn log_image(
    conn: &mut AsyncPgConnection,
    model: &ImageModel,
    tokens: Option<ImageTokens>,
    time: CallTime,
) -> diesel::QueryResult<()> {
    let call = store::NewCall {
        model_name: model.name,
        model_type: CallType::Image.as_str(),
        operation_type: Task::ImageGeneration.as_str(),
        operation_id: None,
        input_tokens: tokens
            .map(|tokens| i64::from(tokens.text_input) + i64::from(tokens.image_input)),
        output_tokens: tokens.map(|tokens| tokens.output.into()),
        input_characters: None,
        image_count: Some(1),
        cost_usd: tokens.map(cost::of_picture),
        processing_time_ms: time.took_ms(),
        response_content: None,
        created_at: time.began.naive_utc(),
    };
    store::add(conn, call).await
}

/// Remembers a call for one text read aloud, of `characters` characters, that
/// the provider answered.
pub async fn log_audio(
    conn: &mut AsyncPgConnection,
    model: &VoiceModel,
    characters: u32,
    time: CallTime,
) -> diesel::QueryResult<()> {
    let cost = cost::of_audio(model, characters);
    let task = Task::AudioGeneration;
    add_audio_call(conn, model.name, task, characters, cost, time).await
}

/// Remembers a call that OpenAI answered with a transcription of `characters`
/// characters. It costs nothing here, because its price is not known.
pub async fn log_transcription(
    conn: &mut AsyncPgConnection,
    characters: u32,
    time: CallTime,
) -> diesel::QueryResult<()> {
    let cost = BigDecimal::from(0);
    let task = Task::Transcription;
    add_audio_call(conn, TRANSCRIPTION_MODEL, task, characters, cost, time).await
}

/// Remembers a call about sound whose text has `characters` characters.
async fn add_audio_call(
    conn: &mut AsyncPgConnection,
    model_name: &str,
    task: Task,
    characters: u32,
    cost_usd: BigDecimal,
    time: CallTime,
) -> diesel::QueryResult<()> {
    let call = store::NewCall {
        model_name,
        model_type: CallType::Audio.as_str(),
        operation_type: task.as_str(),
        operation_id: None,
        input_tokens: None,
        output_tokens: None,
        input_characters: Some(characters.into()),
        image_count: None,
        cost_usd: Some(cost_usd),
        processing_time_ms: time.took_ms(),
        response_content: None,
        created_at: time.began.naive_utc(),
    };
    store::add(conn, call).await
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
    /// The learner's rating from 1 to 5, if there is one.
    rating: Option<i32>,
    /// The listed call with the primary answer to the same request, which may be
    /// this one; none when no other listed call answered it.
    primary_call_id: Option<i32>,
}

impl Call {
    fn new(stored: store::StoredCall, primary_call_id: Option<i32>) -> Result<Self, String> {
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
            rating: stored.rating,
            primary_call_id,
        })
    }
}

/// The primary answer to the request of every call that shares its request with
/// others in `calls`, both as identifiers. `calls` are newest first, and
/// `primary_models` has the primary model of each task. The newest answer by that
/// model is the primary one, or the newest of all when the model gave none.
fn primary_answers(
    calls: &[store::StoredCall],
    primary_models: &HashMap<String, &str>,
) -> HashMap<i32, i32> {
    let mut requests: HashMap<&str, Vec<&store::StoredCall>> = HashMap::new();
    for call in calls {
        if let Some(request) = &call.operation_id {
            requests.entry(request).or_default().push(call);
        }
    }
    requests
        .into_values()
        .filter(|answers| answers.len() > 1)
        .flat_map(|answers| {
            let primary = answers
                .iter()
                .find(|call| {
                    primary_models.get(&call.operation_type) == Some(&call.model_name.as_str())
                })
                .unwrap_or(&answers[0])
                .id;
            answers.into_iter().map(move |call| (call.id, primary))
        })
        .collect()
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

/// How good the learner finds an answer: 1 to 5 stars.
#[derive(Deserialize)]
#[serde(try_from = "i32")]
struct Rating(i32);

impl TryFrom<i32> for Rating {
    type Error = &'static str;

    fn try_from(stars: i32) -> Result<Self, Self::Error> {
        (1..=5)
            .contains(&stars)
            .then_some(Self(stars))
            .ok_or("a rating is a whole number from 1 to 5")
    }
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct RatingInput {
    rating: Rating,
}

/// How a model did at a task, over all its remembered calls.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ModelSummary {
    /// As stored, like the task of a call.
    task: String,
    model: String,
    total_calls: i64,
    rated_calls: i64,
    /// With two decimals; none without rated calls.
    average_rating: Option<f64>,
    /// A decimal string, so that the sum stays exact.
    total_cost_usd: String,
}

impl From<store::StoredSummary> for ModelSummary {
    fn from(stored: store::StoredSummary) -> Self {
        Self {
            average_rating: average_rating_hundredths(&stored)
                .map(|hundredths| hundredths as f64 / 100.0),
            task: stored.task,
            model: stored.model,
            total_calls: stored.total_calls,
            rated_calls: stored.rated_calls,
            total_cost_usd: stored.total_cost_usd.unwrap_or_default().to_plain_string(),
        }
    }
}

/// The average rating in hundredths, half rounded up. Integers keep an average
/// such as 4.005, which has no exact floating point form, from being rounded down.
fn average_rating_hundredths(stored: &store::StoredSummary) -> Option<i64> {
    let count = stored.rated_calls;
    stored
        .rating_sum
        .and_then(|sum| (200 * sum + count).checked_div(2 * count))
}

/// The models by average rating as shown, highest first and unrated ones last.
/// Models with the same average follow each other by name.
fn summarize(mut stored: Vec<store::StoredSummary>) -> Vec<ModelSummary> {
    stored.sort_by(|a, b| {
        average_rating_hundredths(b)
            .cmp(&average_rating_hundredths(a))
            .then_with(|| a.model.cmp(&b.model))
    });
    stored.into_iter().map(ModelSummary::from).collect()
}

/// The calls that match the filter, newest first.
async fn list(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(filter): extract::Query<CallFilter>,
) -> Result<Json<Vec<Call>>, AppError> {
    let stored = store::list(&mut conn, &filter).await?;
    let primary_models = chat_model_settings::primary_models(&mut conn).await?;
    let primary_answers = primary_answers(&stored, &primary_models);
    let calls = stored
        .into_iter()
        .map(|call| {
            let primary_call_id = primary_answers.get(&call.id).copied();
            Call::new(call, primary_call_id)
        })
        .collect::<Result<_, _>>()
        .map_err(AppError::internal)?;
    Ok(Json(calls))
}

/// Clears the calls that match the filter, which must name a day.
async fn clear(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(filter): extract::Query<CallFilter>,
) -> Result<StatusCode, AppError> {
    let day = filter.day.ok_or(AppError::BadRequest)?;
    store::clear(&mut conn, day, filter.call_type, filter.task).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Rates a chat call and the identical answers to its request.
async fn rate(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Path(id): extract::Path<i32>,
    extract::Json(input): extract::Json<RatingInput>,
) -> Result<StatusCode, AppError> {
    let Rating(stars) = input.rating;
    store::rate(&mut conn, id, Some(stars)).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Clears the rating of a chat call and of the identical answers to its request.
async fn clear_rating(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Path(id): extract::Path<i32>,
) -> Result<StatusCode, AppError> {
    store::rate(&mut conn, id, None).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Every model at every task it was called for, best rated first.
async fn summary(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
) -> Result<Json<Vec<ModelSummary>>, AppError> {
    Ok(Json(summarize(store::summary(&mut conn).await?)))
}

#[cfg(test)]
mod tests {
    use std::collections::HashMap;

    use chrono::NaiveDateTime;

    use super::store::{StoredCall, StoredSummary};
    use super::{primary_answers, summarize};

    #[test]
    fn picks_the_primary_answer_of_every_request_with_several() {
        let call = |id, request: Option<&str>, task: &str, model: &str| StoredCall {
            id,
            model_name: model.to_owned(),
            model_type: "CHAT".to_owned(),
            operation_type: task.to_owned(),
            operation_id: request.map(str::to_owned),
            input_tokens: None,
            output_tokens: None,
            input_characters: None,
            image_count: None,
            cost_usd: None,
            processing_time_ms: None,
            response_content: None,
            rating: None,
            created_at: NaiveDateTime::default(),
        };
        let primary_models = HashMap::from([
            ("TRANSLATION".to_owned(), "gpt-5.6-sol"),
            ("EXTRACTION".to_owned(), "grok-4.6"),
        ]);

        // Newest first, with the calls of the requests among each other.
        let answers = primary_answers(
            &[
                call(13, Some("no-primary-model"), "CLASSIFICATION", "grok-4.6"),
                call(12, Some("several-by-primary"), "TRANSLATION", "grok-4.6"),
                call(11, Some("several-by-primary"), "TRANSLATION", "gpt-5.6-sol"),
                call(
                    10,
                    Some("no-primary-model"),
                    "CLASSIFICATION",
                    "gpt-5.6-sol",
                ),
                call(9, Some("several-by-primary"), "TRANSLATION", "gpt-5.6-sol"),
                call(8, Some("primary-of-another-task"), "EXTRACTION", "gpt-5.5"),
                call(
                    7,
                    Some("primary-of-another-task"),
                    "EXTRACTION",
                    "gpt-5.6-sol",
                ),
                call(6, Some("alone"), "TRANSLATION", "gpt-5.6-sol"),
                call(5, None, "TRANSLATION", "gpt-5.6-sol"),
                call(4, None, "TRANSLATION", "grok-4.6"),
            ],
            &primary_models,
        );

        assert_eq!(
            answers,
            HashMap::from([
                (13, 13),
                (10, 13),
                (12, 11),
                (11, 11),
                (9, 11),
                (8, 8),
                (7, 8),
            ])
        );
    }

    #[test]
    fn orders_models_by_the_average_rating_as_shown() {
        let rated = |model: &str, rated_calls, rating_sum| StoredSummary {
            task: "TRANSLATION".to_owned(),
            model: model.to_owned(),
            total_calls: 1000,
            rated_calls,
            rating_sum,
            total_cost_usd: None,
        };

        let summaries = summarize(vec![
            rated("unrated-b", 0, None),
            rated("unrated-a", 0, None),
            // 4.0049...
            rated("just-below-half", 203, Some(813)),
            // 4.0125 and 4.01 are both shown as 4.01.
            rated("same-b", 80, Some(321)),
            rated("same-a", 100, Some(401)),
            // Exactly 4.005.
            rated("half", 200, Some(801)),
            rated("best", 1, Some(5)),
        ]);

        let shown: Vec<_> = summaries
            .iter()
            .map(|summary| (summary.model.as_str(), summary.average_rating))
            .collect();
        assert_eq!(
            shown,
            [
                ("best", Some(5.0)),
                ("half", Some(4.01)),
                ("same-a", Some(4.01)),
                ("same-b", Some(4.01)),
                ("just-below-half", Some(4.0)),
                ("unrated-a", None),
                ("unrated-b", None),
            ]
        );
    }
}
