//! Pictures of vocabulary card examples.

use axum::Router;
use axum::http::header;
use axum::response::IntoResponse;
use axum::routing::get;
use uuid::Uuid;

use crate::AppState;
use crate::auth::ReadDecks;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;

mod store;

pub fn routes() -> Router<AppState> {
    Router::new().route("/images/{id}", get(picture))
}

/// The picture's bytes, with the content type they were stored with.
async fn picture(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Path(id): extract::Path<Uuid>,
) -> Result<impl IntoResponse, AppError> {
    let picture = store::find(&mut conn, id)
        .await?
        .ok_or(AppError::NotFound)?;
    Ok(([(header::CONTENT_TYPE, picture.content_type)], picture.data))
}
