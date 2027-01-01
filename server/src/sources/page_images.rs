//! Changing the page images of an image collection.

use axum::Json;
use axum::http::StatusCode;
use diesel_async::AsyncConnection;
use serde::Deserialize;

use super::{has_page_images, store};
use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::documents::{self, AddedImage};
use crate::error::AppError;
use crate::extract;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AddImageQuery {
    /// The source that gets the image.
    id: String,
    file_name: String,
}

/// Adds the picture that is the request's body to an image collection, as the page
/// after its last one. Whether it can be shown is found out when its page is opened.
pub async fn add(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(AddImageQuery { id, file_name }): extract::Query<AddImageQuery>,
    extract::Bytes(picture): extract::Bytes,
) -> Result<(StatusCode, Json<AddedImage>), AppError> {
    documents::check_image_name(&file_name)?;
    let added = conn
        .transaction(async |conn| {
            // Locked, so the source keeps its type and no other request can add an
            // image as the same page.
            let source = store::find_for_update(conn, &id)
                .await?
                .ok_or(AppError::NotFound)?;
            if !has_page_images(&source) {
                return Err(AppError::Invalid(
                    "Only an image collection can have page images".into(),
                ));
            }
            Ok(documents::add_image(conn, &id, &file_name, &picture).await?)
        })
        .await?;
    Ok((StatusCode::CREATED, Json(added)))
}

#[derive(Deserialize)]
pub struct RemoveImageQuery {
    /// The source that loses the image.
    id: String,
    page: i32,
}

/// Deletes the image of a page for good. The page is empty then, and the other pages
/// keep their numbers.
pub async fn remove(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(RemoveImageQuery { id, page }): extract::Query<RemoveImageQuery>,
) -> Result<StatusCode, AppError> {
    if documents::delete_image(&mut conn, &id, page).await? {
        Ok(StatusCode::NO_CONTENT)
    } else {
        Err(AppError::NotFound)
    }
}
