use axum::routing::get;
use axum::{Json, Router};
use serde::Serialize;

use crate::AppState;

/// Public, like the legacy `permitAll`: no `Auth` extractor.
pub fn routes() -> Router<AppState> {
    Router::new().route("/environment", get(environment))
}

/// The client's runtime configuration. Each field arrives with the feature
/// that reads it, so today it serializes as `{}`.
#[derive(Serialize)]
struct Environment {}

async fn environment() -> Json<Environment> {
    Json(Environment {})
}
