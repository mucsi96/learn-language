//! The learner's Pomodoro: when their focus period ends or, while it is
//! paused, how much of it is left, remembered across tabs, devices and
//! restarts. It belongs to the signed-in learner alone.

use axum::routing::get;
use axum::{Json, Router};
use diesel::{Queryable, Selectable};
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::ReadDecks;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;
use crate::schema::learn_language::pomodoro_timers;

mod store;

pub fn routes() -> Router<AppState> {
    Router::new().route("/pomodoro", get(remembered).put(save))
}

/// The learner's latest Pomodoro. The version names this state of it, for a
/// change to say what it is based on.
#[derive(Serialize, Queryable, Selectable)]
#[diesel(table_name = pomodoro_timers)]
#[diesel(check_for_backend(diesel::pg::Pg))]
struct Pomodoro {
    #[serde(flatten)]
    #[diesel(select_expression = (pomodoro_timers::ends_at, pomodoro_timers::remaining_ms))]
    timer: Timer,
    version: i64,
}

/// The longest a Pomodoro can still have to run: its full 25 minutes.
const MAX_REMAINING_MS: i64 = 25 * 60 * 1000;

/// What a Pomodoro goes by, sent and received as the one field of its variant.
#[derive(Clone, Copy, Serialize, Deserialize)]
#[serde(untagged, rename_all_fields = "camelCase", try_from = "SentTimer")]
enum Timer {
    /// Its time is up once `ends_at` is past, in milliseconds since 1970
    /// (UTC), the unit of the browser's clock.
    Running { ends_at: i64 },
    /// It stands still with this many milliseconds left.
    Paused { remaining_ms: i64 },
}

/// A timer as sent, which may have neither field or both.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct SentTimer {
    ends_at: Option<i64>,
    remaining_ms: Option<i64>,
}

impl TryFrom<SentTimer> for Timer {
    type Error = &'static str;

    fn try_from(sent: SentTimer) -> Result<Self, Self::Error> {
        match (sent.ends_at, sent.remaining_ms) {
            (Some(ends_at), None) if ends_at > 0 => Ok(Self::Running { ends_at }),
            (Some(_), None) => Err("a Pomodoro ends after the start of 1970"),
            (None, Some(remaining_ms)) if (1..=MAX_REMAINING_MS).contains(&remaining_ms) => {
                Ok(Self::Paused { remaining_ms })
            }
            (None, Some(_)) => Err("a paused Pomodoro has up to 25 minutes left"),
            (None, None) | (Some(_), Some(_)) => Err("a Pomodoro has either an end or a time left"),
        }
    }
}

/// The learner's latest Pomodoro, or `null` when they never started one.
async fn remembered(
    learner: ReadDecks,
    DbConn(mut conn): DbConn,
) -> Result<Json<Option<Pomodoro>>, AppError> {
    let pomodoro = store::find(&mut conn, &learner.user_id).await?;
    Ok(Json(pomodoro))
}

/// What a study page sends to have a change to the Pomodoro remembered.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct NewPomodoro {
    #[serde(flatten)]
    timer: Timer,
    /// The version it replaces, or `null` when there was none. Serde reads a
    /// missing `Option` as `null`, but naming its own deserializer makes the
    /// field required: leaving it out must not pass for "there was none".
    #[serde(deserialize_with = "Option::deserialize")]
    based_on: Option<Version>,
}

/// Remembers the changed Pomodoro, unless the one it is based on has been replaced.
async fn save(
    learner: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Json(new): extract::Json<NewPomodoro>,
) -> Result<Json<Pomodoro>, AppError> {
    let saved = match new.based_on {
        None => store::add_first(&mut conn, &learner.user_id, new.timer).await?,
        Some(Version(version)) => {
            store::replace(&mut conn, &learner.user_id, version, new.timer).await?
        }
    };
    saved.map(Json).ok_or(AppError::Conflict(
        "The Pomodoro has changed meanwhile".into(),
    ))
}

/// A version a remembered Pomodoro can have.
#[derive(Deserialize)]
#[serde(try_from = "i64")]
struct Version(i64);

impl TryFrom<i64> for Version {
    type Error = &'static str;

    fn try_from(version: i64) -> Result<Self, Self::Error> {
        if version >= store::FIRST_VERSION {
            Ok(Self(version))
        } else {
            Err("no Pomodoro ever had this version")
        }
    }
}
