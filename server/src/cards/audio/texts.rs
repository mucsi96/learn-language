//! Which texts of a vocabulary card need audio.

use serde::Serialize;
use serde_json::Value;

use crate::cards::given;
use crate::voices::Language;

/// A text of a card to be read aloud, exactly as it is stored.
#[derive(Debug, PartialEq, Serialize)]
pub struct CardText {
    pub text: String,
    pub language: Language,
    /// The sentence that shows how a word is pronounced; none for a sentence.
    pub context: Option<String>,
}

/// The texts of a vocabulary card with the stored content `data` that need
/// audio: its German word, its Hungarian translation, and the German and the
/// Hungarian sentence of its chosen example. A blank text needs none, and a
/// text that is both word and sentence is read once.
pub fn needed(data: &Value) -> Vec<CardText> {
    let chosen = data["examples"]
        .as_array()
        .into_iter()
        .flatten()
        .find(|example| example["isSelected"] == true)
        .unwrap_or(&Value::Null);
    let german_sentence = given(&chosen["de"]);
    let hungarian_sentence = given(&chosen["translation"]["hu"]);
    let texts = [
        (given(&data["word"]), Language::German, german_sentence),
        (
            given(&data["translation"]["hu"]),
            Language::Hungarian,
            hungarian_sentence,
        ),
        (german_sentence, Language::German, None),
        (hungarian_sentence, Language::Hungarian, None),
    ];
    let mut needed: Vec<CardText> = Vec::new();
    for (text, language, context) in texts {
        let Some(text) = text else { continue };
        if !needed
            .iter()
            .any(|earlier| earlier.text == text && earlier.language == language)
        {
            needed.push(CardText {
                text: text.to_owned(),
                language,
                context: context.map(str::to_owned),
            });
        }
    }
    needed
}

/// Those of the `needed` texts that none of the card's audio reads, given the
/// `existing_texts` it reads. Its language does not matter: a text has its
/// audio when it was read in either.
pub fn missing(needed: Vec<CardText>, existing_texts: &[String]) -> Vec<CardText> {
    needed
        .into_iter()
        .filter(|needed| !existing_texts.contains(&needed.text))
        .collect()
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;

    fn german(text: &str, context: Option<&str>) -> CardText {
        CardText {
            text: text.to_owned(),
            language: Language::German,
            context: context.map(str::to_owned),
        }
    }

    fn hungarian(text: &str, context: Option<&str>) -> CardText {
        CardText {
            language: Language::Hungarian,
            ..german(text, context)
        }
    }

    #[test]
    fn needs_the_word_and_the_chosen_example_in_both_languages() {
        let cases = [
            (
                "only the chosen example",
                json!({
                    "word": "Haus",
                    "forms": ["Häuser"],
                    "translation": { "hu": "ház", "en": "house", "ch": "Huus" },
                    "examples": [
                        { "de": "Wir kaufen ein Haus.", "translation": { "hu": "Házat veszünk." } },
                        {
                            "de": "Das Haus ist groß.",
                            "translation": { "hu": "A ház nagy.", "en": "The house is big." },
                            "isSelected": true,
                        },
                    ],
                }),
                vec![
                    german("Haus", Some("Das Haus ist groß.")),
                    hungarian("ház", Some("A ház nagy.")),
                    german("Das Haus ist groß.", None),
                    hungarian("A ház nagy.", None),
                ],
            ),
            (
                "no chosen example",
                json!({
                    "word": "Haus",
                    "translation": { "hu": "ház" },
                    "examples": [{ "de": "Das Haus ist groß.", "isSelected": false }],
                }),
                vec![german("Haus", None), hungarian("ház", None)],
            ),
            (
                "null and blank texts",
                json!({
                    "word": "Haus",
                    "translation": { "hu": null },
                    "examples": [{ "de": " \n", "translation": { "hu": null }, "isSelected": true }],
                }),
                vec![german("Haus", None)],
            ),
            (
                "no word",
                json!({
                    "translation": { "hu": "ház" },
                    "examples": [{ "de": "Das Haus ist groß.", "isSelected": true }],
                }),
                vec![hungarian("ház", None), german("Das Haus ist groß.", None)],
            ),
            (
                "a word that is also its sentence",
                json!({
                    "word": "Hallo!",
                    "translation": { "hu": "Szia!" },
                    "examples": [
                        { "de": "Hallo!", "translation": { "hu": "Szervusz!" }, "isSelected": true },
                    ],
                }),
                vec![
                    german("Hallo!", Some("Hallo!")),
                    hungarian("Szia!", Some("Szervusz!")),
                    hungarian("Szervusz!", None),
                ],
            ),
            (
                "the same text in both languages",
                json!({ "word": "modern", "translation": { "hu": "modern" } }),
                vec![german("modern", None), hungarian("modern", None)],
            ),
            (
                "spaces around a text",
                json!({ "word": " Haus " }),
                vec![german(" Haus ", None)],
            ),
            ("no content", json!({}), vec![]),
        ];
        for (name, data, expected) in cases {
            assert_eq!(needed(&data), expected, "{name}");
        }
    }

    #[test]
    fn misses_the_texts_that_no_audio_reads_exactly() {
        let cases = [
            (
                "no audio",
                vec![],
                vec![german("modern", None), hungarian("modern", None)],
            ),
            ("audio in one of the languages", vec!["modern"], vec![]),
            (
                "audio of the text with spaces around it",
                vec![" modern "],
                vec![german("modern", None), hungarian("modern", None)],
            ),
        ];
        for (name, existing, expected) in cases {
            let needed = vec![german("modern", None), hungarian("modern", None)];
            let existing: Vec<_> = existing.into_iter().map(str::to_owned).collect();
            assert_eq!(missing(needed, &existing), expected, "{name}");
        }
    }
}
