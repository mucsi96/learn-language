//! Which chat models the learner allows for each AI task.

use std::collections::BTreeSet;

use axum::http::StatusCode;
use axum::routing::get;
use axum::{Json, Router};
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;

mod models;
mod store;

use models::{MODELS, ModelName, Provider};

pub fn routes() -> Router<AppState> {
    Router::new().route("/chat-model-settings", get(list).put(change))
}

/// What the product uses a chat model for.
#[derive(Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
enum ChatTask {
    Translation,
    Extraction,
    Classification,
    DuplicateDetection,
    ImageDescription,
    Explanation,
    AnswerCheck,
    LessonDescription,
    CardGeneration,
}

impl ChatTask {
    const ALL: [Self; 9] = [
        Self::Translation,
        Self::Extraction,
        Self::Classification,
        Self::DuplicateDetection,
        Self::ImageDescription,
        Self::Explanation,
        Self::AnswerCheck,
        Self::LessonDescription,
        Self::CardGeneration,
    ];

    /// The task as the database stores it.
    fn as_str(self) -> &'static str {
        match self {
            Self::Translation => "TRANSLATION",
            Self::Extraction => "EXTRACTION",
            Self::Classification => "CLASSIFICATION",
            Self::DuplicateDetection => "DUPLICATE_DETECTION",
            Self::ImageDescription => "IMAGE_DESCRIPTION",
            Self::Explanation => "EXPLANATION",
            Self::AnswerCheck => "ANSWER_CHECK",
            Self::LessonDescription => "LESSON_DESCRIPTION",
            Self::CardGeneration => "CARD_GENERATION",
        }
    }
}

/// An offered chat model with the tasks it is enabled for.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ChatModel {
    name: &'static str,
    provider: Provider,
    enabled_tasks: Vec<ChatTask>,
}

/// Every offered model, in the order the Data Models page shows them. What is
/// remembered for a model or task no longer offered is left out.
async fn list(_: CreateDeck, DbConn(mut conn): DbConn) -> Result<Json<Vec<ChatModel>>, AppError> {
    let enabled = store::enabled(&mut conn).await?;
    let is_enabled = |model: &str, task: ChatTask| {
        enabled.contains(&(model.to_owned(), task.as_str().to_owned()))
    };
    let models = MODELS
        .into_iter()
        .map(|(name, provider)| ChatModel {
            name,
            provider,
            enabled_tasks: ChatTask::ALL
                .into_iter()
                .filter(|task| is_enabled(name, *task))
                .collect(),
        })
        .collect();
    Ok(Json(models))
}

/// What the Data Models page sends to enable or disable models for one task.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct ModelChoice {
    task: ChatTask,
    models: BTreeSet<ModelName>,
    enabled: bool,
}

async fn change(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(choice): extract::Json<ModelChoice>,
) -> Result<StatusCode, AppError> {
    store::set_enabled(
        &mut conn,
        choice.models.iter().map(ModelName::as_str),
        choice.task.as_str(),
        choice.enabled,
    )
    .await?;
    Ok(StatusCode::NO_CONTENT)
}
