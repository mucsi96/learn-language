//! `PUT /api/card/{cardId}` (legacy `CardController.updateCard`): stores the
//! scheduling the client computed and, for a grading, logs the review and
//! moves the card to the back of the day's session.

use axum::routing::put;
use axum::{Json, Router};
use chrono::{DateTime, NaiveDateTime, Utc};
use diesel_async::{AsyncConnection, AsyncPgConnection};
use serde::{Deserialize, Deserializer, Serialize};

use super::model::CardData;
use super::store::{self, CardChanges, NewReviewLog};
use crate::AppState;
use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract::{Json as JsonBody, Path};
use crate::study;
use crate::timezone::CallerDay;

/// Legacy FSRS rating bounds (`Again` 1 .. `Easy` 4).
const RATINGS: std::ops::RangeInclusive<i32> = 1..=4;

pub fn routes() -> Router<AppState> {
    Router::new().route("/card/{card_id}", put(update))
}

/// Legacy `CardUpdateRequest` without `data`, `readiness` and `flagged`,
/// which later items bring. Other keys are ignored, as Jackson does. The
/// legacy `Float` fields are `f32`; dates are UTC.
#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CardUpdate {
    #[serde(default, deserialize_with = "utc_date_time")]
    pub due: Option<NaiveDateTime>,
    pub stability: Option<f32>,
    pub difficulty: Option<f32>,
    pub elapsed_days: Option<f32>,
    pub scheduled_days: Option<f32>,
    pub learning_steps: Option<i32>,
    pub reps: Option<i32>,
    pub lapses: Option<i32>,
    pub state: Option<String>,
    #[serde(default, deserialize_with = "utc_date_time")]
    pub last_review: Option<NaiveDateTime>,
    pub learning_partner_id: Option<i32>,
    pub rating: Option<i32>,
    pub review_duration: Option<i64>,
}

#[derive(Debug, Serialize)]
struct UpdateResponse {
    detail: &'static str,
}

async fn update(
    _: CreateDeck,
    day: CallerDay,
    Path(card_id): Path<String>,
    DbConn(mut conn): DbConn,
    JsonBody(request): JsonBody<CardUpdate>,
) -> Result<Json<UpdateResponse>, AppError> {
    conn.transaction(async |conn| update_card(conn, &card_id, request, day).await)
        .await?;
    Ok(Json(UpdateResponse {
        detail: "Card updated successfully",
    }))
}

/// Everything in one transaction: an error after a write rolls it back.
async fn update_card(
    conn: &mut AsyncPgConnection,
    card_id: &str,
    request: CardUpdate,
    day: CallerDay,
) -> Result<(), AppError> {
    let (source_id, data) = store::find(conn, card_id)
        .await?
        .ok_or(AppError::NotFound)?;
    // Legacy saves the whole loaded entity, so `data` is written back in the
    // card model's form.
    let data = CardData::from_stored(data)
        .and_then(serde_json::to_value)
        .map_err(AppError::internal)?;
    store::update(conn, card_id, &changes(&request, data)).await?;
    let Some(rating) = request.rating else {
        return Ok(());
    };
    let grading = Grading::try_from_request(&request, rating).map_err(AppError::internal)?;
    let learning_partner_id = match request.learning_partner_id {
        Some(id) if store::partner_exists(conn, id).await? => Some(id),
        _ => None,
    };
    store::insert_review_log(
        conn,
        &NewReviewLog {
            card_id,
            learning_partner_id,
            rating,
            state: grading.state,
            due: grading.due,
            stability: f64::from(grading.stability),
            difficulty: f64::from(grading.difficulty),
            elapsed_days: f64::from(grading.elapsed_days),
            scheduled_days: f64::from(grading.scheduled_days),
            learning_steps: request.learning_steps,
            review: Utc::now().naive_utc(),
            review_duration: request.review_duration,
        },
    )
    .await?;
    study::move_card_to_back(conn, card_id, &source_id, day).await
}

fn changes(request: &CardUpdate, data: serde_json::Value) -> CardChanges {
    CardChanges {
        data,
        due: request.due,
        stability: request.stability,
        difficulty: request.difficulty,
        elapsed_days: request.elapsed_days,
        scheduled_days: request.scheduled_days,
        learning_steps: request.learning_steps,
        reps: request.reps,
        lapses: request.lapses,
        state: request.state.clone(),
        last_review: request.last_review,
    }
}

/// The values a review log needs. Legacy rejects a grading without them or
/// with a rating outside 1..4 (`IllegalArgumentException`, answered 500), and
/// the log's not-null `state` and `due` columns reject the rest.
#[derive(Debug, PartialEq)]
struct Grading<'a> {
    state: &'a str,
    due: NaiveDateTime,
    stability: f32,
    difficulty: f32,
    elapsed_days: f32,
    scheduled_days: f32,
}

