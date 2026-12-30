//! Which texts of a card need audio, and what a card is called.

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::cards::gaps::without_gaps;
use crate::cards::{SpeakerGender, given};
use crate::sources::CardType;
use crate::voices::{Gender, Language};

/// A text of a card to be read aloud, as it is stored except for the brackets of
/// a grammar sentence's gaps.
#[derive(Debug, PartialEq, Serialize)]
pub struct CardText {
    pub text: String,
    pub language: Language,
    /// The sentence that shows how a word is pronounced; none for a sentence.
    pub context: Option<String>,
    /// The gender of the voice that has to read it: that of the noted speaker of
    /// a sentence. None when any voice may, as for a word and its translation.
    pub speaker: Option<Gender>,
}

/// The texts of a card with the stored content `data` that need audio. A blank
/// text needs none, and one that is on the card twice in a language, such as a
/// word that is also its sentence, is read once. Without `front_audio` the
/// Hungarian texts, which are on the front of cards, need none either.
pub fn needed(card_type: CardType, data: &Value, front_audio: bool) -> Vec<CardText> {
    let spoken_sentence;
    let texts = match card_type {
        CardType::Vocabulary => vocabulary_texts(data),
        CardType::Speech => sentence_texts(data),
        CardType::Grammar => {
            spoken_sentence = spoken_grammar_sentence(data);
            vec![StoredText {
                text: spoken_sentence.as_deref(),
                language: Language::German,
                context: None,
                speaker: speaker(&data["examples"][0]),
            }]
        }
        CardType::Simple => Vec::new(),
    };
    let mut needed: Vec<CardText> = Vec::new();
    for stored in texts {
        let Some(text) = stored.text else { continue };
        let language = stored.language;
        if language == Language::Hungarian && !front_audio {
            continue;
        }
        if !needed
            .iter()
            .any(|earlier| earlier.text == text && earlier.language == language)
        {
            needed.push(CardText {
                text: text.to_owned(),
                language,
                context: stored.context.map(str::to_owned),
                speaker: stored.speaker,
            });
        }
    }
    needed
}

/// A text a card may have, with what a `CardText` tells about it.
struct StoredText<'a> {
    text: Option<&'a str>,
    language: Language,
    context: Option<&'a str>,
    speaker: Option<Gender>,
}

/// The gender of the voice that fits the noted speaker of a stored `example`,
/// if there is one.
fn speaker(example: &Value) -> Option<Gender> {
    match SpeakerGender::deserialize(&example["speakerGender"]).ok()? {
        SpeakerGender::Male => Some(Gender::Male),
        SpeakerGender::Female => Some(Gender::Female),
    }
}

/// The German word, its Hungarian translation, and the German and the Hungarian
/// sentence of the chosen example. Only the sentences are said by its speaker.
fn vocabulary_texts(data: &Value) -> Vec<StoredText<'_>> {
    let chosen = data["examples"]
        .as_array()
        .into_iter()
        .flatten()
        .find(|example| example["isSelected"] == true)
        .unwrap_or(&Value::Null);
    let german_sentence = given(&chosen["de"]);
    let hungarian_sentence = given(&chosen["translation"]["hu"]);
    let speaker = speaker(chosen);
    vec![
        StoredText {
            text: given(&data["word"]),
            language: Language::German,
            context: german_sentence,
            speaker: None,
        },
        StoredText {
            text: given(&data["translation"]["hu"]),
            language: Language::Hungarian,
            context: hungarian_sentence,
            speaker: None,
        },
        StoredText {
            text: german_sentence,
            language: Language::German,
            context: None,
            speaker,
        },
        StoredText {
            text: hungarian_sentence,
            language: Language::Hungarian,
            context: None,
            speaker,
        },
    ]
}

/// The German sentence and its Hungarian translation. Of several sentences the
/// first one counts, whichever is chosen.
fn sentence_texts(data: &Value) -> Vec<StoredText<'_>> {
    let sentence = &data["examples"][0];
    let speaker = speaker(sentence);
    vec![
        StoredText {
            text: given(&sentence["de"]),
            language: Language::German,
            context: None,
            speaker,
        },
        StoredText {
            text: given(&sentence["translation"]["hu"]),
            language: Language::Hungarian,
            context: None,
            speaker,
        },
    ]
}

/// The first German sentence with the words of its gaps in place, unless that
/// leaves only white space.
fn spoken_grammar_sentence(data: &Value) -> Option<String> {
    given(&data["examples"][0]["de"])
        .map(without_gaps)
        .filter(|sentence| !sentence.trim().is_empty())
}

