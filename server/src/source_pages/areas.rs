//! Areas that are selected on a source's pages: where they are, their pictures, and
//! remembering them once cards were created from them.

use axum::http::StatusCode;
use diesel::result::Error as DieselError;
use diesel_async::AsyncPgConnection;
use serde::Deserialize;
use tokio::task::spawn_blocking;

use super::area::{Area, PlacedArea};
use super::{page_image, pdf_page};
use crate::ai::Picture;
use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::documents::{self, AreaOnPage};
use crate::error::AppError;
use crate::{extract, sources};

/// An area as the learner selected it on a page of a source.
#[derive(Deserialize)]
#[serde(try_from = "SelectedAreaInput")]
pub struct SelectedArea {
    file: PageFile,
    placed: PlacedArea,
}

/// The file of a source that holds a page.
#[derive(PartialEq)]
enum PageFile {
    Pdf {
        file_name: String,
    },
    /// A page image, by its identifier and the page it was on: another image can have
    /// taken that page since.
    Image {
        id: i32,
        page: i32,
    },
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct SelectedAreaInput {
    /// The PDF it was selected on, one of the source's. Missing for a page image.
    file_name: Option<String>,
    /// The page image it was selected on. Missing for a page of a PDF.
    image_id: Option<i32>,
    /// The number of its page, from 1.
    page: i32,
    edges: Area,
}

impl TryFrom<SelectedAreaInput> for SelectedArea {
    type Error = &'static str;

    fn try_from(input: SelectedAreaInput) -> Result<Self, Self::Error> {
        let page = input.page;
        let file = match (input.file_name, input.image_id) {
            (Some(file_name), None) => PageFile::Pdf { file_name },
            (None, Some(id)) => PageFile::Image { id, page },
            _ => return Err("an area is either on a PDF or on a page image"),
        };
        let placed = PlacedArea {
            page,
            area: input.edges,
        };
        Ok(Self { file, placed })
    }
}

/// Areas that were selected, with the files they are on. Whether the files have them
/// is not known yet.
pub struct Selection {
    files: Vec<SelectedFile>,
}

struct SelectedFile {
    document_id: i32,
    content: Content,
    areas: Vec<PlacedArea>,
    /// The position of each of its `areas` among all that were selected.
    positions: Vec<usize>,
}

enum Content {
    Pdf(Vec<u8>),
    Image(Vec<u8>),
}

impl Selection {
    /// A picture of each area, in the order they were selected, or none at all when
    /// one cannot be made.
    pub async fn pictures(self) -> Result<Vec<Picture>, AppError> {
        self.read_files(|_, content, areas| {
            Ok(match content {
                Content::Pdf(pdf) => pdf_page::pictures(pdf, areas)?,
                Content::Image(image) => {
                    let areas: Vec<_> = areas.iter().map(|placed| placed.area).collect();
                    page_image::pictures(&image, &areas)?
                }
            })
        })
        .await
    }

    /// The areas as they are remembered, in the order they were selected, when each of
    /// them is on its page.
    async fn check(self) -> Result<Vec<AreaOnPage>, AppError> {
        self.read_files(|document_id, content, areas| {
            match content {
                Content::Pdf(pdf) => pdf_page::check(pdf, areas)?,
                Content::Image(_) => {
                    return Err(AppError::Invalid(
                        "Only areas of PDFs can be remembered".into(),
                    ));
                }
            }
            Ok(areas
                .iter()
                .map(|placed| AreaOnPage {
                    document_id,
                    page_number: placed.page,
                    area: placed.area.into(),
                })
                .collect())
        })
        .await
    }

    /// What `read` makes of each area, in the order they were selected. It gets one
    /// file after the other, as its document, its content and its areas, on a thread
    /// that it may block.
    async fn read_files<T: Send + 'static>(
        self,
        read: impl Fn(i32, Content, &[PlacedArea]) -> Result<Vec<T>, AppError> + Send + 'static,
    ) -> Result<Vec<T>, AppError> {
        spawn_blocking(move || {
            let mut results = Vec::new();
            for file in self.files {
                let of_file = read(file.document_id, file.content, &file.areas)?;
                results.extend(file.positions.into_iter().zip(of_file));
            }
            results.sort_by_key(|(position, _)| *position);
            Ok(results.into_iter().map(|(_, result)| result).collect())
        })
        .await?
    }
}

/// Gets the files of the source `source_id` that `areas` were selected on. A source,
/// PDF or page image that does not exist is not found, and no area at all is invalid.
pub async fn locate(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    areas: Vec<SelectedArea>,
) -> Result<Selection, AppError> {
    if areas.is_empty() {
        return Err(AppError::Invalid("No area is selected".into()));
    }
    let mut files = Vec::new();
    for (file, areas) in by_file(areas) {
        let (document_id, content) = find(conn, source_id, file)
            .await?
            .ok_or(AppError::NotFound)?;
        let (positions, areas) = areas.into_iter().unzip();
        files.push(SelectedFile {
            document_id,
            content,
            areas,
            positions,
        });
    }
    Ok(Selection { files })
}

/// Each file that the areas are on, once, with its areas and their positions.
fn by_file(areas: Vec<SelectedArea>) -> Vec<(PageFile, Vec<(usize, PlacedArea)>)> {
    let mut files: Vec<(PageFile, Vec<_>)> = Vec::new();
    for (position, SelectedArea { file, placed }) in areas.into_iter().enumerate() {
        match files.iter_mut().find(|(known, _)| *known == file) {
            Some((_, areas)) => areas.push((position, placed)),
            None => files.push((file, vec![(position, placed)])),
        }
    }
    files
}

/// The identifier and the content of `file`, if the source `source_id` has it.
async fn find(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    file: PageFile,
) -> diesel::QueryResult<Option<(i32, Content)>> {
    match file {
        PageFile::Pdf { file_name } => {
            let document = sources::document_to_show(conn, source_id, Some(&file_name)).await?;
            let Some(document) = document else {
                return Ok(None);
            };
            let pdf = documents::content(conn, &file_name).await?;
            Ok(pdf.map(|pdf| (document.id, Content::Pdf(pdf))))
        }
        PageFile::Image { id, page } => {
            let image = documents::image_content(conn, source_id, page, id).await?;
            Ok(image.map(|image| (id, Content::Image(image))))
        }
    }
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
    let selection = locate(&mut conn, &source_id, areas).await?;
    let areas = selection.check().await?;
    documents::remember_areas(&mut conn, &source_id, &areas)
        .await
        .map_err(|error| match error {
            // The source was deleted meanwhile.
            DieselError::NotFound => AppError::NotFound,
            error => error.into(),
        })?;
    Ok(StatusCode::NO_CONTENT)
}
