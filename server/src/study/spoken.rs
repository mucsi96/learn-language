//! What is read aloud of a card while it is studied, and with which audio.

use serde::Serialize;
use uuid::Uuid;

use super::store::{CardContent, SentenceData, StoredExample, VocabularyData};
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
    let (front, back) = match content {
        CardContent::Vocabulary(data) => vocabulary_texts(data),
        CardContent::Speech(data) => sentence_texts(data),
        // Only on the back, since it gives the words of the gaps away.
        CardContent::Grammar(data) => (
            Vec::new(),
            chosen(&data.examples)
                .map(|example| without_gaps(&example.de))
                .into_iter()
                .collect(),
        ),
        CardContent::Simple(_) => (Vec::new(), Vec::new()),
    };
    SpokenSides {
        front: read_in(Language::Hungarian, front, audio),
        back: read_in(Language::German, back, audio),
    }
}

/// The texts of a vocabulary card's front and back: its translation and its
/// word, each followed by the chosen example's sentence in that language.
fn vocabulary_texts(data: &VocabularyData) -> (Vec<String>, Vec<String>) {
    let example = chosen(&data.examples);
    (
        with_sentence(
            data.translation.hu.as_deref(),
            example.and_then(|example| example.translation.hu.as_deref()),
        ),
        with_sentence(Some(&data.word), example.map(|example| example.de.as_str())),
    )
}

/// The texts of a sentence card's front and back: the chosen sentence's
/// translation and the sentence itself.
fn sentence_texts(data: &SentenceData) -> (Vec<String>, Vec<String>) {
    let sentence = chosen(&data.examples);
    (
        sentence
            .and_then(|sentence| sentence.translation.hu.clone())
            .into_iter()
            .collect(),
        sentence
            .map(|sentence| sentence.de.clone())
            .into_iter()
            .collect(),
    )
}

/// The `word` and then the `sentence`, or nothing without the word.
fn with_sentence(word: Option<&str>, sentence: Option<&str>) -> Vec<String> {
    match word {
        Some(word) if !is_blank(word) => [word]
            .into_iter()
            .chain(sentence)
            .map(str::to_owned)
            .collect(),
        _ => Vec::new(),
    }
}

/// The chosen one of `examples`, if there is one.
fn chosen(examples: &[StoredExample]) -> Option<&StoredExample> {
    examples.iter().find(|example| example.is_selected)
}

fn is_blank(text: &str) -> bool {
    text.trim().is_empty()
}

