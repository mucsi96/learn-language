//! Photos of grammar lessons, which wait for the learner who captured them to have
//! grammar cards made from them.

use std::time::Duration;

use axum::extract::DefaultBodyLimit;
use axum::http::{StatusCode, header};
use axum::response::IntoResponse;
use axum::routing::get;
use axum::{Json, Router};
use chrono::Utc;
use diesel::result::{DatabaseErrorKind, Error as DieselError};
use diesel_async::AsyncPgConnection;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::AppState;
use crate::ai::Picture;
use crate::auth::{CreateDeck, ReadDecks};
use crate::db::{DbConn, DbPool};
use crate::documents;
use crate::error::AppError;
use crate::extract;
use crate::sources::{self, CardType};

mod store;

/// How long after expired photos were deleted it is done again.
const CLEANUP_PAUSE: Duration = Duration::from_secs(30 * 60);

pub fn routes() -> Router<AppState> {
    Router::new()
        .route(
            "/pending-photo",
            get(find)
                .put(capture)
                .delete(discard)
                .layer(DefaultBodyLimit::max(documents::MAX_FILE_LEN)),
        )
        .route("/pending-photo/{id}", get(picture))
}

/// Deletes the photos that have waited too long, at once and then regularly until the
/// server stops. They count no longer anyway, so a failure waits for the next time.
pub async fn delete_expired_photos(pool: DbPool) {
    loop {
        match delete_expired(&pool).await {
            Ok(0) => {}
            Ok(deleted) => tracing::info!(deleted, "deleted expired photos"),
            Err(error) => tracing::error!(%error, "cannot delete expired photos"),
        }
        tokio::time::sleep(CLEANUP_PAUSE).await;
    }
}

async fn delete_expired(pool: &DbPool) -> Result<usize, AppError> {
    let mut conn = pool.get().await?;
    Ok(store::delete_expired(&mut conn, Utc::now().naive_utc()).await?)
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct PhotoQuery {
    /// The identifier of the source the photo waits at.
    source_id: String,
}

#[derive(Serialize)]
struct WaitingPhoto {
    id: Uuid,
}

/// The learner's photo that waits at the source. A new one has another identifier.
async fn find(
    learner: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Query(PhotoQuery { source_id }): extract::Query<PhotoQuery>,
) -> Result<Json<WaitingPhoto>, AppError> {
    require_grammar_collection(&mut conn, &source_id).await?;
    let now = Utc::now().naive_utc();
    let id = store::waiting_at(&mut conn, &learner.user_id, &source_id, now)
        .await?
        .ok_or(AppError::NotFound)?;
    Ok(Json(WaitingPhoto { id }))
}

/// The learner's waiting photo `id` as it was captured.
async fn picture(
    learner: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Path(id): extract::Path<Uuid>,
) -> Result<impl IntoResponse, AppError> {
    let now = Utc::now().naive_utc();
    let photo = store::picture(&mut conn, &learner.user_id, id, now)
        .await?
        .ok_or(AppError::NotFound)?;
    Ok(([(header::CONTENT_TYPE, photo.content_type)], photo.data))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CaptureQuery {
    /// The identifier of the source the photo is for.
    source_id: String,
    file_name: String,
}

/// Keeps the photo that is the request's body, in place of the learner's earlier one at
/// the source. Whether it can be read shows when cards are made from it.
async fn capture(
    learner: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(CaptureQuery {
        source_id,
        file_name,
    }): extract::Query<CaptureQuery>,
    body: Result<extract::Bytes, AppError>,
) -> Result<StatusCode, AppError> {
    let extract::Bytes(data) = body.map_err(|error| match error {
        AppError::PayloadTooLarge(_) => AppError::PayloadTooLarge("Photo must be under 10 MB"),
        error => error,
    })?;
    let content_type =
        documents::image_content_type(&file_name).ok_or_else(documents::not_an_image)?;
    require_grammar_collection(&mut conn, &source_id).await?;
    let photo = Picture {
        content_type: content_type.to_owned(),
        data: data.into(),
    };
    let now = Utc::now().naive_utc();
    store::keep(&mut conn, &learner.user_id, &source_id, &photo, now)
        .await
        .map_err(|error| match error {
            // The source has just been deleted.
            DieselError::DatabaseError(DatabaseErrorKind::ForeignKeyViolation, _) => {
                AppError::NotFound
            }
            error => error.into(),
        })?;
    Ok(StatusCode::NO_CONTENT)
}

/// Deletes the learner's photo at the source for good, if there is one.
async fn discard(
    learner: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(PhotoQuery { source_id }): extract::Query<PhotoQuery>,
) -> Result<StatusCode, AppError> {
    require_grammar_collection(&mut conn, &source_id).await?;
    store::discard(&mut conn, &learner.user_id, &source_id).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Refuses a source that does not exist, is no image collection or holds no grammar cards.
async fn require_grammar_collection(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> Result<(), AppError> {
    let has_images = sources::is_image_collection(conn, source_id).await?;
    let holds_grammar = sources::holds_card_type(conn, source_id, CardType::Grammar).await?;
    match has_images.zip(holds_grammar) {
        None => Err(AppError::NotFound),
        Some((true, true)) => Ok(()),
        Some(_) => Err(AppError::Invalid(
            "Only an image collection with grammar cards can have a photo".into(),
        )),
    }
}
