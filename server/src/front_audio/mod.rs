//! Whether the cards' front-side texts, the Hungarian ones, are read aloud.

use axum::http::StatusCode;
use axum::routing::get;
use axum::{Json, Router};
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::{CreateDeck, ReadDecks};
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;

mod store;

pub use store::is_enabled;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/front-audio", get(show).put(change))
        .route("/study/front-audio", get(show_while_studying))
}

/// The learner's choice, as the Voices page shows and changes it and the study
/// page follows it.
#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct FrontAudio {
    is_enabled: bool,
}

async fn show(_: CreateDeck, DbConn(mut conn): DbConn) -> Result<Json<FrontAudio>, AppError> {
    let is_enabled = store::is_enabled(&mut conn).await?;
    Ok(Json(FrontAudio { is_enabled }))
}

/// The same choice for a learner who may study but not change it.
async fn show_while_studying(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
) -> Result<Json<FrontAudio>, AppError> {
    let is_enabled = store::is_enabled(&mut conn).await?;
    Ok(Json(FrontAudio { is_enabled }))
}

async fn change(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(choice): extract::Json<FrontAudio>,
) -> Result<StatusCode, AppError> {
    store::set_enabled(&mut conn, choice.is_enabled).await?;
    Ok(StatusCode::NO_CONTENT)
}
