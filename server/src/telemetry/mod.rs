//! Usage telemetry from the app. The app reports to its own site, and each
//! event becomes one log line, which the platform collects with the server's
//! other logs.

use axum::Router;
use axum::http::StatusCode;
use axum::routing::post;
use serde::Deserialize;

use crate::AppState;
use crate::auth::ReadDecks;
use crate::extract::Json;

pub fn routes() -> Router<AppState> {
    Router::new().route("/telemetry", post(record))
}

async fn record(_: ReadDecks, Json(usage): Json<UsageEvent>) -> StatusCode {
    tracing::info!(
        target: "client_usage",
        service = usage.service,
        event = usage.event,
        path = usage.path,
    );
    StatusCode::NO_CONTENT
}

/// What the app reports, such as a page view and the page's path.
#[derive(Deserialize)]
#[serde(try_from = "UsageEventInput")]
struct UsageEvent {
    service: String,
    event: String,
    path: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct UsageEventInput {
    service: String,
    event: String,
    path: String,
}

impl TryFrom<UsageEventInput> for UsageEvent {
    type Error = &'static str;

    fn try_from(input: UsageEventInput) -> Result<Self, Self::Error> {
        Ok(Self {
            service: loggable(input.service, 64)?,
            event: loggable(input.event, 64)?,
            path: loggable(input.path, 2048)?,
        })
    }
}

/// A non-empty value of at most `max_len` bytes, without control characters,
/// so one event can neither flood the log nor forge further log lines.
fn loggable(value: String, max_len: usize) -> Result<String, &'static str> {
    if value.is_empty() || value.len() > max_len || value.chars().any(char::is_control) {
        Err("a usage event field is empty, too long or has control characters")
    } else {
        Ok(value)
    }
}
