//! The learner's Pomodoro: when their focus period ends, remembered across
//! tabs, devices and restarts. It belongs to the signed-in learner alone.

use axum::routing::get;
use axum::{Json, Router};
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::ReadDecks;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;

mod store;

pub fn routes() -> Router<AppState> {
    Router::new().route("/pomodoro", get(remembered).put(save))
}

/// A Pomodoro as the study pages show it; its time is up once `ends_at` is past.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Pomodoro {
    /// Milliseconds since 1970 (UTC), the unit of the browser's clock.
    ends_at: i64,
    version: i64,
}

impl From<store::Pomodoro> for Pomodoro {
    fn from(pomodoro: store::Pomodoro) -> Self {
        Self {
            ends_at: pomodoro.ends_at,
            version: pomodoro.version,
        }
    }
}

/// The learner's latest Pomodoro, or `null` when they never started one.
async fn remembered(
    learner: ReadDecks,
    DbConn(mut conn): DbConn,
) -> Result<Json<Option<Pomodoro>>, AppError> {
    let pomodoro = store::find(&mut conn, &learner.user_id).await?;
    Ok(Json(pomodoro.map(Pomodoro::from)))
}

/// What a study page sends to have a new Pomodoro remembered.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct NewPomodoro {
    ends_at: EndsAt,
    /// The version it replaces, or `null` when there was none. Serde reads a
    /// missing `Option` as `null`, but naming its own deserializer makes the
    /// field required: leaving it out must not pass for "there was none".
    #[serde(deserialize_with = "Option::deserialize")]
    based_on: Option<Version>,
}

/// Remembers a new Pomodoro, unless the one it is based on has been replaced.
async fn save(
    learner: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Json(new): extract::Json<NewPomodoro>,
) -> Result<Json<Pomodoro>, AppError> {
    let EndsAt(ends_at) = new.ends_at;
    let saved = match new.based_on {
        None => store::add_first(&mut conn, &learner.user_id, ends_at).await?,
        Some(Version(version)) => {
            store::replace(&mut conn, &learner.user_id, version, ends_at).await?
        }
    };
    saved
        .map(|pomodoro| Json(pomodoro.into()))
        .ok_or(AppError::Conflict("The Pomodoro has changed meanwhile"))
}

/// A possible end: any moment after the start of 1970 (UTC), also a past one.
#[derive(Deserialize)]
#[serde(try_from = "i64")]
struct EndsAt(i64);

impl TryFrom<i64> for EndsAt {
    type Error = &'static str;

    fn try_from(millis: i64) -> Result<Self, Self::Error> {
        if millis > 0 {
            Ok(Self(millis))
        } else {
            Err("a Pomodoro ends after the start of 1970")
        }
    }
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
