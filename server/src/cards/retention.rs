//! Which pictures are kept when the service starts.

use diesel_async::AsyncConnection;
use serde::Deserialize;
use uuid::Uuid;

use super::store;
use crate::db::DbPool;
use crate::error::AppError;
use crate::images;

/// The pictures a card of any type refers to, as stored in its content.
#[derive(Deserialize)]
struct CardPictures {
    #[serde(default)]
    examples: Vec<ExamplePictures>,
}

#[derive(Deserialize)]
struct ExamplePictures {
    #[serde(default)]
    images: Vec<PictureReference>,
}

#[derive(Deserialize)]
struct PictureReference {
    id: Uuid,
}

/// A card's pictures cannot be told, so none can be called unused.
#[derive(Debug, thiserror::Error)]
#[error("the pictures of the card {card_id} are unreadable: {source}")]
struct UnreadablePictures {
    card_id: String,
    source: serde_json::Error,
}

/// Removes every picture that no card refers to for good, all or nothing.
/// Without any card it removes none, so that a start with missing cards does
/// not destroy their pictures. Audio needs no such care: it is deleted together
/// with its card.
pub async fn remove_unused_pictures(pool: &DbPool) -> Result<(), AppError> {
    let mut conn = pool.get().await?;
    let removed = conn
        .transaction(async |conn| {
            let cards = store::lock_all(conn).await?;
            if cards.is_empty() {
                return Ok(0);
            }
            let used = cards
                .into_iter()
                .map(|(card_id, data)| {
                    picture_ids(data).map_err(|source| UnreadablePictures { card_id, source })
                })
                .collect::<Result<Vec<_>, _>>()
                .map_err(AppError::internal)?
                .concat();
            Ok::<_, AppError>(images::delete_all_but(conn, &used).await?)
        })
        .await?;
    if removed > 0 {
        tracing::info!(removed, "removed unused pictures");
    }
    Ok(())
}

/// The identifiers of all pictures in a card's stored content.
fn picture_ids(data: serde_json::Value) -> serde_json::Result<Vec<Uuid>> {
    let CardPictures { examples } = serde_json::from_value(data)?;
    Ok(examples
        .into_iter()
        .flat_map(|example| example.images)
        .map(|picture| picture.id)
        .collect())
}
