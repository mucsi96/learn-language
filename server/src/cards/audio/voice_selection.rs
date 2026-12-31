//! The voices the learner can choose from to read one card.

use axum::Json;
use axum::extract::State;
use serde::Serialize;

use super::texts::{self, CardText};
use crate::ai::AiClient;
use crate::auth::CreateDeck;
use crate::cards::{CardQuery, parse_card_type, store};
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;
use crate::voices::{self, Language, ProviderVoice, StoredVoice};

/// The languages in the order they are shown: as on a card, whose front is
/// Hungarian.
const LANGUAGES: [Language; 2] = [Language::Hungarian, Language::German];

/// A language a card is read in, with the voices to choose from, never none.
#[derive(Serialize)]
pub struct LanguageVoices {
    language: Language,
    /// In the order they were added.
    voices: Vec<CardVoice>,
}

/// A voice that can read a card.
#[derive(Serialize)]
struct CardVoice {
    id: i32,
    name: String,
    /// The model's name at its provider.
    model: String,
}

/// The learner's voices that may read the card, by language, whether front
/// audio is on or off. A card the source does not hold is not found.
pub async fn show(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    State(ai): State<AiClient>,
    extract::Query(CardQuery { source_id, id }): extract::Query<CardQuery>,
) -> Result<Json<Vec<LanguageVoices>>, AppError> {
    let (_, _, card_type, data) = store::find(&mut conn, &source_id, &id)
        .await?
        .ok_or(AppError::NotFound)?;
    let card_type = parse_card_type(card_type).map_err(AppError::internal)?;
    let usable = voices::usable(&mut conn).await?;
    // Returned to the pool: a connection is not kept while ElevenLabs answers.
    drop(conn);
    let catalogue = voices::catalogue(&ai).await?;
    let texts = texts::needed(card_type, &data, true);
    Ok(Json(by_language(&texts, &usable, &catalogue)))
}

/// The `usable` voices for each language that any of the card's `texts` is in,
/// named as the `catalogue` tells.
fn by_language(
    texts: &[CardText],
    usable: &[StoredVoice],
    catalogue: &[ProviderVoice],
) -> Vec<LanguageVoices> {
    LANGUAGES
        .into_iter()
        .filter(|&language| texts.iter().any(|text| text.language == language))
        .map(|language| LanguageVoices {
            language,
            voices: usable
                .iter()
                .filter(|voice| voice.language == language.as_str())
                .map(|voice| CardVoice {
                    id: voice.id,
                    name: voices::name(voice, catalogue),
                    model: voice.model.clone(),
                })
                .collect(),
        })
        .filter(|language| !language.voices.is_empty())
        .collect()
}
