//! Which pictures are kept when the service starts.

use diesel_async::AsyncConnection;
use serde::Deserialize;
use serde_json::Value;
use uuid::Uuid;

use super::{Readiness, parse_readiness, store};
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

/// Takes the pictures a card no longer needs off it and removes every picture
/// that no card refers to for good, all or nothing.
/// Without any card it removes none, so that a start with missing cards does
/// not destroy their pictures. Audio needs no such care: it is deleted together
/// with its card.
pub async fn remove_unused_pictures(pool: &DbPool) -> Result<(), AppError> {
    let mut conn = pool.get().await?;
    let (changed_cards, removed) = conn
        .transaction(async |conn| {
            let cards = store::lock_all(conn).await?;
            if cards.is_empty() {
                return Ok((0, 0));
            }
            let mut used = Vec::new();
            let mut changed_cards = 0;
            for (card_id, readiness, data) in cards {
                let readiness = parse_readiness(readiness).map_err(AppError::internal)?;
                let cleaned = without_unused_pictures(readiness, &data);
                match picture_ids(cleaned.as_ref().unwrap_or(&data)) {
                    Ok(ids) => used.extend(ids),
                    Err(source) => {
                        return Err(AppError::internal(UnreadablePictures { card_id, source }));
                    }
                }
                if let Some(cleaned) = cleaned {
                    store::replace_data(conn, &card_id, cleaned).await?;
                    changed_cards += 1;
                }
            }
            let removed = images::delete_all_but(conn, &used).await?;
            Ok::<_, AppError>((changed_cards, removed))
        })
        .await?;
    if changed_cards > 0 || removed > 0 {
        tracing::info!(changed_cards, removed, "removed unused pictures");
    }
    Ok(())
}

/// The card's content without the pictures its readiness no longer needs, or
/// `None` when it has none of those: a reviewed or ready card needs only its
/// favourites, a known card none at all.
fn without_unused_pictures(readiness: Readiness, data: &Value) -> Option<Value> {
    let is_needed: fn(&Value) -> bool = match readiness {
        Readiness::Reviewed | Readiness::Ready => is_favourite,
        Readiness::Known => |_| false,
        Readiness::Draft | Readiness::InReview => return None,
    };
    let mut cleaned = data.clone();
    cleaned
        .get_mut("examples")
        .and_then(Value::as_array_mut)
        .into_iter()
        .flatten()
        .filter_map(|example| example.get_mut("images")?.as_array_mut())
        .for_each(|pictures| pictures.retain(is_needed));
    (cleaned != *data).then_some(cleaned)
}

/// Whether a stored picture is marked as a favourite; one without a mark is not.
fn is_favourite(picture: &Value) -> bool {
    picture.get("isFavorite") == Some(&Value::Bool(true))
}

/// The identifiers of all pictures in a card's stored content.
fn picture_ids(data: &Value) -> serde_json::Result<Vec<Uuid>> {
    let CardPictures { examples } = CardPictures::deserialize(data)?;
    Ok(examples
        .into_iter()
        .flat_map(|example| example.images)
        .map(|picture| picture.id)
        .collect())
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;

    #[test]
    fn keeps_the_pictures_its_readiness_needs() {
        let with_all = json!({
            "word": "abfahren",
            "note": 1,
            "examples": [
                {
                    "de": "Wir fahren ab.",
                    "isSelected": true,
                    "images": [
                        { "id": "p1", "isFavorite": false },
                        { "id": "p2", "isFavorite": true, "model": "GPT Image 1" },
                        { "id": "p3" },
                        { "id": "p4", "isFavorite": true },
                    ],
                },
                { "de": "Fährt er ab?" },
                { "de": "Der Bus fährt ab.", "images": [{ "id": "p5", "isFavorite": false }] },
            ],
        });
        let with_favourites = json!({
            "word": "abfahren",
            "note": 1,
            "examples": [
                {
                    "de": "Wir fahren ab.",
                    "isSelected": true,
                    "images": [
                        { "id": "p2", "isFavorite": true, "model": "GPT Image 1" },
                        { "id": "p4", "isFavorite": true },
                    ],
                },
                { "de": "Fährt er ab?" },
                { "de": "Der Bus fährt ab.", "images": [] },
            ],
        });
        let without_pictures = json!({
            "word": "abfahren",
            "note": 1,
            "examples": [
                { "de": "Wir fahren ab.", "isSelected": true, "images": [] },
                { "de": "Fährt er ab?" },
                { "de": "Der Bus fährt ab.", "images": [] },
            ],
        });
        let without_examples = json!({ "frontText": "Q", "backText": "A" });
        let cases = [
            (Readiness::Reviewed, &with_all, Some(&with_favourites)),
            (Readiness::Ready, &with_all, Some(&with_favourites)),
            (Readiness::Known, &with_all, Some(&without_pictures)),
            (Readiness::InReview, &with_all, None),
            (Readiness::Draft, &with_all, None),
            (Readiness::Ready, &with_favourites, None),
            (Readiness::Known, &without_pictures, None),
            (Readiness::Ready, &without_examples, None),
            (Readiness::Known, &without_examples, None),
        ];

        for (readiness, data, expected) in cases {
            assert_eq!(
                without_unused_pictures(readiness, data).as_ref(),
                expected,
                "{} {data}",
                readiness.as_str()
            );
        }
    }
}
