//! The people the learner studies with, by name.

use axum::http::StatusCode;
use axum::routing::{delete, get};
use axum::{Json, Router};
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::{CreateDeck, ReadDecks};
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;

mod store;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/learning-partners", get(list).post(create))
        .route("/learning-partners/{id}", delete(remove))
}

/// A learning partner as the Learning Partners page shows it.
#[derive(Serialize)]
struct LearningPartner {
    id: i32,
    name: String,
}

impl From<store::Partner> for LearningPartner {
    fn from(partner: store::Partner) -> Self {
        Self {
            id: partner.id,
            name: partner.name,
        }
    }
}

/// Every learning partner, in the order they were added.
async fn list(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
) -> Result<Json<Vec<LearningPartner>>, AppError> {
    let partners = store::list(&mut conn).await?;
    Ok(Json(
        partners.into_iter().map(LearningPartner::from).collect(),
    ))
}

/// What the Learning Partners page sends to add a partner.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct NewPartner {
    name: PartnerName,
}

async fn create(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(partner): extract::Json<NewPartner>,
) -> Result<(StatusCode, Json<LearningPartner>), AppError> {
    let added = store::add(&mut conn, partner.name.as_str()).await?;
    Ok((StatusCode::CREATED, Json(added.into())))
}

/// Deletes a partner for good; the database leaves their sources without a partner.
async fn remove(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Path(id): extract::Path<i32>,
) -> Result<StatusCode, AppError> {
    if store::delete(&mut conn, id).await? {
        Ok(StatusCode::NO_CONTENT)
    } else {
        Err(AppError::NotFound)
    }
}

/// Longest partner name, in characters, as the database stores it.
const MAX_NAME_LEN: usize = 255;

/// A partner's name without surrounding whitespace: never empty, and at most
/// `MAX_NAME_LEN` characters. Names need not be unique.
#[derive(Deserialize)]
#[serde(try_from = "String")]
struct PartnerName(String);

impl PartnerName {
    fn as_str(&self) -> &str {
        &self.0
    }
}

impl TryFrom<String> for PartnerName {
    type Error = &'static str;

    fn try_from(name: String) -> Result<Self, Self::Error> {
        let name = name.trim();
        if name.is_empty() || name.chars().count() > MAX_NAME_LEN {
            return Err("a learning partner needs a name of 1 to 255 characters");
        }
        Ok(Self(name.to_owned()))
    }
}
