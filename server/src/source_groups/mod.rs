//! The learner's named groups of related sources.

use axum::http::StatusCode;
use axum::routing::{delete, get};
use axum::{Json, Router};
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::{CreateDeck, ReadDecks};
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;
use crate::identifier::readable_id;

mod store;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/source-groups", get(list).post(create))
        .route("/source-groups/{id}", delete(remove))
}

/// A source group as the Source Groups page shows it.
#[derive(Serialize)]
struct SourceGroup {
    id: String,
    name: String,
}

impl From<store::Group> for SourceGroup {
    fn from(group: store::Group) -> Self {
        Self {
            id: group.id,
            name: group.name,
        }
    }
}

/// Every source group, in no particular order.
async fn list(_: ReadDecks, DbConn(mut conn): DbConn) -> Result<Json<Vec<SourceGroup>>, AppError> {
    let groups = store::list(&mut conn).await?;
    Ok(Json(groups.into_iter().map(SourceGroup::from).collect()))
}

/// What the Source Groups page sends to add a group.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct NewGroupInput {
    name: String,
}

/// Adds a group, unless another one already has its identifier.
async fn create(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(input): extract::Json<NewGroupInput>,
) -> Result<(StatusCode, Json<SourceGroup>), AppError> {
    let NewGroup { id, name } = validated_group(&input.name)?;
    let added = store::add(&mut conn, &id, &name)
        .await?
        .ok_or_else(|| AppError::Conflict(format!("Source group already exists: {id}").into()))?;
    Ok((StatusCode::CREATED, Json(added.into())))
}

/// Deletes a group for good; the database leaves its sources without a group.
/// A group that is already gone is what the learner asked for, not an error.
async fn remove(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Path(id): extract::Path<String>,
) -> Result<StatusCode, AppError> {
    store::delete(&mut conn, &id).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Longest group name, in characters, as the database stores it.
const MAX_NAME_LEN: usize = 255;

/// A group to add: its name without surrounding whitespace, and the never
/// empty identifier made from it.
struct NewGroup {
    id: String,
    name: String,
}

/// The group a received name stands for. Checked here rather than while
/// parsing the body, so the learner is told what is wrong with the name.
fn validated_group(name: &str) -> Result<NewGroup, AppError> {
    let name = name.trim();
    if name.is_empty() || name.chars().count() > MAX_NAME_LEN {
        return Err(AppError::Invalid(
            "A source group needs a name of 1 to 255 characters",
        ));
    }
    let id = readable_id(name);
    if id.is_empty() {
        return Err(AppError::Invalid(
            "A source group name needs at least one letter from a to z or digit",
        ));
    }
    Ok(NewGroup {
        id,
        name: name.to_owned(),
    })
}
