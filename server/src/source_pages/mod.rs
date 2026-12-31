//! Reading the pages of a PDF source: the text of one page, each piece where it
//! is printed.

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

use pdf_page::{PdfPage, Unreadable};
use pieces::Piece;

pub fn routes() -> Router<AppState> {
    // POST, because reading a page also remembers it. The Fetch Metadata layer
    // lets a link on another site open a GET route, but never a POST route.
    Router::new().route("/source-page", post(read))
}

#[derive(Deserialize)]
struct PageQuery {
    /// The source's identifier. It may be empty, so it is not in the path.
    id: String,
    /// Any number; one outside the PDF means its first or last page.
    page: i64,
}

/// A page of a PDF. Lengths are in points, from the page's top left corner.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SourcePage {
    /// The number of the page shown, from 1 to `page_count`.
    page: i32,
    page_count: i32,
    width: f64,
    height: f64,
    pieces: Vec<Piece>,
}

/// The page of the source's PDF, which becomes the source's last visited page.
async fn read(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(PageQuery { id, page }): extract::Query<PageQuery>,
) -> Result<Json<SourcePage>, AppError> {
    let pdf = documents::first_of_source(&mut conn, &id)
        .await?
        .ok_or(AppError::NotFound)?;
    let source_page = spawn_blocking(move || extract_page(pdf, page))
        .await?
        .map_err(|Unreadable| AppError::Conflict("The file is not a readable PDF".into()))?;
    sources::remember_page(&mut conn, &id, source_page.page).await?;
    Ok(Json(source_page))
}

fn extract_page(pdf: Vec<u8>, requested: i64) -> Result<SourcePage, Unreadable> {
    let PdfPage {
        number,
        count,
        width,
        height,
        glyphs,
    } = pdf_page::read(pdf, requested)?;
    Ok(SourcePage {
        page: number,
        page_count: count,
        width,
        height,
        pieces: pieces::join(glyphs, width, height),
    })
}
