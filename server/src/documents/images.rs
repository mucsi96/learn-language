//! The pictures that are the pages of image collections.

use axum::http::header;
use axum::response::IntoResponse;
use diesel::{
    ExpressionMethods, NullableExpressionMethods, OptionalExtension, QueryDsl, Queryable,
    Selectable, SelectableHelper,
};
use diesel_async::{AsyncPgConnection, RunQueryDsl};
use serde::Serialize;

use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;
use crate::schema::learn_language::documents;

/// The image that a page of an image collection is made of.
#[derive(Queryable, Selectable, Serialize)]
#[diesel(table_name = documents)]
#[diesel(check_for_backend(diesel::pg::Pg))]
#[serde(rename_all = "camelCase")]
pub struct PageImage {
    id: i32,
    file_name: String,
}

/// The image on the page `page` of the source `source_id`, if it has one.
pub async fn image_on(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    page: i32,
) -> diesel::QueryResult<Option<PageImage>> {
    documents::table
        .filter(documents::source_id.eq(source_id))
        .filter(documents::page_number.eq(page))
        .select(PageImage::as_select())
        .first(conn)
        .await
        .optional()
}

/// The picture of the page image `id`. It is part of reading a page, so it takes the
/// same role.
pub async fn picture(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Path(id): extract::Path<i32>,
) -> Result<impl IntoResponse, AppError> {
    let (file_name, data): (String, Vec<u8>) = documents::table
        .find(id)
        .filter(documents::image_data.is_not_null())
        .select((
            documents::file_name,
            documents::image_data.assume_not_null(),
        ))
        .first(&mut conn)
        .await
        .optional()?
        .ok_or(AppError::NotFound)?;
    let content_type = image_content_type(&file_name).ok_or(AppError::NotFound)?;
    Ok(([(header::CONTENT_TYPE, content_type)], data))
}

/// The content type of an image file, by the ending of its name in upper or lower
/// case; none for any other file.
fn image_content_type(file_name: &str) -> Option<&'static str> {
    let (_, ending) = file_name.rsplit_once('.')?;
    match ending.to_ascii_lowercase().as_str() {
        "png" => Some("image/png"),
        "jpg" | "jpeg" => Some("image/jpeg"),
        "gif" => Some("image/gif"),
        "webp" => Some("image/webp"),
        _ => None,
    }
}
