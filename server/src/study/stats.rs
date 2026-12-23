//! The statistics of the session of the day (legacy
//! `StudySessionController.getSessionStats` and
//! `StudySessionService.buildSessionStats`).

use axum::Json;
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use chrono::NaiveDateTime;
use diesel::{ExpressionMethods, QueryDsl, QueryResult, Queryable};
use diesel_async::{AsyncPgConnection, RunQueryDsl};
use serde::Serialize;

use super::session_of_day;
use crate::auth::ReadDecks;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract::Path;
use crate::schema::learn_language::{review_logs, study_session_cards};
use crate::timezone::CallerDay;

/// Legacy `SessionStatsResponse`, in its field order. `personStats` stays
/// empty: legacy fills it only for `WITH_PARTNER` sessions (F37).
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct SessionStatsResponse {
    total_duration_ms: i64,
    average_duration_ms: i64,
    good_count: i32,
    bad_count: i32,
    study_mode: String,
    person_stats: [(); 0],
}

/// The columns of a review log the statistics read.
#[derive(Debug, Queryable)]
struct ReviewLog {
    card_id: String,
    learning_partner_id: Option<i32>,
    rating: i32,
    review_duration: Option<i64>,
}

/// The logs of one card and learning partner.
struct Review<'a> {
    card_id: &'a str,
    learning_partner_id: Option<i32>,
    /// Of the first log.
    duration_ms: i64,
    /// Any log rated below 3.
    struggled: bool,
}

#[derive(Debug, PartialEq)]
struct Totals {
    total_duration_ms: i64,
    average_duration_ms: i64,
    good_count: i32,
    bad_count: i32,
}

/// `204` without a session of the caller's day; reads only.
pub async fn stats(
    _: ReadDecks,
    day: CallerDay,
    Path(source_id): Path<String>,
    DbConn(mut conn): DbConn,
) -> Result<Response, AppError> {
    let Some(session) = session_of_day(&mut conn, &source_id, day).await? else {
        return Ok(StatusCode::NO_CONTENT.into_response());
    };
    let card_ids = session_card_ids(&mut conn, &session.id).await?;
    let logs = review_logs_since(&mut conn, &card_ids, day.start).await?;
    let totals = session_stats(&logs);
    Ok(Json(SessionStatsResponse {
        total_duration_ms: totals.total_duration_ms,
        average_duration_ms: totals.average_duration_ms,
        good_count: totals.good_count,
        bad_count: totals.bad_count,
        study_mode: session.study_mode,
        person_stats: [],
    })
    .into_response())
}

async fn session_card_ids(
    conn: &mut AsyncPgConnection,
    session_id: &str,
) -> QueryResult<Vec<String>> {
    study_session_cards::table
        .filter(study_session_cards::session_id.eq(session_id))
        .select(study_session_cards::card_id)
        .load(conn)
        .await
}

/// Legacy `findByCardIdInAndReviewGreaterThanEqualOrderByIdAsc`.
async fn review_logs_since(
    conn: &mut AsyncPgConnection,
    card_ids: &[String],
    start: NaiveDateTime,
) -> QueryResult<Vec<ReviewLog>> {
    review_logs::table
        .filter(review_logs::card_id.eq_any(card_ids))
        .filter(review_logs::review.ge(start))
        .order(review_logs::id)
        .select((
            review_logs::card_id,
            review_logs::learning_partner_id,
            review_logs::rating,
            review_logs::review_duration,
        ))
        .load(conn)
        .await
}

/// Legacy `buildSessionStats` over logs in id order: one review per card and
/// learning partner (no partner is one key). A review with any rating below
/// 3 is struggled. The durations are those of each review's first log
/// (missing as 0); the average divides as Java's `long` does.
fn session_stats(logs: &[ReviewLog]) -> Totals {
    // In first-seen order, as legacy's `LinkedHashMap`.
    let mut reviews: Vec<Review> = Vec::new();
    for log in logs {
        let struggled = log.rating < 3;
        match reviews.iter_mut().find(|review| {
            review.card_id == log.card_id && review.learning_partner_id == log.learning_partner_id
        }) {
            Some(review) => review.struggled |= struggled,
            None => reviews.push(Review {
                card_id: &log.card_id,
                learning_partner_id: log.learning_partner_id,
                duration_ms: log.review_duration.unwrap_or(0),
                struggled,
            }),
        }
    }
    let total_duration_ms: i64 = reviews.iter().map(|review| review.duration_ms).sum();
    let count = reviews.len() as i64;
    let bad_count = reviews.iter().filter(|review| review.struggled).count() as i32;
    Totals {
        total_duration_ms,
        average_duration_ms: if count > 0 {
            total_duration_ms / count
        } else {
            0
        },
        good_count: reviews.len() as i32 - bad_count,
        bad_count,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn log(card_id: &str, partner: Option<i32>, rating: i32, duration: Option<i64>) -> ReviewLog {
        ReviewLog {
            card_id: card_id.to_owned(),
            learning_partner_id: partner,
            rating,
            review_duration: duration,
        }
    }

    fn totals(total: i64, average: i64, good: i32, bad: i32) -> Totals {
        Totals {
            total_duration_ms: total,
            average_duration_ms: average,
            good_count: good,
            bad_count: bad,
        }
    }

    #[test]
    fn no_logs() {
        assert_eq!(session_stats(&[]), totals(0, 0, 0, 0));
    }

    #[test]
    fn groups_by_card_and_partner() {
        let logs = [
            log("gut", None, 3, Some(1000)),
            log("gut", Some(7), 3, Some(2000)),
            log("gut", None, 3, Some(4000)),
            log("dritte", Some(7), 3, Some(8000)),
            log("gut", Some(7), 3, Some(16000)),
        ];
        assert_eq!(session_stats(&logs), totals(11000, 3666, 3, 0));
    }

    #[test]
    fn struggled_on_any_rating_below_three() {
        let logs = [
            log("gut", None, 3, None),
            log("gut", None, 2, None),
            log("dritte", None, 1, None),
            log("dritte", None, 4, None),
            log("eins", None, 3, None),
            log("eins", None, 4, None),
        ];
        assert_eq!(session_stats(&logs), totals(0, 0, 1, 2));
    }

    #[test]
    fn duration_of_the_first_log_with_null_as_zero() {
        let logs = [
            log("gut", None, 3, None),
            log("gut", None, 3, Some(5000)),
            log("dritte", None, 1, Some(3000)),
            log("dritte", None, 3, Some(2000)),
        ];
        assert_eq!(session_stats(&logs), totals(3000, 1500, 1, 1));
    }

    #[test]
    fn average_rounds_down() {
        let logs = [
            log("eins", None, 3, Some(1000)),
            log("zwei", None, 3, Some(1000)),
            log("drei", None, 3, Some(1001)),
        ];
        assert_eq!(session_stats(&logs), totals(3001, 1000, 3, 0));
    }
}
