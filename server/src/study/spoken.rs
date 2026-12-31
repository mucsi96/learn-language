//! What is read aloud of a card while it is studied, and with which audio.

use serde::Serialize;
use uuid::Uuid;

use super::store::{CardContent, StoredExample, VocabularyData};
use crate::cards::audio::ChosenAudio;
use crate::cards::without_gaps;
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
        // Only on the back, since it gives the words of the gaps away.
        CardContent::Grammar(data) => chosen_sentence(&data.examples)
            .map(without_gaps)
            .into_iter()
            .collect(),
        CardContent::Simple(_) | CardContent::Speech(_) => Vec::new(),
    };
    SpokenSides {
        front: Vec::new(),
        back: back
            .into_iter()
            .filter(|text| !is_blank(text))
            .filter_map(|text| read_in(Language::German, text, audio))
            .collect(),
    }
}

/// The German word and then the German sentence of the chosen example, or
/// nothing without the word.
fn german_texts(data: &VocabularyData) -> Vec<String> {
    if is_blank(&data.word) {
        return Vec::new();
    }
    [data.word.as_str()]
        .into_iter()
        .chain(chosen_sentence(&data.examples))
        .map(str::to_owned)
        .collect()
}

/// The German sentence of the chosen one of `examples`, if there is one.
fn chosen_sentence(examples: &[StoredExample]) -> Option<&str> {
    examples
        .iter()
        .find(|example| example.is_selected)
        .map(|example| example.de.as_str())
}

fn is_blank(text: &str) -> bool {
    text.trim().is_empty()
}

/// The `text` with the newest `audio` that reads exactly it in `language`, if
/// there is one.
fn read_in(language: Language, text: String, audio: &[ChosenAudio]) -> Option<SpokenText> {
    audio
        .iter()
        .find(|audio| audio.text == text && audio.language == language.as_str())
        .map(|audio| SpokenText { id: audio.id, text })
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

    fn grammar(data: Value) -> CardContent {
        CardContent::Grammar(serde_json::from_value(data).expect("a grammar card's content"))
    }

    /// Sides of which only the back is read, with these identifiers and texts.
    fn only_back(texts: Vec<(u128, &str)>) -> SpokenSides {
        SpokenSides {
            front: vec![],
            back: texts
                .into_iter()
                .map(|(id, text)| SpokenText {
                    id: Uuid::from_u128(id),
                    text: text.to_owned(),
                })
                .collect(),
        }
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
            assert_eq!(spoken(&vocabulary(data), &audio), only_back(back), "{name}");
        }
    }

    #[test]
    fn reads_the_chosen_sentence_with_its_gaps_filled_on_the_back_of_a_grammar_card() {
        use Language::{German, Hungarian};

        let cases = [
            (
                "audio for every text",
                json!({
                    "examples": [
                        { "de": "Er [kommt] heute." },
                        {
                            "de": "Ich [habe] Pizza [gegessen].",
                            "translation": { "hu": "Pizzát ettem." },
                            "isSelected": true,
                        },
                    ],
                    "grammarTopic": "Perfekt",
                    "hint": "essen",
                }),
                vec![
                    audio(1, "Er kommt heute.", German),
                    audio(2, "Pizzát ettem.", Hungarian),
                    audio(3, "Perfekt", German),
                    audio(4, "essen", German),
                    audio(5, "Ich habe Pizza gegessen.", German),
                ],
                vec![(5, "Ich habe Pizza gegessen.")],
            ),
            (
                "audio of the sentence with its brackets",
                json!({ "examples": [{ "de": "Der [Hund] läuft.", "isSelected": true }] }),
                vec![audio(1, "Der [Hund] läuft.", German)],
                vec![],
            ),
            (
                "no chosen sentence",
                json!({ "examples": [{ "de": "Der [Hund] läuft." }] }),
                vec![audio(1, "Der Hund läuft.", German)],
                vec![],
            ),
            (
                "a gap holding only a space",
                json!({ "examples": [{ "de": "[ ]", "isSelected": true }] }),
                vec![audio(1, " ", German)],
                vec![],
            ),
        ];
        for (name, data, audio, back) in cases {
            assert_eq!(spoken(&grammar(data), &audio), only_back(back), "{name}");
        }
    }

    #[test]
    fn reads_nothing_of_a_simple_card() {
        let content = CardContent::Simple(
            serde_json::from_value(json!({
                "frontText": "What is a Pod?",
                "backText": "The smallest deployable unit.",
            }))
            .expect("a simple card's content"),
        );
        let audio = [
            audio(1, "What is a Pod?", Language::German),
            audio(2, "The smallest deployable unit.", Language::German),
        ];

        assert_eq!(spoken(&content, &audio), only_back(vec![]));
    }
}
