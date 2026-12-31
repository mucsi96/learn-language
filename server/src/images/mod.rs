//! Pictures of examples: serves the stored ones and makes new ones.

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

mod generation;
mod illustration;
mod scenes;
mod store;

pub use generation::RunningJobs;
pub use illustration::{ImageCalls, NewPicture, illustrate, pictures_to_make};
pub use store::{add, delete_all_but};

pub fn routes() -> Router<AppState> {
    Router::new().route("/images/{id}", get(picture)).route(
        "/image-generation-jobs",
        get(generation::progress).post(generation::start),
    )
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
