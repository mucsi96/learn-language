//! The pictures that are the pages of image collections.

use axum::http::header;
use axum::response::IntoResponse;
use diesel::dsl::max;
use diesel::{
    ExpressionMethods, NullableExpressionMethods, OptionalExtension, QueryDsl, Queryable,
    Selectable, SelectableHelper,
};
use diesel_async::{AsyncConnection, AsyncPgConnection, RunQueryDsl};
use serde::Serialize;

use super::MAX_FILE_NAME_LEN;
use super::areas::forget_areas_of;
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
    pub id: i32,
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

/// The picture of the page image `id`, if that is the image on the page `page` of the
/// source `source_id`.
pub async fn image_content(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    page: i32,
    id: i32,
) -> diesel::QueryResult<Option<Vec<u8>>> {
    documents::table
        .find(id)
        .filter(documents::source_id.eq(source_id))
        .filter(documents::page_number.eq(page))
        .filter(documents::image_data.is_not_null())
        .select(documents::image_data.assume_not_null())
        .first(conn)
        .await
        .optional()
}

/// An image that has just been added, with the page it became.
#[derive(Serialize)]
pub struct AddedImage {
    page: i32,
    image: PageImage,
}

/// Adds the picture `data` to the source `source_id` as the page after the last one
/// that has an image. The caller holds a lock on the source.
pub async fn add_image(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    file_name: &str,
    data: &[u8],
) -> diesel::QueryResult<AddedImage> {
    let last_page: Option<i32> = documents::table
        .filter(documents::source_id.eq(source_id))
        .select(max(documents::page_number))
        .first(conn)
        .await?;
    let page = last_page.unwrap_or(0) + 1;
    let image = diesel::insert_into(documents::table)
        .values((
            documents::source_id.eq(source_id),
            documents::file_name.eq(file_name),
            documents::page_number.eq(page),
            documents::image_data.eq(data),
        ))
        .returning(PageImage::as_returning())
        .get_result(conn)
        .await?;
    Ok(AddedImage { page, image })
}

/// Deletes the image on the page `page` of the source `source_id`, and forgets the
/// areas on it. Answers whether the page had one.
pub async fn delete_image(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    page: i32,
) -> diesel::QueryResult<bool> {
    conn.transaction(async |conn| {
        let deleted: Vec<i32> = diesel::delete(
            documents::table
                .filter(documents::source_id.eq(source_id))
                .filter(documents::page_number.eq(page)),
        )
        .returning(documents::id)
        .get_results(conn)
        .await?;
        forget_areas_of(conn, &deleted).await?;
        Ok(!deleted.is_empty())
    })
    .await
}

/// Refuses a file that is not named like an image or whose name is too long to be
/// stored.
pub fn check_image_name(file_name: &str) -> Result<(), AppError> {
    if image_content_type(file_name).is_some() && file_name.chars().count() <= MAX_FILE_NAME_LEN {
        Ok(())
    } else {
        Err(not_an_image())
    }
}

/// The refusal of a file that is not named like an image.
pub fn not_an_image() -> AppError {
    AppError::Invalid("Only image files (PNG, JPG, JPEG, GIF, WEBP) are allowed".into())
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
pub fn image_content_type(file_name: &str) -> Option<&'static str> {
    let (_, ending) = file_name.rsplit_once('.')?;
    match ending.to_ascii_lowercase().as_str() {
        "png" => Some("image/png"),
        "jpg" | "jpeg" => Some("image/jpeg"),
        "gif" => Some("image/gif"),
        "webp" => Some("image/webp"),
        _ => None,
    }
}