/// What the learner knows a card with the stored content `data` by: its German
/// word, or its first German sentence, with the brackets of its gaps. None when
/// it is missing or blank.
pub fn name(card_type: CardType, data: &Value) -> Option<&str> {
    match card_type {
        CardType::Vocabulary => given(&data["word"]),
        CardType::Speech | CardType::Grammar => given(&data["examples"][0]["de"]),
        CardType::Simple => None,
    }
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
            speaker: None,
        }
    }

    fn hungarian(text: &str, context: Option<&str>) -> CardText {
        CardText {
            language: Language::Hungarian,
            ..german(text, context)
        }
    }

    fn said_by(speaker: Gender, text: CardText) -> CardText {
        CardText {
            speaker: Some(speaker),
            ..text
        }
    }

    #[test]
    fn a_vocabulary_card_needs_its_word_and_chosen_example_in_both_languages() {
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
                "a female speaker of the chosen example",
                json!({
                    "word": "Mutter",
                    "translation": { "hu": "anya" },
                    "examples": [{
                        "de": "Ich bin Mutter.",
                        "translation": { "hu": "Anya vagyok." },
                        "speakerGender": "FEMALE",
                        "isSelected": true,
                    }],
                }),
                vec![
                    german("Mutter", Some("Ich bin Mutter.")),
                    hungarian("anya", Some("Anya vagyok.")),
                    said_by(Gender::Female, german("Ich bin Mutter.", None)),
                    said_by(Gender::Female, hungarian("Anya vagyok.", None)),
                ],
            ),
            (
                "a speaker only of another example",
                json!({
                    "word": "sein",
                    "examples": [
                        { "de": "Ich bin Mutter.", "speakerGender": "FEMALE" },
                        { "de": "Ich bin müde.", "isSelected": true },
                    ],
                }),
                vec![
                    german("sein", Some("Ich bin müde.")),
                    german("Ich bin müde.", None),
                ],
            ),
            (
                "a word that is also its sentence, with a speaker",
                json!({
                    "word": "Hallo!",
                    "examples": [{ "de": "Hallo!", "speakerGender": "MALE", "isSelected": true }],
                }),
                vec![german("Hallo!", Some("Hallo!"))],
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
            assert_eq!(
                needed(CardType::Vocabulary, &data, true),
                expected,
                "{name}"
            );
        }
    }

    #[test]
    fn a_sentence_card_needs_its_first_sentence_in_both_languages() {
        let cases = [
            (
                "only German and Hungarian",
                json!({
                    "examples": [{
                        "de": "Guten Abend!",
                        "translation": { "hu": "Jó estét!", "en": "Good evening!", "ch": "Guete Abig!" },
                        "isSelected": true,
                    }],
                }),
                vec![german("Guten Abend!", None), hungarian("Jó estét!", None)],
            ),
            (
                "several sentences",
                json!({
                    "examples": [
                        { "de": "Guten Morgen!", "translation": { "hu": "Jó reggelt!" } },
                        { "de": "Guten Abend!", "translation": { "hu": "Jó estét!" }, "isSelected": true },
                    ],
                }),
                vec![
                    german("Guten Morgen!", None),
                    hungarian("Jó reggelt!", None),
                ],
            ),
            (
                "no translation",
                json!({ "examples": [{ "de": "Guten Abend!" }] }),
                vec![german("Guten Abend!", None)],
            ),
            (
                "null and blank texts",
                json!({ "examples": [{ "de": " \n", "translation": { "hu": null } }] }),
                vec![],
            ),
            (
                "a blank sentence before another",
                json!({ "examples": [{ "de": " " }, { "de": "Guten Abend!" }] }),
                vec![],
            ),
            (
                "the same sentence in both languages",
                json!({ "examples": [{ "de": "Taxi!", "translation": { "hu": "Taxi!" } }] }),
                vec![german("Taxi!", None), hungarian("Taxi!", None)],
            ),
            (
                "a female speaker",
                json!({
                    "examples": [{
                        "de": "Ich bin Mutter.",
                        "translation": { "hu": "Anya vagyok." },
                        "speakerGender": "FEMALE",
                    }],
                }),
                vec![
                    said_by(Gender::Female, german("Ich bin Mutter.", None)),
                    said_by(Gender::Female, hungarian("Anya vagyok.", None)),
                ],
            ),
            (
                "a speaker only of another sentence",
                json!({
                    "examples": [
                        { "de": "Guten Morgen!" },
                        { "de": "Ich bin Vater.", "speakerGender": "MALE", "isSelected": true },
                    ],
                }),
                vec![german("Guten Morgen!", None)],
            ),
            (
                "a speaker that is neither male nor female",
                json!({ "examples": [{ "de": "Guten Morgen!", "speakerGender": "UNCLEAR" }] }),
                vec![german("Guten Morgen!", None)],
            ),
            ("no sentences", json!({ "examples": [] }), vec![]),
            ("no content", json!({}), vec![]),
        ];
        for (name, data, expected) in cases {
            assert_eq!(needed(CardType::Speech, &data, true), expected, "{name}");
        }
    }

    #[test]
    fn a_grammar_card_needs_only_its_first_german_sentence_without_the_brackets() {
        let cases = [
            (
                "several gaps, a translation, a hint and a topic",
                json!({
                    "examples": [{
                        "de": "Ich [habe] Pizza [gegessen].",
                        "translation": { "hu": "Pizzát ettem." },
                        "isSelected": true,
                    }],
                    "hint": "essen",
                    "grammarTopic": "Perfekt",
                }),
                vec![german("Ich habe Pizza gegessen.", None)],
            ),
            (
                "several sentences",
                json!({
                    "examples": [
                        { "de": "Der Hund [läuft]." },
                        { "de": "Ich [bin] müde.", "isSelected": true },
                    ],
                }),
                vec![german("Der Hund läuft.", None)],
            ),
            (
                "a blank sentence before another",
                json!({ "examples": [{ "de": " " }, { "de": "Ich [bin] müde." }] }),
                vec![],
            ),
            (
                "a male speaker",
                json!({ "examples": [{ "de": "Ich [bin] Vater.", "speakerGender": "MALE" }] }),
                vec![said_by(Gender::Male, german("Ich bin Vater.", None))],
            ),
            (
                "only a gap holding a space",
                json!({ "examples": [{ "de": "[ ]" }] }),
                vec![],
            ),
            (
                "no German sentence",
                json!({ "examples": [{ "translation": { "hu": "Pizzát ettem." } }] }),
                vec![],
            ),
            ("no content", json!({}), vec![]),
        ];
        for (name, data, expected) in cases {
            assert_eq!(needed(CardType::Grammar, &data, true), expected, "{name}");
        }
    }

    #[test]
    fn a_simple_card_needs_no_audio() {
        let data = json!({ "frontText": "What is a Pod?", "backText": "The smallest unit." });
        assert_eq!(needed(CardType::Simple, &data, true), vec![]);
        assert_eq!(name(CardType::Simple, &data), None);
    }

    #[test]
    fn needs_only_the_german_texts_without_front_audio() {
        let cases = [
            (
                CardType::Vocabulary,
                json!({
                    "word": "verstehen",
                    "translation": { "hu": "érteni" },
                    "examples": [{
                        "de": "Ich verstehe Deutsch.",
                        "translation": { "hu": "Értem a németet." },
                        "isSelected": true,
                    }],
                }),
                vec![
                    german("verstehen", Some("Ich verstehe Deutsch.")),
                    german("Ich verstehe Deutsch.", None),
                ],
            ),
            (
                CardType::Speech,
                json!({
                    "examples": [{ "de": "Guten Abend!", "translation": { "hu": "Jó estét!" } }],
                }),
                vec![german("Guten Abend!", None)],
            ),
            (
                CardType::Grammar,
                json!({ "examples": [{ "de": "Der Hund [läuft] schnell." }] }),
                vec![german("Der Hund läuft schnell.", None)],
            ),
            (
                CardType::Simple,
                json!({ "frontText": "What is a Pod?", "backText": "The smallest unit." }),
                vec![],
            ),
        ];
        for (card_type, data, expected) in cases {
            assert_eq!(needed(card_type, &data, false), expected, "{data}");
        }
    }

    #[test]
    fn names_a_card_by_its_german_word_or_first_sentence() {
        let word_and_sentence = json!({
            "word": "Haus",
            "examples": [{ "de": "Das Haus ist groß." }],
        });
        let several = json!({
            "examples": [{ "de": "Guten Morgen!" }, { "de": "Guten Abend!", "isSelected": true }],
        });
        let gap = json!({ "examples": [{ "de": "Der Hund [läuft] schnell." }] });
        let blank = json!({ "word": " ", "examples": [{ "de": " " }, { "de": "Guten Abend!" }] });
        let cases = [
            (CardType::Vocabulary, &word_and_sentence, Some("Haus")),
            (CardType::Vocabulary, &several, None),
            (CardType::Vocabulary, &blank, None),
            (CardType::Speech, &several, Some("Guten Morgen!")),
            (CardType::Speech, &blank, None),
            (CardType::Speech, &Value::Null, None),
            (CardType::Grammar, &gap, Some("Der Hund [läuft] schnell.")),
            (CardType::Grammar, &several, Some("Guten Morgen!")),
            (CardType::Grammar, &blank, None),
        ];
        for (card_type, data, expected) in cases {
            assert_eq!(name(card_type, data), expected, "{data}");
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
