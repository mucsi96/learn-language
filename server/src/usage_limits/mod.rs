//! How many pictures and texts read aloud AI providers may be asked for, counting
//! all pages, cards and models together.

use axum::http::StatusCode;
use axum::routing::{MethodRouter, get};
use axum::{Json, Router};
use chrono::{NaiveTime, Utc};
use diesel_async::AsyncPgConnection;
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;
use crate::model_usage::{self, CallType};

mod store;
mod turns;

pub use turns::{MINUTE, Next, Turn, Turns, Work};

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/image-limits", settings(Kind::Images))
        .route("/image-limits/today", get(show_images_today))
        .route("/audio-limits", settings(Kind::Audio))
}

/// Shows and changes the limits on `kind`.
fn settings(kind: Kind) -> MethodRouter<AppState> {
    get(move |role: CreateDeck, conn: DbConn| show(kind, role, conn)).put(
        move |role: CreateDeck, conn: DbConn, input: extract::Json<LimitChange>| {
            change(kind, role, conn, input)
        },
    )
}

/// What is limited. Each kind has limits of its own.
#[derive(Clone, Copy)]
pub enum Kind {
    Images,
    Audio,
}

impl Kind {
    /// The name `limit` is remembered under.
    fn key(self, limit: Limit) -> &'static str {
        match (self, limit) {
            (Self::Images, Limit::PerMinute) => "image-per-minute",
            (Self::Images, Limit::MaxConcurrent) => "image-max-concurrent",
            (Self::Images, Limit::Daily) => "image-daily-limit",
            (Self::Audio, Limit::PerMinute) => "audio-per-minute",
            (Self::Audio, Limit::MaxConcurrent) => "audio-max-concurrent",
            (Self::Audio, Limit::Daily) => "audio-daily-limit",
        }
    }

    /// The limits as long as the learner has not set them.
    fn never_set(self) -> Limits {
        match self {
            Self::Images => Limits {
                kind: self,
                per_minute: 6,
                max_concurrent: 0,
                daily: 0,
            },
            Self::Audio => Limits {
                kind: self,
                per_minute: 0,
                max_concurrent: 3,
                daily: 0,
            },
        }
    }

    /// The calls in the usage log that count towards the daily limit.
    fn call_type(self) -> CallType {
        match self {
            Self::Images => CallType::Image,
            Self::Audio => CallType::Audio,
        }
    }

    /// What the learner is told when the daily limit of `limit` is reached.
    fn reason(self, limit: usize) -> String {
        let name = match self {
            Self::Images => "image",
            Self::Audio => "audio",
        };
        format!("Daily {name} generation limit of {limit} reached")
    }
}

/// One of the limits the learner can set.
#[derive(Clone, Copy, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
enum Limit {
    PerMinute,
    MaxConcurrent,
    Daily,
}

/// The limits on one kind. 0 is no limit.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Limits {
    #[serde(skip)]
    kind: Kind,
    /// How many may be asked for in any 60 seconds.
    per_minute: usize,
    /// How many may be made at the same time.
    max_concurrent: usize,
    /// How many may be made in a day, which begins at midnight UTC.
    daily: usize,
}

impl Limits {
    /// The remembered limits on `kind`, and for those never set what they are then.
    async fn load(conn: &mut AsyncPgConnection, kind: Kind) -> diesel::QueryResult<Self> {
        let values = store::values(conn).await?;
        let limit = |limit: Limit, never_set: usize| {
            values.get(kind.key(limit)).map_or(never_set, |&value| {
                // A negative limit cannot be set.
                usize::try_from(value).unwrap_or(0)
            })
        };
        let never_set = kind.never_set();
        Ok(Self {
            kind,
            per_minute: limit(Limit::PerMinute, never_set.per_minute),
            max_concurrent: limit(Limit::MaxConcurrent, never_set.max_concurrent),
            daily: limit(Limit::Daily, never_set.daily),
        })
    }

    /// Where today's calls stand under these limits.
    async fn today(&self, conn: &mut AsyncPgConnection) -> diesel::QueryResult<Today> {
        let midnight = Utc::now().date_naive().and_time(NaiveTime::MIN).and_utc();
        let calls = model_usage::calls_since(conn, self.kind.call_type(), midnight).await?;
        Ok(Today {
            // A count is never negative.
            calls: usize::try_from(calls).unwrap_or(0),
            limit: self.daily,
            kind: self.kind,
        })
    }
}

/// How many calls of one kind were made today, as far as they are in the usage
/// log, and how many may be.
#[derive(Serialize)]
pub struct Today {
    calls: usize,
    /// 0 is no limit.
    limit: usize,
    #[serde(skip)]
    kind: Kind,
}

impl Today {
    /// Whether no further call may be made today.
    pub fn is_reached(&self) -> bool {
        self.is_reached_with(0)
    }

    /// The same if `being_made` more calls get into the usage log.
    fn is_reached_with(&self, being_made: usize) -> bool {
        is_reached(self.limit, self.calls + being_made)
    }

    /// What the learner is told about what is beyond the limit.
    pub fn reason(&self) -> String {
        self.kind.reason(self.limit)
    }
}

/// Where today's calls of `kind` stand under the daily limit as it is set now.
pub async fn today(conn: &mut AsyncPgConnection, kind: Kind) -> diesel::QueryResult<Today> {
    Limits::load(conn, kind).await?.today(conn).await
}

async fn show(
    kind: Kind,
    _: CreateDeck,
    DbConn(mut conn): DbConn,
) -> Result<Json<Limits>, AppError> {
    Ok(Json(Limits::load(&mut conn, kind).await?))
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
            Err("a limit cannot be negative")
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
    kind: Kind,
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(change): extract::Json<LimitChange>,
) -> Result<StatusCode, AppError> {
    store::set_value(&mut conn, kind.key(change.limit), change.value.0).await?;
    Ok(StatusCode::NO_CONTENT)
}

async fn show_images_today(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
) -> Result<Json<Today>, AppError> {
    Ok(Json(today(&mut conn, Kind::Images).await?))
}

/// Whether `count` leaves no room under `limit`, of which 0 is none.
fn is_reached(limit: usize, count: usize) -> bool {
    limit > 0 && count >= limit
}