impl<'a> Grading<'a> {
    fn try_from_request(request: &'a CardUpdate, rating: i32) -> Result<Self, &'static str> {
        let (Some(stability), Some(difficulty), Some(elapsed_days), Some(scheduled_days)) = (
            request.stability,
            request.difficulty,
            request.elapsed_days,
            request.scheduled_days,
        ) else {
            return Err(
                "stability, difficulty, elapsedDays, and scheduledDays are required for grading",
            );
        };
        if !RATINGS.contains(&rating) {
            return Err("rating must be between 1 and 4");
        }
        let (Some(state), Some(due)) = (request.state.as_deref(), request.due) else {
            return Err("a review log needs state and due");
        };
        Ok(Self {
            state,
            due,
            stability,
            difficulty,
            elapsed_days,
            scheduled_days,
        })
    }
}

/// Jackson's lenient `LocalDateTime`: a value ending in `Z` is an instant,
/// stored as its UTC date-time; otherwise an ISO local date-time.
fn utc_date_time<'de, D: Deserializer<'de>>(
    deserializer: D,
) -> Result<Option<NaiveDateTime>, D::Error> {
    let Some(value) = Option::<String>::deserialize(deserializer)? else {
        return Ok(None);
    };
    parse_utc_date_time(&value)
        .map(Some)
        .ok_or_else(|| serde::de::Error::custom(format!("invalid date-time: {value}")))
}

fn parse_utc_date_time(value: &str) -> Option<NaiveDateTime> {
    if value.ends_with('Z') {
        DateTime::parse_from_rfc3339(value)
            .ok()
            .map(|instant| instant.naive_utc())
    } else {
        value.parse().ok()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn naive(value: &str) -> NaiveDateTime {
        value.parse().unwrap()
    }

    fn grading_request() -> CardUpdate {
        serde_json::from_str(
            r#"{"due":"2026-12-23T12:10:00.000Z","stability":2.3065,"difficulty":2.11810397,"elapsedDays":0,"scheduledDays":0,"learningSteps":1,"reps":1,"lapses":0,"state":"LEARNING","lastReview":"2026-12-23T12:00:00.000Z","learningPartnerId":null,"rating":3,"reviewDuration":1234,"data":{"x":1},"flagged":true}"#,
        )
        .unwrap()
    }

    #[test]
    fn reads_the_client_request() {
        let request = grading_request();
        assert_eq!(request.due, Some(naive("2026-12-23T12:10:00")));
        assert_eq!(request.last_review, Some(naive("2026-12-23T12:00:00")));
        assert_eq!(request.difficulty, Some(2.118_104));
        assert_eq!(request.elapsed_days, Some(0.0));
        assert_eq!(request.rating, Some(3));
        assert_eq!(request.review_duration, Some(1234));
        assert_eq!(request.learning_partner_id, None);
    }

    #[test]
    fn widens_floats_as_java_does() {
        let request = grading_request();
        assert_eq!(
            f64::from(request.stability.unwrap()).to_string(),
            "2.30649995803833"
        );
        assert_eq!(
            f64::from(request.difficulty.unwrap()).to_string(),
            "2.1181039810180664"
        );
    }

    #[test]
    fn date_times_in_utc_or_local_form() {
        assert_eq!(
            parse_utc_date_time("2026-12-23T12:10:00.123Z"),
            Some(naive("2026-12-23T12:10:00.123"))
        );
        assert_eq!(
            parse_utc_date_time("2026-12-23T12:10:00.123456"),
            Some(naive("2026-12-23T12:10:00.123456"))
        );
        assert_eq!(parse_utc_date_time("2026-12-23"), None);
        assert_eq!(parse_utc_date_time("soon"), None);
        assert!(serde_json::from_str::<CardUpdate>(r#"{"due":"soon"}"#).is_err());
    }

    #[test]
    fn grading_needs_the_scheduling_values_and_a_valid_rating() {
        let request = grading_request();
        assert_eq!(
            Grading::try_from_request(&request, 3),
            Ok(Grading {
                state: "LEARNING",
                due: naive("2026-12-23T12:10:00"),
                stability: 2.3065,
                difficulty: 2.118_104,
                elapsed_days: 0.0,
                scheduled_days: 0.0,
            })
        );
        for rating in [1, 4] {
            assert!(Grading::try_from_request(&request, rating).is_ok());
        }
        for rating in [0, 5, -1] {
            assert!(Grading::try_from_request(&request, rating).is_err());
        }
        let incomplete = [
            CardUpdate {
                stability: None,
                ..grading_request()
            },
            CardUpdate {
                difficulty: None,
                ..grading_request()
            },
            CardUpdate {
                elapsed_days: None,
                ..grading_request()
            },
            CardUpdate {
                scheduled_days: None,
                ..grading_request()
            },
            CardUpdate {
                state: None,
                ..grading_request()
            },
            CardUpdate {
                due: None,
                ..grading_request()
            },
        ];
        for request in &incomplete {
            assert!(Grading::try_from_request(request, 3).is_err());
        }
    }
}
