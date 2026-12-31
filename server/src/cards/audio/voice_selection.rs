//! The voices the learner can choose from to read one card, and their choice.

use std::collections::HashSet;

use axum::Json;
use axum::extract::State;
use axum::http::StatusCode;
use chrono::Utc;
use diesel_async::AsyncConnection;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use super::Recording;
use super::store::{VoicedAudio, all_of, replace_voice};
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
    /// What a voice reads of the card, in this order, never nothing.
    texts: Vec<SpokenText>,
    /// In the order they were added.
    voices: Vec<CardVoice>,
}

/// A text of a card to be read aloud.
#[derive(Serialize)]
struct SpokenText {
    text: String,
    /// The sentence that shows how a word is pronounced; none for a sentence.
    context: Option<String>,
}

/// A voice that can read a card.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct CardVoice {
    id: i32,
    name: String,
    /// The model's name at its provider.
    model: String,
    /// Whether the card is read by it now: any of its audio is the one chosen
    /// for its text.
    is_selected: bool,
    /// What it has read of the texts, at most one audio for each.
    audio: Vec<OwnAudio>,
}

/// An audio a voice has made of one of the texts.
#[derive(Serialize)]
struct OwnAudio {
    id: Uuid,
    text: String,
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
    let audio = all_of(&mut conn, &id).await?;
    // Returned to the pool: a connection is not kept while ElevenLabs answers.
    drop(conn);
    let catalogue = voices::catalogue(&ai).await?;
    let texts = texts::needed(card_type, &data, true);
    Ok(Json(by_language(&texts, &audio, &usable, &catalogue)))
}

/// The voices chosen to read a card.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ChosenVoices {
    /// The learner's voices, at most one for each language. A language without
    /// one keeps its audio.
    voice_ids: Vec<i32>,
    /// What they read for it.
    audio: Vec<Recording>,
}

/// Has the card read by the chosen voices from now on, all or nothing: in their
/// languages it keeps only one audio of each text, the voice's own if there is
/// one, else what was recorded for it. Any other recording is dropped. A voice
/// that may not be used any more, or that has not read all the card's texts as
/// they are now, is refused with the reason.
pub async fn save(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(CardQuery { source_id, id }): extract::Query<CardQuery>,
    extract::Json(ChosenVoices { voice_ids, audio }): extract::Json<ChosenVoices>,
) -> Result<StatusCode, AppError> {
    let refused = |reason: &'static str| AppError::Conflict(reason.into());
    let now = Utc::now().naive_utc();
    conn.transaction(async |conn| {
        // Locked, so its texts and its audio stay as they are read here.
        let (card_type, data) = store::find_for_update(conn, &source_id, &id)
            .await?
            .ok_or_else(|| refused("The card no longer exists"))?;
        let card_type = parse_card_type(card_type).map_err(AppError::internal)?;
        let texts = texts::needed(card_type, &data, true);
        let existing = all_of(conn, &id).await?;
        let usable = voices::usable(conn).await?;
        let chosen = voice_ids
            .iter()
            .map(|&voice_id| usable.iter().find(|voice| voice.id == voice_id))
            .collect::<Option<Vec<_>>>()
            .ok_or_else(|| refused("The voice can no longer be used"))?;
        let languages: HashSet<_> = chosen.iter().map(|voice| &voice.language).collect();
        if languages.len() < chosen.len() {
            return Err(AppError::BadRequest);
        }
        for voice in chosen {
            let (kept, recordings) = complete_reading(voice, &texts, &existing, &audio)
                .ok_or_else(|| refused("The card was changed meanwhile"))?;
            replace_voice(conn, &id, voice, &kept, &recordings, now).await?;
        }
        Ok(())
    })
    .await?;
    Ok(StatusCode::NO_CONTENT)
}

/// What has `voice` read each of the card's `texts` in its language: its own of
/// the card's `existing` audio, and the `recordings` of the other texts. None
/// when it has not read them all, or when there are none.
fn complete_reading<'a>(
    voice: &StoredVoice,
    texts: &[CardText],
    existing: &[VoicedAudio],
    recordings: &'a [Recording],
) -> Option<(Vec<Uuid>, Vec<&'a Recording>)> {
    let mut kept = Vec::new();
    let mut added = Vec::new();
    for text in texts
        .iter()
        .filter(|text| voice.language == text.language.as_str())
    {
        if let Some(own) = own_audio(voice, &text.text, existing) {
            kept.push(own.id);
        } else {
            added.push(
                recordings.iter().find(|recording| {
                    recording.voice_id == voice.id && recording.text == text.text
                })?,
            );
        }
    }
    (!kept.is_empty() || !added.is_empty()).then_some((kept, added))
}

/// The `usable` voices for each language that any of the card's `texts` is in,
/// named as the `catalogue` tells and with their own of the card's `audio`,
/// which is given newest first.
fn by_language(
    texts: &[CardText],
    audio: &[VoicedAudio],
    usable: &[StoredVoice],
    catalogue: &[ProviderVoice],
) -> Vec<LanguageVoices> {
    LANGUAGES
        .into_iter()
        .map(|language| {
            let texts: Vec<_> = texts
                .iter()
                .filter(|text| text.language == language)
                .collect();
            LanguageVoices {
                language,
                voices: usable
                    .iter()
                    .filter(|voice| voice.language == language.as_str())
                    .map(|voice| {
                        let own: Vec<_> = texts
                            .iter()
                            .filter_map(|text| own_audio(voice, &text.text, audio))
                            .collect();
                        CardVoice {
                            id: voice.id,
                            name: voices::name(voice, catalogue),
                            model: voice.model.clone(),
                            is_selected: own.iter().any(|audio| audio.is_selected),
                            audio: own
                                .into_iter()
                                .map(|audio| OwnAudio {
                                    id: audio.id,
                                    text: audio.text.clone(),
                                })
                                .collect(),
                        }
                    })
                    .collect(),
                texts: texts
                    .into_iter()
                    .map(|text| SpokenText {
                        text: text.text.clone(),
                        context: text.context.clone(),
                    })
                    .collect(),
            }
        })
        .filter(|language| !language.texts.is_empty() && !language.voices.is_empty())
        .collect()
}

