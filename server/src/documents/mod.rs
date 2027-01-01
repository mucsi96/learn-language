//! The PDF files of the sources, which source has which, the page images of image
//! collections, and the areas that are remembered on either.

use axum::Router;
use axum::extract::DefaultBodyLimit;
use axum::http::StatusCode;
use axum::routing::{get, put};
use serde::Deserialize;

use crate::AppState;
use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;

mod areas;
mod images;
mod retention;
mod store;

pub use areas::{AreaOnPage, RememberedArea, areas_on, remember_areas};
pub use images::{
    AddedImage, PageImage, add_image, check_image_name, delete_image, image_content,
    image_content_type, image_on, not_an_image,
};
pub use retention::remove_unused_documents;
pub use store::{Document, attach, content, file_exists, of_source, save_file};

/// The largest PDF or picture that is taken, in bytes.
pub const MAX_FILE_LEN: usize = 10 * 1024 * 1024;

/// The longest file name that can be stored, in characters.
const MAX_FILE_NAME_LEN: usize = 255;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route(
            "/documents",
            put(upload).layer(DefaultBodyLimit::max(MAX_FILE_LEN)),
        )
        .route("/page-images/{id}", get(images::picture))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct UploadQuery {
    file_name: String,
}

/// Stores the PDF that is the request's body, in place of any other of its name.
/// Whether it can be read shows when one of its pages is opened.
async fn upload(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(UploadQuery { file_name }): extract::Query<UploadQuery>,
    extract::Bytes(pdf): extract::Bytes,
) -> Result<StatusCode, AppError> {
    check_pdf_name(&file_name)?;
    save_file(&mut conn, &file_name, &pdf).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Refuses a file that is not named like a PDF or whose name is too long to be
/// stored.
pub fn check_pdf_name(file_name: &str) -> Result<(), AppError> {
    if file_name.to_ascii_lowercase().ends_with(".pdf")
        && file_name.chars().count() <= MAX_FILE_NAME_LEN
    {
        Ok(())
    } else {
        Err(AppError::Invalid("Only PDF files are allowed".into()))
    }
}
