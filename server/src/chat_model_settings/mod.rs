//! Which chat models the learner allows for each AI task, and which of them is
//! the primary one, whose answer counts.

use std::collections::{BTreeSet, HashMap};

use axum::http::StatusCode;
use axum::routing::{get, put};
use axum::{Json, Router};
use diesel_async::AsyncPgConnection;
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;

mod models;
mod store;

pub use models::{ChatModel, Provider, TokenPrice};
use models::{MODELS, ModelName};

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/chat-model-settings", get(list).put(change))
        .route("/chat-model-settings/primary", put(choose_primary))
}

/// What the product uses a chat model for.
#[derive(Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ChatTask {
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
    pub fn as_str(self) -> &'static str {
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

/// The enabled primary model of `task`, if it has one that is still offered.
pub async fn primary_model(
    conn: &mut AsyncPgConnection,
    task: ChatTask,
) -> diesel::QueryResult<Option<&'static ChatModel>> {
    let primary = store::primary(conn, task.as_str()).await?;
    Ok(primary.and_then(|name| MODELS.iter().find(|model| model.name == name)))
}

/// The name of the enabled primary model of every task that has one still
/// offered, by the task as the database stores it.
pub async fn primary_models(
    conn: &mut AsyncPgConnection,
) -> diesel::QueryResult<HashMap<String, &'static str>> {
    let enabled = store::enabled(conn).await?;
    Ok(enabled
        .into_iter()
        .filter(|(_, is_primary)| *is_primary)
        .filter_map(|((name, task), _)| {
            let model = MODELS.iter().find(|model| model.name == name)?;
            Some((task, model.name))
        })
        .collect())
}

/// The models a task is given to.
pub struct TaskModels {
    /// Every enabled model still offered, in the order of the Data Models page.
    pub models: Vec<&'static ChatModel>,
    /// The one of them whose answer counts.
    pub primary: &'static ChatModel,
}

/// The models enabled for `task`. `None` without a primary one among them,
/// whatever others are enabled.
pub async fn task_models(
    conn: &mut AsyncPgConnection,
    task: ChatTask,
) -> diesel::QueryResult<Option<TaskModels>> {
    let mut enabled = store::enabled(conn).await?;
    let choices: Vec<_> = MODELS
        .iter()
        .filter_map(|model| {
            let is_primary = enabled.remove(&(model.name.to_owned(), task.as_str().to_owned()))?;
            Some((model, is_primary))
        })
        .collect();
    let primary = choices.iter().find(|(_, is_primary)| *is_primary);
    Ok(primary.map(|&(primary, _)| TaskModels {
        models: choices.iter().map(|&(model, _)| model).collect(),
        primary,
    }))
}

/// An offered chat model with the tasks it is enabled for and those it is the
/// primary model of.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ModelTasks {
    name: &'static str,
    provider: Provider,
    enabled_tasks: Vec<ChatTask>,
    primary_tasks: Vec<ChatTask>,
}

/// Every offered model, in the order the Data Models page shows them. What is
/// remembered for a model or task no longer offered is left out.
async fn list(_: CreateDeck, DbConn(mut conn): DbConn) -> Result<Json<Vec<ModelTasks>>, AppError> {
    let enabled = store::enabled(&mut conn).await?;
    // Whether the model is primary for the task; `None` when it is not enabled.
    let primary = |model: &str, task: ChatTask| {
        enabled
            .get(&(model.to_owned(), task.as_str().to_owned()))
            .copied()
    };
    let models = MODELS
        .iter()
        .map(|&ChatModel { name, provider, .. }| ModelTasks {
            name,
            provider,
            enabled_tasks: ChatTask::ALL
                .into_iter()
                .filter(|task| primary(name, *task).is_some())
                .collect(),
            primary_tasks: ChatTask::ALL
                .into_iter()
                .filter(|task| primary(name, *task) == Some(true))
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

/// What the Data Models page sends to make a model the primary one of a task.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct PrimaryChoice {
    task: ChatTask,
    model: ModelName,
}

async fn choose_primary(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(choice): extract::Json<PrimaryChoice>,
) -> Result<StatusCode, AppError> {
    store::set_primary(&mut conn, choice.model.as_str(), choice.task.as_str()).await?;
    Ok(StatusCode::NO_CONTENT)
}