/// Those of `texts` that are not blank and have audio, each with the newest
/// `audio` that reads exactly it. Audio in `language` goes before audio in the
/// other language, which only stands in for it.
fn read_in(language: Language, texts: Vec<String>, audio: &[ChosenAudio]) -> Vec<SpokenText> {
    texts
        .into_iter()
        .filter(|text| !is_blank(text))
        .filter_map(|text| {
            audio
                .iter()
                .filter(|audio| audio.text == text)
                // The first of equals, so the newest.
                .min_by_key(|audio| audio.language != language.as_str())
                .map(|audio| SpokenText { id: audio.id, text })
        })
        .collect()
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

    fn sentence(data: Value) -> CardContent {
        CardContent::Speech(serde_json::from_value(data).expect("a sentence card's content"))
    }

    /// A side read with these identifiers and texts.
    fn side(texts: Vec<(u128, &str)>) -> Vec<SpokenText> {
        texts
            .into_iter()
            .map(|(id, text)| SpokenText {
                id: Uuid::from_u128(id),
                text: text.to_owned(),
            })
            .collect()
    }

    /// Sides of which only the back is read, with these identifiers and texts.
    fn only_back(texts: Vec<(u128, &str)>) -> SpokenSides {
        SpokenSides {
            front: vec![],
            back: side(texts),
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
                "several audios, all in the other language",
                json!({ "word": "modern", "translation": { "hu": "modern" } }),
                vec![audio(1, "modern", Hungarian), audio(2, "modern", Hungarian)],
                vec![(1, "modern")],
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
            let sides = spoken(&vocabulary(data), &audio);
            assert_eq!(sides.back, side(back), "{name}");
        }
    }

    #[test]
    fn reads_the_translation_and_the_chosen_sentence_on_the_front_of_a_vocabulary_card() {
        use Language::{German, Hungarian};

        let both = || {
            vec![
                audio(1, "A ház nagy.", Hungarian),
                audio(2, "ház", Hungarian),
            ]
        };
        let sentence = json!({
            "de": "Das Haus ist groß.",
            "translation": { "hu": "A ház nagy." },
            "isSelected": true,
        });
        let cases = [
            (
                "audio for every text",
                json!({
                    "word": "Haus",
                    "translation": { "hu": "ház", "en": "house" },
                    "examples": [
                        { "de": "Wir kaufen ein Haus.", "translation": { "hu": "Házat veszünk." } },
                        sentence,
                    ],
                }),
                vec![
                    audio(1, "Házat veszünk.", Hungarian),
                    audio(2, "A ház nagy.", Hungarian),
                    audio(3, "Das Haus ist groß.", German),
                    audio(4, "house", Hungarian),
                    audio(5, "ház", Hungarian),
                    audio(6, "Haus", German),
                ],
                vec![(5, "ház"), (2, "A ház nagy.")],
            ),
            (
                "audio only for the sentence",
                json!({ "word": "Haus", "translation": { "hu": "ház" }, "examples": [sentence] }),
                vec![audio(1, "A ház nagy.", Hungarian)],
                vec![(1, "A ház nagy.")],
            ),
            (
                "audio in both languages",
                json!({ "word": "modern", "translation": { "hu": "modern" } }),
                vec![audio(1, "modern", German), audio(2, "modern", Hungarian)],
                vec![(2, "modern")],
            ),
            (
                "audio of the translation only in the other language",
                json!({
                    "word": "modern",
                    "translation": { "hu": "modern" },
                    "examples": [{
                        "de": "Das ist modern.",
                        "translation": { "hu": "Ez modern." },
                        "isSelected": true,
                    }],
                }),
                vec![
                    audio(1, "Das ist modern.", German),
                    audio(2, "Ez modern.", Hungarian),
                    audio(3, "modern", German),
                ],
                vec![(3, "modern"), (2, "Ez modern.")],
            ),
            (
                "no chosen example",
                json!({
                    "word": "Haus",
                    "translation": { "hu": "ház" },
                    "examples": [{ "de": "Das Haus ist groß.", "translation": { "hu": "A ház nagy." } }],
                }),
                both(),
                vec![(2, "ház")],
            ),
            (
                "a sentence without a translation",
                json!({
                    "word": "Haus",
                    "translation": { "hu": "ház" },
                    "examples": [{ "de": "Das Haus ist groß.", "isSelected": true }],
                }),
                both(),
                vec![(2, "ház")],
            ),
            (
                "no translation",
                json!({ "word": "Haus", "examples": [sentence] }),
                both(),
                vec![],
            ),
            (
                "a blank translation",
                json!({ "word": "Haus", "translation": { "hu": " " }, "examples": [sentence] }),
                both(),
                vec![],
            ),
            (
                "a blank word",
                json!({ "word": " ", "translation": { "hu": "ház" }, "examples": [sentence] }),
                both(),
                vec![(2, "ház"), (1, "A ház nagy.")],
            ),
        ];
        for (name, data, audio, front) in cases {
            let sides = spoken(&vocabulary(data), &audio);
            assert_eq!(sides.front, side(front), "{name}");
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
                "audio only in the other language",
                json!({ "examples": [{ "de": "Der [Hund] läuft.", "isSelected": true }] }),
                vec![audio(1, "Der Hund läuft.", Hungarian)],
                vec![(1, "Der Hund läuft.")],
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
    fn reads_the_chosen_sentence_on_both_sides_of_a_sentence_card() {
        use Language::{German, Hungarian};

        let abend = json!({
            "de": "Guten Abend!",
            "translation": { "hu": "Jó estét!", "en": "Good evening!" },
        });
        let morgen = json!({
            "de": "Guten Morgen!",
            "translation": { "hu": "Jó reggelt!", "en": "Good morning!" },
            "isSelected": true,
        });
        let every_text = || {
            vec![
                audio(1, "Guten Abend!", German),
                audio(2, "Jó estét!", Hungarian),
                audio(3, "Good morning!", Hungarian),
                audio(4, "Guten Morgen!", German),
                audio(5, "Jó reggelt!", Hungarian),
            ]
        };
        let cases = [
            (
                "audio for every text",
                json!({ "examples": [abend, morgen] }),
                every_text(),
                vec![(5, "Jó reggelt!")],
                vec![(4, "Guten Morgen!")],
            ),
            (
                "no chosen sentence",
                json!({ "examples": [abend] }),
                every_text(),
                vec![],
                vec![],
            ),
            ("no sentence", json!({}), every_text(), vec![], vec![]),
            (
                "no audio",
                json!({ "examples": [morgen] }),
                vec![],
                vec![],
                vec![],
            ),
            (
                "no translation",
                json!({ "examples": [{ "de": "Guten Morgen!", "isSelected": true }] }),
                every_text(),
                vec![],
                vec![(4, "Guten Morgen!")],
            ),
            (
                "a blank German sentence",
                json!({
                    "examples": [{
                        "de": " ",
                        "translation": { "hu": "Jó reggelt!" },
                        "isSelected": true,
                    }],
                }),
                vec![audio(1, " ", German), audio(2, "Jó reggelt!", Hungarian)],
                vec![(2, "Jó reggelt!")],
                vec![],
            ),
        ];
        for (name, data, audio, front, back) in cases {
            let sides = SpokenSides {
                front: side(front),
                back: side(back),
            };
            assert_eq!(spoken(&sentence(data), &audio), sides, "{name}");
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
