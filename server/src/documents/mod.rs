//! The PDF files of the sources, and which source has which.

use axum::Router;
use axum::extract::DefaultBodyLimit;
use axum::http::StatusCode;
use axum::routing::put;
use serde::Deserialize;

use crate::AppState;
use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;

mod store;

pub use store::{Document, attach, content, file_exists, of_source};

/// The largest PDF that is taken, in bytes.
const MAX_PDF_LEN: usize = 10 * 1024 * 1024;

/// The longest file name that can be stored, in characters.
const MAX_FILE_NAME_LEN: usize = 255;

pub fn routes() -> Router<AppState> {
    Router::new().route(
        "/documents",
        put(upload).layer(DefaultBodyLimit::max(MAX_PDF_LEN)),
    )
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
    if !is_pdf_name(&file_name) {
        return Err(AppError::Invalid("Only PDF files are allowed".into()));
    }
    store::save_file(&mut conn, &file_name, &pdf).await?;
    Ok(StatusCode::NO_CONTENT)
}

fn is_pdf_name(file_name: &str) -> bool {
    file_name.to_ascii_lowercase().ends_with(".pdf")
        && file_name.chars().count() <= MAX_FILE_NAME_LEN
}
