//! What is read aloud of a card while it is studied, and with which audio.

use serde::Serialize;
use uuid::Uuid;

use super::store::{CardContent, VocabularyData};
use crate::cards::audio::ChosenAudio;
use crate::voices::Language;

/// The audio of a card's sides, each in the order it is heard. A text without
/// audio is left out, so a silent side has none.
#[derive(Debug, PartialEq, Serialize)]
pub struct SpokenSides {
    front: Vec<SpokenText>,
    back: Vec<SpokenText>,
}

/// A text of a card with the audio that reads it.
#[derive(Debug, PartialEq, Serialize)]
struct SpokenText {
    /// The audio's identifier.
    id: Uuid,
    text: String,
}

/// What is read of each side of a card with this `content`, given the card's
/// chosen `audio`, newest first.
pub fn spoken(content: &CardContent, audio: &[ChosenAudio]) -> SpokenSides {
    let back = match content {
        CardContent::Vocabulary(data) => german_texts(data),
        CardContent::Simple(_) | CardContent::Speech(_) | CardContent::Grammar(_) => Vec::new(),
    };
    SpokenSides {
        front: Vec::new(),
        back: back
            .into_iter()
            .filter_map(|text| read_in(Language::German, text, audio))
            .collect(),
    }
}

/// The German word and then the German sentence of the chosen example, or
/// nothing without the word.
fn german_texts(data: &VocabularyData) -> Vec<&str> {
    if is_blank(&data.word) {
        return Vec::new();
    }
    let sentence = data
        .examples
        .iter()
        .find(|example| example.is_selected)
        .map(|example| example.de.as_str())
        .filter(|sentence| !is_blank(sentence));
    [data.word.as_str()].into_iter().chain(sentence).collect()
}

fn is_blank(text: &str) -> bool {
    text.trim().is_empty()
}

/// The `text` with the newest `audio` that reads exactly it in `language`, if
/// there is one.
fn read_in(language: Language, text: &str, audio: &[ChosenAudio]) -> Option<SpokenText> {
    audio
        .iter()
        .find(|audio| audio.text == text && audio.language == language.as_str())
        .map(|audio| SpokenText {
            id: audio.id,
            text: text.to_owned(),
        })
}

#[cfg(test)]
mod tests {
    use serde_json::{Value, json};

    use super::*;

    /// An audio with the identifier `id`.
    fn audio(id: u128, text: &str, language: Language) -> ChosenAudio {
        ChosenAudio {
            id: Uuid::from_u128(id),
            text: text.to_owned(),
            language: language.as_str().to_owned(),
        }
    }

    fn vocabulary(data: Value) -> CardContent {
        CardContent::Vocabulary(serde_json::from_value(data).expect("a vocabulary card's content"))
    }

    #[test]
    fn reads_the_word_and_the_chosen_sentence_on_the_back_of_a_vocabulary_card() {
        use Language::{German, Hungarian};

        let haus = json!({
            "word": "Haus",
            "forms": ["Häuser"],
            "translation": { "hu": "ház" },
            "examples": [
                { "de": "Wir kaufen ein Haus.", "translation": { "hu": "Házat veszünk." } },
                {
                    "de": "Das Haus ist groß.",
                    "translation": { "hu": "A ház nagy." },
                    "isSelected": true,
                },
            ],
        });
        let both = || {
            vec![
                audio(1, "Das Haus ist groß.", German),
                audio(2, "Haus", German),
            ]
        };
        let cases = [
            (
                "audio for every text",
                haus.clone(),
                vec![
                    audio(1, "A ház nagy.", Hungarian),
                    audio(2, "Das Haus ist groß.", German),
                    audio(3, "Házat veszünk.", Hungarian),
                    audio(4, "Wir kaufen ein Haus.", German),
                    audio(5, "Häuser", German),
                    audio(6, "ház", Hungarian),
                    audio(7, "Haus", German),
                ],
                vec![(7, "Haus"), (2, "Das Haus ist groß.")],
            ),
            ("no audio", haus.clone(), vec![], vec![]),
            (
                "audio only for the sentence",
                haus.clone(),
                vec![audio(1, "Das Haus ist groß.", German)],
                vec![(1, "Das Haus ist groß.")],
            ),
            (
                "several audios of a text",
                haus.clone(),
                vec![audio(1, "Haus", German), audio(2, "Haus", German)],
                vec![(1, "Haus")],
            ),
            (
                "audio in both languages",
                json!({ "word": "modern", "translation": { "hu": "modern" } }),
                vec![audio(1, "modern", Hungarian), audio(2, "modern", German)],
                vec![(2, "modern")],
            ),
            (
                "audio of the text with spaces around it",
                haus,
                vec![audio(1, " Haus ", German)],
                vec![],
            ),
            (
                "no chosen example",
                json!({ "word": "Haus", "examples": [{ "de": "Das Haus ist groß." }] }),
                both(),
                vec![(2, "Haus")],
            ),
            (
                "a blank sentence",
                json!({ "word": "Haus", "examples": [{ "de": " ", "isSelected": true }] }),
                vec![audio(1, " ", German), audio(2, "Haus", German)],
                vec![(2, "Haus")],
            ),
            (
                "a blank word",
                json!({
                    "word": " ",
                    "examples": [{ "de": "Das Haus ist groß.", "isSelected": true }],
                }),
                both(),
                vec![],
            ),
            (
                "a word that is also its sentence",
                json!({ "word": "Hallo!", "examples": [{ "de": "Hallo!", "isSelected": true }] }),
                vec![audio(1, "Hallo!", German)],
                vec![(1, "Hallo!"), (1, "Hallo!")],
            ),
        ];
        for (name, data, audio, back) in cases {
            let expected = SpokenSides {
                front: vec![],
                back: back
                    .into_iter()
                    .map(|(id, text)| SpokenText {
                        id: Uuid::from_u128(id),
                        text: text.to_owned(),
                    })
                    .collect(),
            };
            assert_eq!(spoken(&vocabulary(data), &audio), expected, "{name}");
        }
    }
}