/// The audio in which `voice` itself reads `text`: with its model and in its
/// language, since a voice can be added with several of both. Of several, the
/// one chosen for the text counts, else the newest, which is the first given.
fn own_audio<'a>(
    voice: &StoredVoice,
    text: &str,
    audio: &'a [VoicedAudio],
) -> Option<&'a VoicedAudio> {
    audio
        .iter()
        .filter(|audio| {
            audio.text == text
                && audio.voice_id == voice.voice_id
                && audio.model == voice.model
                && audio.language == voice.language
        })
        .min_by_key(|audio| !audio.is_selected)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn text(language: Language, text: &str) -> CardText {
        CardText {
            text: text.to_owned(),
            language,
            context: None,
            speaker: None,
        }
    }

    /// A usable voice, known by its identifier at its provider.
    fn voice(id: i32, voice_id: &str, model: &str, language: Language) -> StoredVoice {
        StoredVoice {
            id,
            voice_id: voice_id.to_owned(),
            model: model.to_owned(),
            language: language.as_str().to_owned(),
            display_name: None,
            is_enabled: true,
            gender: Some("male".to_owned()),
        }
    }

    /// An audio by the voice "anna" with the model "v3", not chosen.
    fn audio(id: u128, language: Language, text: &str) -> VoicedAudio {
        VoicedAudio {
            id: Uuid::from_u128(id),
            text: text.to_owned(),
            language: language.as_str().to_owned(),
            voice_id: "anna".to_owned(),
            model: "v3".to_owned(),
            is_selected: false,
        }
    }

    fn chosen(audio: VoicedAudio) -> VoicedAudio {
        VoicedAudio {
            is_selected: true,
            ..audio
        }
    }

    #[test]
    fn tells_what_each_voice_has_read_and_whether_it_is_selected() {
        use Language::{German, Hungarian};
        let anna = || voice(1, "anna", "v3", German);
        // Each case: the card's texts, its audio, the voices, and for each voice
        // in the order shown its identifier, those of its audio, and whether it
        // is selected.
        let cases = [
            (
                "audio that is not chosen, in the order of the texts",
                vec![text(German, "Haus"), text(German, "Das Haus ist groß.")],
                vec![
                    audio(1, German, "Das Haus ist groß."),
                    audio(2, German, "Haus"),
                ],
                vec![anna()],
                vec![(1, vec![2, 1], false)],
            ),
            (
                "the same text in both languages, read by one voice in both",
                vec![text(German, "modern"), text(Hungarian, "modern")],
                vec![
                    audio(1, German, "modern"),
                    chosen(audio(2, Hungarian, "modern")),
                ],
                vec![anna(), voice(2, "anna", "v3", Hungarian)],
                vec![(2, vec![2], true), (1, vec![1], false)],
            ),
            (
                "a text read only in the other language",
                vec![text(German, "modern"), text(Hungarian, "modern")],
                vec![chosen(audio(1, Hungarian, "modern"))],
                vec![anna()],
                vec![(1, vec![], false)],
            ),
            (
                "several audios of a text, of which an older one is chosen",
                vec![text(German, "Haus")],
                vec![
                    audio(1, German, "Haus"),
                    chosen(audio(2, German, "Haus")),
                    audio(3, German, "Haus"),
                ],
                vec![anna()],
                vec![(1, vec![2], true)],
            ),
            (
                "several texts, of which only the last one's audio is chosen",
                vec![text(German, "Haus"), text(German, "Das Haus ist groß.")],
                vec![
                    audio(1, German, "Haus"),
                    chosen(audio(2, German, "Das Haus ist groß.")),
                ],
                vec![anna()],
                vec![(1, vec![1, 2], true)],
            ),
            (
                "several audios of a text, none chosen: the newest",
                vec![text(German, "Haus")],
                vec![audio(1, German, "Haus"), audio(2, German, "Haus")],
                vec![anna()],
                vec![(1, vec![1], false)],
            ),
            (
                "another voice and another model",
                vec![text(German, "Haus")],
                vec![chosen(audio(1, German, "Haus"))],
                vec![
                    voice(1, "bert", "v3", German),
                    voice(2, "anna", "v4", German),
                ],
                vec![(1, vec![], false), (2, vec![], false)],
            ),
            (
                "a text no longer on the card",
                vec![text(German, "Haus")],
                vec![chosen(audio(1, German, "Häuschen"))],
                vec![anna()],
                vec![(1, vec![], false)],
            ),
        ];
        for (name, texts, audio, usable, expected) in cases {
            let found: Vec<(i32, Vec<u128>, bool)> = by_language(&texts, &audio, &usable, &[])
                .iter()
                .flat_map(|language| &language.voices)
                .map(|voice| {
                    let audio = voice.audio.iter().map(|audio| audio.id.as_u128());
                    (voice.id, audio.collect(), voice.is_selected)
                })
                .collect();
            assert_eq!(found, expected, "{name}");
        }
    }
}
