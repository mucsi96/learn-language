//! How many pictures image models may be asked for, counting all pages, cards
//! and models together.

use axum::http::StatusCode;
use axum::routing::get;
use axum::{Json, Router};
use chrono::{NaiveTime, Utc};
use diesel_async::AsyncPgConnection;
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;
use crate::model_usage;

mod store;
mod turns;

pub use turns::{ImageTurns, Next, Turn};

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/image-limits", get(show).put(change))
        .route("/image-limits/today", get(show_today))
}

/// One of the limits the learner can set.
#[derive(Clone, Copy, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
enum Limit {
    PerMinute,
    MaxConcurrent,
    Daily,
}

impl Limit {
    /// The name it is remembered under.
    fn key(self) -> &'static str {
        match self {
            Self::PerMinute => "image-per-minute",
            Self::MaxConcurrent => "image-max-concurrent",
            Self::Daily => "image-daily-limit",
        }
    }
}

/// The limits the learner set. 0 is no limit.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Limits {
    /// How many pictures may be asked for in any 60 seconds.
    per_minute: usize,
    /// How many pictures may be made at the same time.
    max_concurrent: usize,
    /// How many pictures may be made in a day, which begins at midnight UTC.
    daily: usize,
}

impl Limits {
    /// The remembered limits, and for those never set what they are then.
    async fn load(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Self> {
        let values = store::values(conn).await?;
        let limit = |limit: Limit, never_set: usize| {
            values.get(limit.key()).map_or(never_set, |&value| {
                // A negative limit cannot be set.
                usize::try_from(value).unwrap_or(0)
            })
        };
        Ok(Self {
            per_minute: limit(Limit::PerMinute, 6),
            max_concurrent: limit(Limit::MaxConcurrent, 0),
            daily: limit(Limit::Daily, 0),
        })
    }

    /// Where today's pictures stand under these limits.
    async fn today(&self, conn: &mut AsyncPgConnection) -> diesel::QueryResult<Today> {
        let midnight = Utc::now().date_naive().and_time(NaiveTime::MIN).and_utc();
        let image_calls = model_usage::image_calls_since(conn, midnight).await?;
        Ok(Today {
            // A count is never negative.
            image_calls: usize::try_from(image_calls).unwrap_or(0),
            limit: self.daily,
        })
    }
}

/// How many pictures were made today, as far as they are in the usage log, and
/// how many may be.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Today {
    image_calls: usize,
    /// 0 is no limit.
    limit: usize,
}

impl Today {
    /// Whether no further picture may be made today.
    pub fn is_reached(&self) -> bool {
        self.is_reached_with(0)
    }

    /// The same if `being_made` more pictures get into the usage log.
    fn is_reached_with(&self, being_made: usize) -> bool {
        is_reached(self.limit, self.image_calls + being_made)
    }

    /// What the learner is told about a picture beyond the limit.
    pub fn reason(&self) -> String {
        format!("Daily image generation limit of {} reached", self.limit)
    }
}

/// Where today's pictures stand under the daily limit as it is set now.
pub async fn today(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Today> {
    Limits::load(conn).await?.today(conn).await
}

async fn show(_: CreateDeck, DbConn(mut conn): DbConn) -> Result<Json<Limits>, AppError> {
    Ok(Json(Limits::load(&mut conn).await?))
}

/// What a limit can be set to: at least 0.
#[derive(Deserialize)]
#[serde(try_from = "i32")]
struct LimitValue(i32);

impl TryFrom<i32> for LimitValue {
    type Error = &'static str;

    fn try_from(value: i32) -> Result<Self, Self::Error> {
        if value >= 0 {
            Ok(Self(value))
        } else {
            Err("an image limit cannot be negative")
        }
    }
}

/// A new value for one limit. The others stay as they are.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct LimitChange {
    limit: Limit,
    value: LimitValue,
}

async fn change(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(change): extract::Json<LimitChange>,
) -> Result<StatusCode, AppError> {
    store::set_value(&mut conn, change.limit.key(), change.value.0).await?;
    Ok(StatusCode::NO_CONTENT)
}

async fn show_today(_: CreateDeck, DbConn(mut conn): DbConn) -> Result<Json<Today>, AppError> {
    Ok(Json(today(&mut conn).await?))
}

/// Whether `count` leaves no room under `limit`, of which 0 is none.
fn is_reached(limit: usize, count: usize) -> bool {
    limit > 0 && count >= limit
}
