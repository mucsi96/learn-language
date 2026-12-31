//! The voices the learner can choose from to read one card.

use axum::Json;
use axum::extract::State;
use serde::Serialize;
use uuid::Uuid;

use super::store::{VoicedAudio, all_of};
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
struct CardVoice {
    id: i32,
    name: String,
    /// The model's name at its provider.
    model: String,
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
                    .map(|voice| CardVoice {
                        id: voice.id,
                        name: voices::name(voice, catalogue),
                        model: voice.model.clone(),
                        audio: texts
                            .iter()
                            .filter_map(|text| own_audio(voice, &text.text, audio))
                            .collect(),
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
fn own_audio(voice: &StoredVoice, text: &str, audio: &[VoicedAudio]) -> Option<OwnAudio> {
    audio
        .iter()
        .filter(|audio| {
            audio.text == text
                && audio.voice_id == voice.voice_id
                && audio.model == voice.model
                && audio.language == voice.language
        })
        .min_by_key(|audio| !audio.is_selected)
        .map(|audio| OwnAudio {
            id: audio.id,
            text: audio.text.clone(),
        })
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
    fn gives_each_voice_the_audio_it_made_itself() {
        use Language::{German, Hungarian};
        let anna = || voice(1, "anna", "v3", German);
        // Each case: the card's texts, its audio, the voices, and for each voice
        // in the order shown its identifier with those of its audio.
        let cases = [
            (
                "audio that is not chosen, in the order of the texts",
                vec![text(German, "Haus"), text(German, "Das Haus ist groß.")],
                vec![
                    audio(1, German, "Das Haus ist groß."),
                    audio(2, German, "Haus"),
                ],
                vec![anna()],
                vec![(1, vec![2, 1])],
            ),
            (
                "the same text in both languages, read by one voice in both",
                vec![text(German, "modern"), text(Hungarian, "modern")],
                vec![audio(1, German, "modern"), audio(2, Hungarian, "modern")],
                vec![anna(), voice(2, "anna", "v3", Hungarian)],
                vec![(2, vec![2]), (1, vec![1])],
            ),
            (
                "a text read only in the other language",
                vec![text(German, "modern"), text(Hungarian, "modern")],
                vec![audio(1, Hungarian, "modern")],
                vec![anna()],
                vec![(1, vec![])],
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
                vec![(1, vec![2])],
            ),
            (
                "several audios of a text, none chosen: the newest",
                vec![text(German, "Haus")],
                vec![audio(1, German, "Haus"), audio(2, German, "Haus")],
                vec![anna()],
                vec![(1, vec![1])],
            ),
            (
                "another voice, another model and a text no longer on the card",
                vec![text(German, "Haus")],
                vec![
                    chosen(audio(1, German, "Haus")),
                    audio(2, German, "Häuschen"),
                ],
                vec![
                    voice(1, "bert", "v3", German),
                    voice(2, "anna", "v4", German),
                ],
                vec![(1, vec![]), (2, vec![])],
            ),
        ];
        for (name, texts, audio, usable, expected) in cases {
            let found: Vec<(i32, Vec<u128>)> = by_language(&texts, &audio, &usable, &[])
                .iter()
                .flat_map(|language| &language.voices)
                .map(|voice| {
                    let audio = voice.audio.iter().map(|audio| audio.id.as_u128());
                    (voice.id, audio.collect())
                })
                .collect();
            assert_eq!(found, expected, "{name}");
        }
    }
}
