use std::collections::HashMap;

use chrono::NaiveDateTime;
use diesel::collation::C;
use diesel::{
    ExpressionMethods, Insertable, OptionalExtension, QueryDsl, Queryable, Selectable,
    SelectableHelper, TextExpressionMethods,
};
use diesel_async::{AsyncConnection, AsyncPgConnection, RunQueryDsl};
use serde_json::Value;
use uuid::Uuid;

use super::{Recording, texts};
use crate::cards::store::lock;
use crate::cards::{Readiness, parse_card_type};
use crate::error::AppError;
use crate::front_audio;
use crate::schema::learn_language::{card_audio, cards};
use crate::sources::CardType;
use crate::voices::{self, StoredVoice};

/// How ready a card is that gets audio: approved, or already offered for study.
const NEEDING_AUDIO: [&str; 2] = [Readiness::Reviewed.as_str(), Readiness::Ready.as_str()];

/// The kinds of cards that get audio.
const TYPES_WITH_AUDIO: [&str; 3] = [
    CardType::Vocabulary.as_str(),
    CardType::Speech.as_str(),
    CardType::Grammar.as_str(),
];

/// A card whose texts need audio, with what its existing audio reads.
pub struct Candidate {
    pub id: String,
    pub source_id: String,
    pub card_type: CardType,
    /// Its content as stored.
    pub data: Value,
    /// The text of each of its audios, in no particular order.
    pub audio_texts: Vec<String>,
}

/// Every reviewed or ready card of a kind that gets audio, whatever its source:
/// the earliest due first, then by identifier by code point. The sound itself is
/// not read, since it is large.
pub async fn candidates(conn: &mut AsyncPgConnection) -> Result<Vec<Candidate>, AppError> {
    let cards: Vec<(String, String, String, Value)> = cards::table
        .filter(cards::type_.eq_any(TYPES_WITH_AUDIO))
        .filter(cards::readiness.eq_any(NEEDING_AUDIO))
        .order((cards::due, cards::id.collate(C)))
        .select((cards::id, cards::source_id, cards::type_, cards::data))
        .load(conn)
        .await?;
    let audio: Vec<(String, String)> = card_audio::table
        .filter(card_audio::card_id.eq_any(cards.iter().map(|(id, ..)| id)))
        .select((card_audio::card_id, card_audio::text))
        .load(conn)
        .await?;
    let mut texts_by_card: HashMap<String, Vec<String>> = HashMap::new();
    for (card_id, text) in audio {
        texts_by_card.entry(card_id).or_default().push(text);
    }
    cards
        .into_iter()
        .map(|(id, source_id, card_type, data)| {
            Ok(Candidate {
                audio_texts: texts_by_card.remove(&id).unwrap_or_default(),
                id,
                source_id,
                card_type: parse_card_type(card_type).map_err(AppError::internal)?,
                data,
            })
        })
        .collect()
}

/// An audio of a card that is the one chosen for its text.
#[derive(Queryable, Selectable)]
#[diesel(table_name = card_audio)]
pub struct ChosenAudio {
    pub id: Uuid,
    /// What it reads.
    pub text: String,
    /// The code of the language it is read in.
    pub language: String,
}

/// The audio chosen for the texts of the card `card_id`, newest first, whether
/// or not its voices are still used. The sound itself is not read, since it is
/// large.
pub async fn chosen_for(
    conn: &mut AsyncPgConnection,
    card_id: &str,
) -> diesel::QueryResult<Vec<ChosenAudio>> {
    card_audio::table
        .filter(card_audio::card_id.eq(card_id))
        .filter(card_audio::is_selected.eq(true))
        .order((card_audio::created_at.desc(), card_audio::id))
        .select(ChosenAudio::as_select())
        .load(conn)
        .await
}

/// An audio of a card, with who made it.
#[derive(Queryable, Selectable)]
#[diesel(table_name = card_audio)]
pub struct VoicedAudio {
    pub id: Uuid,
    /// What it reads.
    pub text: String,
    /// The code of the language it is read in.
    pub language: String,
    /// The voice's identifier at its provider.
    pub voice_id: String,
    pub model: String,
    /// Whether it is the one chosen for its text.
    pub is_selected: bool,
}

/// All audio of the card `card_id`, chosen or not, newest first. The sound
/// itself is not read, since it is large.
pub async fn all_of(
    conn: &mut AsyncPgConnection,
    card_id: &str,
) -> diesel::QueryResult<Vec<VoicedAudio>> {
    card_audio::table
        .filter(card_audio::card_id.eq(card_id))
        .order((card_audio::created_at.desc(), card_audio::id))
        .select(VoicedAudio::as_select())
        .load(conn)
        .await
}

/// Deletes all audio of the cards `card_ids`, chosen or not, all or nothing.
/// Identifiers without a card are passed over.
pub async fn delete_all_of(
    conn: &mut AsyncPgConnection,
    card_ids: &[String],
) -> diesel::QueryResult<()> {
    conn.transaction(async |conn| {
        // Audio being saved for one of the cards is then stored already, and
        // deleted too, or is saved to the card as it is without its audio.
        lock(conn, card_ids).await?;
        diesel::delete(card_audio::table)
            .filter(card_audio::card_id.eq_any(card_ids))
            .execute(conn)
            .await?;
        Ok(())
    })
    .await
}

