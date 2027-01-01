//! Areas that are selected on a source's pages: where they are, and remembering
//! them once cards were created from them.

use axum::http::StatusCode;
use diesel::result::Error as DieselError;
use diesel_async::AsyncPgConnection;
use serde::Deserialize;
use tokio::task::spawn_blocking;

use super::pdf_page::{self, Area, PlacedArea};
use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::documents::{self, AreaOnPage};
use crate::error::AppError;
use crate::{extract, sources};

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct SelectedArea {
    /// The PDF it was selected on, one of the source's.
    file_name: String,
    /// The number of its page, from 1.
    page: i32,
    edges: Area,
}

/// Areas and the PDFs they are on. Whether the PDFs have them is not known yet.
pub struct Selection {
    /// The documents of the PDFs, in the order of `pdfs`.
    document_ids: Vec<i32>,
    /// The content of each PDF.
    pub pdfs: Vec<Vec<u8>>,
    /// In the order they were selected.
    pub areas: Vec<PlacedArea>,
}

/// Gets the PDFs of the source `source_id` that `areas` were selected on. A source
/// or PDF that does not exist is not found, and no area at all is invalid.
pub async fn locate(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    areas: Vec<SelectedArea>,
) -> Result<Selection, AppError> {
    if areas.is_empty() {
        return Err(AppError::Invalid("No area is selected".into()));
    }
    let (file_names, areas) = by_pdf(areas);
    let mut document_ids = Vec::with_capacity(file_names.len());
    for file_name in &file_names {
        let document = sources::document_to_show(conn, source_id, Some(file_name)).await?;
        document_ids.push(document.ok_or(AppError::NotFound)?.id);
    }
    let mut pdfs = Vec::with_capacity(file_names.len());
    for file_name in &file_names {
        let pdf = documents::content(conn, file_name).await?;
        pdfs.push(pdf.ok_or(AppError::NotFound)?);
    }
    Ok(Selection {
        document_ids,
        pdfs,
        areas,
    })
}

/// The file names of the PDFs that the areas are on, each once, and the areas in
/// their order, which name their PDF by its position there.
fn by_pdf(areas: Vec<SelectedArea>) -> (Vec<String>, Vec<PlacedArea>) {
    let mut file_names: Vec<String> = Vec::new();
    let areas = areas
        .into_iter()
        .map(|area| {
            let known = file_names.iter().position(|name| *name == area.file_name);
            let pdf = known.unwrap_or_else(|| {
                file_names.push(area.file_name);
                file_names.len() - 1
            });
            PlacedArea {
                pdf,
                page: area.page,
                edges: area.edges,
            }
        })
        .collect();
    (file_names, areas)
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct AreasRequest {
    source_id: String,
    areas: Vec<SelectedArea>,
}

/// Remembers areas of the source's pages that cards were created from: all of them
/// or, when one makes no sense, none. One that is remembered already stays as it is.
pub async fn remember(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(AreasRequest { source_id, areas }): extract::Json<AreasRequest>,
) -> Result<StatusCode, AppError> {
    let Selection {
        document_ids,
        pdfs,
        areas,
    } = locate(&mut conn, &source_id, areas).await?;
    let areas = spawn_blocking(move || pdf_page::check(pdfs, &areas).map(|()| areas)).await??;
    let areas: Vec<_> = areas
        .into_iter()
        .map(|PlacedArea { pdf, page, edges }| AreaOnPage {
            document_id: document_ids[pdf],
            page_number: page,
            area: edges.into(),
        })
        .collect();
    documents::remember_areas(&mut conn, &source_id, &areas)
        .await
        .map_err(|error| match error {
            // The source was deleted meanwhile.
            DieselError::NotFound => AppError::NotFound,
            error => error.into(),
        })?;
    Ok(StatusCode::NO_CONTENT)
}
