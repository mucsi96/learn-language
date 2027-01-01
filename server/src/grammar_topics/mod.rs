//! The learner's list of grammar topics, which grammar cards are created for.

use axum::http::StatusCode;
use axum::routing::{get, put};
use axum::{Json, Router};
use diesel::result::{DatabaseErrorKind, Error as DieselError};
use diesel::{Queryable, Selectable};
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::{CreateDeck, ReadDecks};
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;
use crate::schema::learn_language::grammar_topics;

mod store;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/grammar-topics", get(list).post(create))
        .route("/grammar-topics/{id}", put(rename).delete(remove))
}

/// A grammar topic, as the Grammar Topics page shows it.
#[derive(Queryable, Selectable, Serialize)]
#[diesel(table_name = grammar_topics)]
#[diesel(check_for_backend(diesel::pg::Pg))]
struct GrammarTopic {
    id: i32,
    name: String,
}

/// Every grammar topic, by name.
async fn list(_: ReadDecks, DbConn(mut conn): DbConn) -> Result<Json<Vec<GrammarTopic>>, AppError> {
    Ok(Json(store::list(&mut conn).await?))
}

/// What the Grammar Topics page sends about a topic.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct TopicInput {
    name: String,
}

/// Adds a topic, unless another one already has its name.
async fn create(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(input): extract::Json<TopicInput>,
) -> Result<(StatusCode, Json<GrammarTopic>), AppError> {
    let name = validated_name(&input.name)?;
    let added = store::add(&mut conn, name)
        .await
        .map_err(|error| saving_error(error, name))?;
    Ok((StatusCode::CREATED, Json(added)))
}

/// Gives a topic another name, unless another one already has it. Cards keep the
/// topic name they were given.
async fn rename(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Path(id): extract::Path<i32>,
    extract::Json(input): extract::Json<TopicInput>,
) -> Result<Json<GrammarTopic>, AppError> {
    let name = validated_name(&input.name)?;
    let renamed = store::rename(&mut conn, id, name)
        .await
        .map_err(|error| saving_error(error, name))?
        .ok_or(AppError::Missing("Grammar topic not found"))?;
    Ok(Json(renamed))
}

/// Deletes a topic for good. Cards keep the topic name they were given. A topic
/// that is already gone is what the learner asked for, not an error.
async fn remove(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Path(id): extract::Path<i32>,
) -> Result<StatusCode, AppError> {
    store::delete(&mut conn, id).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Longest topic name, in characters, as the database stores it.
const MAX_NAME_LEN: usize = 255;

/// A received name without surrounding whitespace. Checked here rather than
/// while parsing the body, so the learner is told what is wrong with the name.
fn validated_name(name: &str) -> Result<&str, AppError> {
    let name = name.trim();
    if name.is_empty() || name.chars().count() > MAX_NAME_LEN {
        return Err(AppError::Invalid(
            "A grammar topic needs a name of 1 to 255 characters".into(),
        ));
    }
    Ok(name)
}

/// Why a topic could not be saved as `name`. The database decides whether the
/// name is taken, so two requests at the same moment cannot both get it.
fn saving_error(error: DieselError, name: &str) -> AppError {
    match error {
        DieselError::DatabaseError(DatabaseErrorKind::UniqueViolation, _) => {
            AppError::Conflict(format!("Grammar topic already exists: {name}").into())
        }
        error => error.into(),
    }
}