/// The WAV file of the audio with the identifier `id`, if there is one.
pub async fn sound(conn: &mut AsyncPgConnection, id: Uuid) -> diesel::QueryResult<Option<Vec<u8>>> {
    card_audio::table
        .find(id)
        .select(card_audio::data)
        .first(conn)
        .await
        .optional()
}

/// A recording to store as the one chosen for its text.
#[derive(Insertable)]
#[diesel(table_name = card_audio)]
struct NewAudio<'a> {
    id: Uuid,
    card_id: &'a str,
    text: &'a str,
    language: &'a str,
    voice_id: &'a str,
    model: &'a str,
    is_selected: bool,
    data: &'a [u8],
    created_at: NaiveDateTime,
}

impl<'a> NewAudio<'a> {
    /// The `recording` of a text of the card `card_id`, which `voice` made.
    fn new(
        card_id: &'a str,
        voice: &'a StoredVoice,
        recording: &'a Recording,
        now: NaiveDateTime,
    ) -> Self {
        Self {
            id: Uuid::new_v4(),
            card_id,
            text: &recording.text,
            language: &voice.language,
            voice_id: &voice.voice_id,
            model: &voice.model,
            is_selected: true,
            data: &recording.data.0,
            created_at: now,
        }
    }
}

/// Has the card `card_id` read by `voice` alone in the voice's language, within
/// the caller's transaction: chooses the audio `kept`, adds the `recordings`,
/// which the voice made, as chosen ones, and deletes the card's other audio in
/// this language.
pub async fn replace_voice(
    conn: &mut AsyncPgConnection,
    card_id: &str,
    voice: &StoredVoice,
    kept: &[Uuid],
    recordings: &[&Recording],
    now: NaiveDateTime,
) -> diesel::QueryResult<()> {
    diesel::delete(card_audio::table)
        .filter(card_audio::card_id.eq(card_id))
        .filter(card_audio::language.eq(&voice.language))
        .filter(card_audio::id.ne_all(kept))
        .execute(conn)
        .await?;
    diesel::update(card_audio::table)
        .filter(card_audio::id.eq_any(kept))
        .set(card_audio::is_selected.eq(true))
        .execute(conn)
        .await?;
    let added: Vec<_> = recordings
        .iter()
        .map(|recording| NewAudio::new(card_id, voice, recording, now))
        .collect();
    diesel::insert_into(card_audio::table)
        .values(added)
        .execute(conn)
        .await?;
    Ok(())
}

/// Stores the `recordings` of the texts that the source's card `id` misses,
/// each as the one chosen for its text, deletes the card's audio that reads
/// none of the texts needing audio any more, and makes the card ready to study,
/// touching nothing else of it. Front audio counts as it is set now. A recording
/// of a text that has its audio by now, or that needs none any more, is dropped.
/// Refuses with the reason, writing nothing, when the card would still miss
/// audio or is no longer one that gets audio, or when a voice is gone.
pub async fn complete(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    id: &str,
    recordings: &[Recording],
    now: NaiveDateTime,
) -> Result<(), AppError> {
    let refused = |reason: &'static str| AppError::Conflict(reason.into());
    conn.transaction(async |conn| {
        // Locked, so its texts and its audio stay as they are read here.
        let (readiness, card_type, data): (String, String, Value) = cards::table
            .find(id)
            .filter(cards::source_id.eq(source_id))
            .filter(cards::type_.eq_any(TYPES_WITH_AUDIO))
            .select((cards::readiness, cards::type_, cards::data))
            .for_update()
            .first(conn)
            .await
            .optional()?
            .ok_or_else(|| refused("The card no longer exists"))?;
        if !NEEDING_AUDIO.contains(&readiness.as_str()) {
            return Err(refused("The card is no longer reviewed or ready"));
        }
        let existing_texts: Vec<String> = card_audio::table
            .filter(card_audio::card_id.eq(id))
            .select(card_audio::text)
            .load(conn)
            .await?;
        let mut read = Vec::with_capacity(recordings.len());
        for recording in recordings {
            let voice = voices::find(conn, recording.voice_id)
                .await?
                .ok_or_else(|| refused("The voice no longer exists"))?;
            read.push((voice, recording));
        }
        let card_type = parse_card_type(card_type).map_err(AppError::internal)?;
        let front_audio = front_audio::is_enabled(conn).await?;
        let needed = texts::needed(card_type, &data, front_audio);
        let needed_texts: Vec<String> = needed.iter().map(|needed| needed.text.clone()).collect();
        let rows = texts::missing(needed, &existing_texts)
            .iter()
            .map(|missing| {
                let (voice, recording) = read.iter().find(|(voice, recording)| {
                    recording.text == missing.text && voice.language == missing.language.as_str()
                })?;
                Some(NewAudio::new(id, voice, recording, now))
            })
            .collect::<Option<Vec<_>>>()
            .ok_or_else(|| refused("The card was changed meanwhile"))?;
        diesel::insert_into(card_audio::table)
            .values(rows)
            .execute(conn)
            .await?;
        diesel::delete(card_audio::table)
            .filter(card_audio::card_id.eq(id))
            .filter(card_audio::text.ne_all(needed_texts))
            .execute(conn)
            .await?;
        diesel::update(cards::table.find(id))
            .set(cards::readiness.eq(Readiness::Ready.as_str()))
            .execute(conn)
            .await?;
        Ok(())
    })
    .await
}
