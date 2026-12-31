//! The audio of the cards' texts.

use axum::Json;
use axum::http::{StatusCode, header};
use axum::response::IntoResponse;
use base64::Engine;
use base64::prelude::BASE64_STANDARD;
use chrono::Utc;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use uuid::Uuid;

use self::texts::CardText;
use super::CardQuery;
use crate::auth::{CreateDeck, ReadDecks};
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;
use crate::front_audio;
use crate::sources::CardType;
use crate::usage_limits::{self, Kind, Today};
use crate::voices::Language;

mod store;
mod texts;
pub mod voice_selection;

pub use store::{ChosenAudio, chosen_for, delete_all_of};

/// Whether a card with the stored content `data` has any text that can be read
/// aloud, whether front audio is on or off.
pub fn has_spoken_text(card_type: CardType, data: &Value) -> bool {
    !texts::needed(card_type, data, true).is_empty()
}

/// A card with texts that nobody has read yet.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CardMissingAudio {
    id: String,
    source_id: String,
    /// What the learner knows the card by: its German word or sentence, or its
    /// identifier without one.
    name: String,
    /// The languages of every text needing audio, also of those that have it.
    languages: Vec<Language>,
    /// The texts to have read, never none.
    missing: Vec<CardText>,
}

impl CardMissingAudio {
    /// What the card misses with front audio on or off, or none when all its texts
    /// that need audio have it.
    fn new(card: store::Candidate, front_audio: bool) -> Option<Self> {
        let needed = texts::needed(card.card_type, &card.data, front_audio);
        let languages = Language::ALL
            .into_iter()
            .filter(|&language| needed.iter().any(|text| text.language == language))
            .collect();
        let missing = texts::missing(needed, &card.audio_texts);
        (!missing.is_empty()).then(|| Self {
            name: texts::name(card.card_type, &card.data)
                .unwrap_or(&card.id)
                .to_owned(),
            id: card.id,
            source_id: card.source_id,
            languages,
            missing,
        })
    }
}

/// The cards that miss audio, and what the daily limit leaves for reading them.
#[derive(Serialize)]
pub struct MissingAudio {
    /// Earliest due first.
    cards: Vec<CardMissingAudio>,
    today: Today,
}

/// The reviewed and ready cards of all sources that miss audio, with today's
/// audio calls.
pub async fn list_missing(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
) -> Result<Json<MissingAudio>, AppError> {
    let front_audio = front_audio::is_enabled(&mut conn).await?;
    let cards = store::candidates(&mut conn)
        .await?
        .into_iter()
        .filter_map(|card| CardMissingAudio::new(card, front_audio))
        .collect();
    let today = usage_limits::today(&mut conn, Kind::Audio).await?;
    Ok(Json(MissingAudio { cards, today }))
}

/// The sound of one audio, a WAV file.
pub async fn sound(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Path(id): extract::Path<Uuid>,
) -> Result<impl IntoResponse, AppError> {
    let sound = store::sound(&mut conn, id)
        .await?
        .ok_or(AppError::NotFound)?;
    Ok(([(header::CONTENT_TYPE, "audio/wav")], sound))
}

/// The largest request that saves audio, in bytes. Two sentences of a minute
/// each take about 8 MB.
pub const MAX_BODY_LEN: usize = 32 * 1024 * 1024;

/// The audio made for a card.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct MadeAudio {
    audio: Vec<Recording>,
}

/// A text of a card, read aloud.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Recording {
    /// The learner's voice that read it, which also tells language and model.
    voice_id: i32,
    text: String,
    data: WavFile,
}

/// The bytes of a WAV file, which a request gives in Base64. They are later
/// played as one, so anything else is refused.
#[derive(Deserialize)]
#[serde(try_from = "String")]
struct WavFile(Vec<u8>);

impl TryFrom<String> for WavFile {
    type Error = &'static str;

    fn try_from(encoded: String) -> Result<Self, Self::Error> {
        let bytes = BASE64_STANDARD
            .decode(encoded)
            .map_err(|_| "audio must be in Base64")?;
        // The four bytes between the two marks hold the file's length.
        match bytes.get(..12) {
            Some([b'R', b'I', b'F', b'F', _, _, _, _, b'W', b'A', b'V', b'E']) => Ok(Self(bytes)),
            _ => Err("audio must be a WAV file"),
        }
    }
}

/// Adds the audio a card misses and makes the card ready to study, all or
/// nothing. A card that is not in the state the audio was made for any more is
/// refused with the reason.
pub async fn save(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(CardQuery { source_id, id }): extract::Query<CardQuery>,
    extract::Json(MadeAudio { audio }): extract::Json<MadeAudio>,
) -> Result<StatusCode, AppError> {
    let now = Utc::now().naive_utc();
    store::complete(&mut conn, &source_id, &id, &audio, now).await?;
    Ok(StatusCode::NO_CONTENT)
}
