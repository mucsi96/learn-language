use axum::routing::get;
use axum::{Json, Router};
use serde::Serialize;

use crate::AppState;
use crate::auth::ApiAccess;

/// Behind the token check like every other `/api` route, but open to every
/// signed-in user whatever their roles: the legacy `permitAll` only served the
/// pre-sign-in MSAL settings, which are gone, and legacy serves users with
/// either role.
pub fn routes() -> Router<AppState> {
    Router::new().route("/environment", get(environment))
}

/// The client's runtime configuration. Each field arrives with the feature
/// that reads it, so today it serializes as `{}`.
#[derive(Serialize)]
struct Environment {}

async fn environment(_: ApiAccess) -> Json<Environment> {
    Json(Environment {})
}
