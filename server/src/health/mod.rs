//! What the server tells the platform that runs it: whether it is alive, and
//! whether it is ready, for which it checks the voices regularly.

use std::time::Duration;

use axum::extract::State;
use axum::http::StatusCode;
use axum::routing::get;
use axum::{Json, Router};
use diesel_async::RunQueryDsl;
use serde::Serialize;

use crate::AppState;
use crate::db::DbPool;
use crate::error::AppError;

mod voice_checks;

pub use voice_checks::VoiceChecks;
use voice_checks::VoicesStatus;

/// How long the database may take to answer, with getting a connection.
const DATA_TIMEOUT: Duration = Duration::from_secs(2);

/// Both routes are for the platform that runs the server, which does not sign in.
pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/healthz", get(healthz))
        .route("/readyz", get(readyz))
}

/// Whether the server is alive. It asks nothing else, because a restart would
/// not end trouble elsewhere. The server only listens after the migrations have
/// run, so answering here also means they are applied.
async fn healthz() {}

/// Whether the server is ready. The report is the regular answer also when it
/// is not, so it replaces the error body.
async fn readyz(
    State(voice_checks): State<VoiceChecks>,
    State(pool): State<DbPool>,
) -> (StatusCode, Json<Readiness>) {
    let readiness = Readiness {
        voices: voice_checks.status(),
        data: data_status(&pool).await,
    };
    (readiness.status_code(), Json(readiness))
}

/// What being ready needs, each with its own status, so the answer names the cause.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Readiness {
    voices: VoicesStatus,
    data: DataStatus,
}

impl Readiness {
    fn status_code(&self) -> StatusCode {
        match (self.voices, self.data) {
            (VoicesStatus::Working, DataStatus::Working) => StatusCode::OK,
            _ => StatusCode::SERVICE_UNAVAILABLE,
        }
    }
}

#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "camelCase")]
enum DataStatus {
    Working,
    Unreachable,
}

/// A database that hangs accepts the query without ever answering it, hence the
/// time limit.
async fn data_status(pool: &DbPool) -> DataStatus {
    match tokio::time::timeout(DATA_TIMEOUT, ask_database(pool)).await {
        Ok(Ok(())) => DataStatus::Working,
        Ok(Err(error)) => {
            tracing::warn!(%error, "the database cannot be reached");
            DataStatus::Unreachable
        }
        Err(_) => {
            tracing::warn!("the database does not answer in time");
            DataStatus::Unreachable
        }
    }
}

async fn ask_database(pool: &DbPool) -> Result<(), AppError> {
    let mut conn = pool.get().await?;
    diesel::sql_query("SELECT 1").execute(&mut conn).await?;
    Ok(())
}
