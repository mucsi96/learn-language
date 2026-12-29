//! The audio of the cards' texts.

use axum::Json;
use serde::Serialize;

use self::texts::CardText;
use super::given;
use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::error::AppError;
use crate::voices::Language;

mod store;
mod texts;

/// A card with texts that nobody has read yet.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CardMissingAudio {
    id: String,
    source_id: String,
    /// What the learner knows the card by: its German word, or its identifier
    /// without one.
    word: String,
    /// The languages of every text needing audio, also of those that have it.
    languages: Vec<Language>,
    /// The texts to have read, never none.
    missing: Vec<CardText>,
}

impl CardMissingAudio {
    /// What the card misses, or none when all its texts have their audio.
    fn new(card: store::Candidate) -> Option<Self> {
        let needed = texts::needed(&card.data);
        let languages = Language::ALL
            .into_iter()
            .filter(|&language| needed.iter().any(|text| text.language == language))
            .collect();
        let missing = texts::missing(needed, &card.audio_texts);
        (!missing.is_empty()).then(|| Self {
            word: given(&card.data["word"]).unwrap_or(&card.id).to_owned(),
            id: card.id,
            source_id: card.source_id,
            languages,
            missing,
        })
    }
}

/// The reviewed and ready vocabulary cards of all sources that miss audio,
/// earliest due first.
pub async fn list_missing(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
) -> Result<Json<Vec<CardMissingAudio>>, AppError> {
    let cards = store::candidates(&mut conn)
        .await?
        .into_iter()
        .filter_map(CardMissingAudio::new)
        .collect();
    Ok(Json(cards))
}
