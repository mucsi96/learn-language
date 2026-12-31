//! Reading the pages of a PDF source: the text of one page, each piece where it
//! is printed, and the words that chat models find in areas of it.

use axum::routing::post;
use axum::{Json, Router};
use serde::{Deserialize, Serialize};
use tokio::task::spawn_blocking;

use crate::AppState;
use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;
use crate::{documents, sources};

mod pdf_page;
mod pieces;
mod words;

use pdf_page::{PdfPage, Unreadable};
use pieces::Piece;

pub fn routes() -> Router<AppState> {
    // POST, because reading a page also remembers it. The Fetch Metadata layer
    // lets a link on another site open a GET route, but never a POST route.
    Router::new()
        .route("/source-page", post(read))
        .route("/source-page/words", post(words::find))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct PageQuery {
    /// The source's identifier. It may be empty, so it is not in the path.
    id: String,
    /// Any number; one outside the PDF means its first or last page.
    page: i64,
    /// The PDF of the source to read; the one it opens with when missing.
    file_name: Option<String>,
}

/// A page of a PDF. Lengths are in points, from the page's top left corner.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SourcePage {
    /// The PDF the page belongs to.
    file_name: String,
    /// The number of the page shown, from 1 to `page_count`.
    page: i32,
    page_count: i32,
    width: f64,
    height: f64,
    pieces: Vec<Piece>,
}

/// The page of one of the source's PDFs, which becomes the source's last visited
/// page.
async fn read(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(PageQuery {
        id,
        page,
        file_name,
    }): extract::Query<PageQuery>,
) -> Result<Json<SourcePage>, AppError> {
    let document = sources::document_to_show(&mut conn, &id, file_name.as_deref())
        .await?
        .ok_or(AppError::NotFound)?;
    let pdf = documents::content(&mut conn, &document.file_name)
        .await?
        .ok_or(AppError::NotFound)?;
    let source_page = spawn_blocking(move || extract_page(document.file_name, pdf, page)).await??;
    sources::remember_page(&mut conn, &id, document.id, source_page.page).await?;
    Ok(Json(source_page))
}

impl From<Unreadable> for AppError {
    fn from(_: Unreadable) -> Self {
        Self::Conflict("The file is not a readable PDF".into())
    }
}

fn extract_page(file_name: String, pdf: Vec<u8>, requested: i64) -> Result<SourcePage, Unreadable> {
    let PdfPage {
        number,
        count,
        width,
        height,
        glyphs,
    } = pdf_page::read(pdf, requested)?;
    Ok(SourcePage {
        file_name,
        page: number,
        page_count: count,
        width,
        height,
        pieces: pieces::join(glyphs, width, height),
    })
}
