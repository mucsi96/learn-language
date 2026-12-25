//! A single card as the Edit Card page shows it.

use serde::{Deserialize, Serialize};

use super::{Gender, WordType};
use crate::sources::CardType;

/// A card with everything the Edit Card page shows of it, by its type.
#[derive(Serialize)]
#[serde(
    tag = "type",
    rename_all = "UPPERCASE",
    rename_all_fields = "camelCase"
)]
pub enum CardDetails {
    Vocabulary {
        id: String,
        source_id: String,
        #[serde(flatten)]
        content: VocabularyDetails,
    },
    Simple {
        id: String,
        source_id: String,
    },
    Speech {
        id: String,
        source_id: String,
        sentence: SentenceDetails,
    },
    Grammar {
        id: String,
        source_id: String,
    },
}

/// A vocabulary card's word, its translations, word type, gender, forms and
/// examples.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VocabularyDetails {
    /// The German word.
    word: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    word_type: Option<WordType>,
    #[serde(skip_serializing_if = "Option::is_none")]
    gender: Option<Gender>,
    forms: Vec<String>,
    translation: Translations,
    examples: Vec<ExampleDetails>,
}

/// An example sentence, whether the card shows it while studying, and every
/// picture it has.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ExampleDetails {
    /// The German sentence.
    de: String,
    translation: Translations,
    is_selected: bool,
    picture_ids: Vec<String>,
}

/// The sentence a sentence card shows: the German sentence, its Hungarian and
/// English translations, and every picture it has.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SentenceDetails {
    /// The German sentence.
    de: String,
    /// Never holds a Swiss German translation: the page does not show one.
    translation: Translations,
    picture_ids: Vec<String>,
}

/// A German text's translations by language code: Hungarian, English and
/// Swiss German. Only those given are stored and sent.
#[derive(Default, Deserialize, Serialize)]
struct Translations {
    #[serde(skip_serializing_if = "Option::is_none")]
    hu: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    en: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    ch: Option<String>,
}

/// A vocabulary card's content as stored in `data`.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct StoredVocabulary {
    word: String,
    word_type: Option<WordType>,
    gender: Option<Gender>,
    #[serde(default)]
    forms: Vec<String>,
    #[serde(default)]
    translation: Translations,
    #[serde(default)]
    examples: Vec<StoredExample>,
}

/// A sentence card's content as stored in `data`.
#[derive(Deserialize)]
struct StoredSentenceCard {
    #[serde(default)]
    examples: Vec<StoredExample>,
}

impl TryFrom<StoredSentenceCard> for SentenceDetails {
    type Error = ContentError;

    /// The sentence shown: the first chosen example, else the first one.
    fn try_from(stored: StoredSentenceCard) -> Result<Self, Self::Error> {
        let mut examples = stored.examples;
        let shown = examples
            .iter()
            .position(|example| example.is_selected)
            .unwrap_or(0);
        if shown >= examples.len() {
            return Err(ContentError::NoSentence);
        }
        let example = examples.swap_remove(shown);
        Ok(Self {
            de: example.de,
            translation: Translations {
                ch: None,
                ..example.translation
            },
            picture_ids: example.images.into_iter().map(|image| image.id).collect(),
        })
    }
}

/// An example of a card as stored.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct StoredExample {
    de: String,
    #[serde(default)]
    translation: Translations,
    #[serde(default)]
    is_selected: bool,
    #[serde(default)]
    images: Vec<StoredImage>,
}

/// A picture of an example as stored: a reference to it in `example_images`.
#[derive(Deserialize)]
struct StoredImage {
    id: String,
}

impl From<StoredVocabulary> for VocabularyDetails {
    fn from(stored: StoredVocabulary) -> Self {
        Self {
            word: stored.word,
            word_type: stored.word_type,
            gender: stored.gender,
            forms: stored.forms,
            translation: stored.translation,
            examples: stored
                .examples
                .into_iter()
                .map(|example| ExampleDetails {
                    de: example.de,
                    translation: example.translation,
                    is_selected: example.is_selected,
                    picture_ids: example.images.into_iter().map(|image| image.id).collect(),
                })
                .collect(),
        }
    }
}

/// The stored content does not match the card's type, or the type is none a
/// card can have.
#[derive(Debug, thiserror::Error)]
pub enum ContentError {
    #[error("stored card content is unreadable: {0}")]
    Unreadable(#[from] serde_json::Error),
    #[error("unknown card type {0}")]
    UnknownType(String),
    #[error("a sentence card has no sentence")]
    NoSentence,
}

impl CardDetails {
    /// The card `id` of `source_id` from its stored type and content.
    pub fn new(
        id: String,
        source_id: String,
        card_type: &str,
        data: serde_json::Value,
    ) -> Result<Self, ContentError> {
        Ok(match card_type {
            t if t == CardType::Vocabulary.as_str() => Self::Vocabulary {
                id,
                source_id,
                content: serde_json::from_value::<StoredVocabulary>(data)?.into(),
            },
            t if t == CardType::Simple.as_str() => Self::Simple { id, source_id },
            t if t == CardType::Speech.as_str() => Self::Speech {
                id,
                source_id,
                sentence: serde_json::from_value::<StoredSentenceCard>(data)?.try_into()?,
            },
            t if t == CardType::Grammar.as_str() => Self::Grammar { id, source_id },
            _ => return Err(ContentError::UnknownType(card_type.to_owned())),
        })
    }
}

/// A vocabulary card as the learner saves it from the Edit Card page: its
/// word, translations, word type, gender, forms and examples, the examples in
/// the stored order. Blank translations are left out.
#[derive(Deserialize)]
#[serde(try_from = "CardEditInput")]
pub struct VocabularyEdit {
    /// The German word, never blank.
    word: String,
    word_type: Option<WordType>,
    gender: Option<Gender>,
    forms: Vec<String>,
    translation: Translations,
    examples: Vec<ExampleEdit>,
}

/// An example as saved: its sentence, translations and whether the card shows
/// it while studying.
struct ExampleEdit {
    de: String,
    translation: Translations,
    is_selected: bool,
}

/// What the Edit Card page sends: a vocabulary card's fields and nothing else.
#[derive(Deserialize)]
#[serde(
    tag = "type",
    rename_all = "UPPERCASE",
    rename_all_fields = "camelCase",
    deny_unknown_fields
)]
enum CardEditInput {
    Vocabulary {
        word: String,
        word_type: Option<WordType>,
        gender: Option<Gender>,
        forms: Vec<String>,
        translation: TranslationsInput,
        examples: Vec<ExampleEditInput>,
    },
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct ExampleEditInput {
    de: String,
    translation: TranslationsInput,
    is_selected: bool,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct TranslationsInput {
    hu: Option<String>,
    en: Option<String>,
    ch: Option<String>,
}

/// The text, or none when it is blank.
fn given(text: Option<String>) -> Option<String> {
    text.filter(|text| !text.trim().is_empty())
}

impl From<TranslationsInput> for Translations {
    fn from(input: TranslationsInput) -> Self {
        Self {
            hu: given(input.hu),
            en: given(input.en),
            ch: given(input.ch),
        }
    }
}

impl TryFrom<CardEditInput> for VocabularyEdit {
    type Error = &'static str;

    fn try_from(input: CardEditInput) -> Result<Self, Self::Error> {
        let CardEditInput::Vocabulary {
            word,
            word_type,
            gender,
            forms,
            translation,
            examples,
        } = input;
        if word.trim().is_empty() {
            return Err("a vocabulary card needs a word");
        }
        if examples
            .iter()
            .filter(|example| example.is_selected)
            .count()
            > 1
        {
            return Err("a card shows at most one example while studying");
        }
        Ok(Self {
            word,
            word_type,
            gender,
            forms,
            translation: translation.into(),
            examples: examples
                .into_iter()
                .map(|example| ExampleEdit {
                    de: example.de,
                    translation: example.translation.into(),
                    is_selected: example.is_selected,
                })
                .collect(),
        })
    }
}

/// Why an edit cannot be applied to a stored card.
#[derive(Debug, PartialEq, thiserror::Error)]
pub enum EditError {
    /// The page shows the card's examples, so an edit has exactly as many.
    #[error("the card has {stored} examples, the edit {edited}")]
    ExampleCount { stored: usize, edited: usize },
    #[error("stored vocabulary content is not an object with a list of example objects")]
    Unreadable,
}

/// The stored vocabulary content `stored` with `edit` applied: the word,
/// word type, gender, forms and translations replaced, and each example's
/// sentence, translations and choice replaced while it keeps every other key
/// it has, its pictures included. Any other key of the card stays too.
pub fn apply_vocabulary_edit(
    stored: serde_json::Value,
    edit: &VocabularyEdit,
) -> Result<serde_json::Value, EditError> {
    use serde_json::{Value, json};

    let Value::Object(mut data) = stored else {
        return Err(EditError::Unreadable);
    };
    let stored_examples = match data.remove("examples") {
        None => Vec::new(),
        Some(Value::Array(examples)) => examples,
        Some(_) => return Err(EditError::Unreadable),
    };
    if stored_examples.len() != edit.examples.len() {
        return Err(EditError::ExampleCount {
            stored: stored_examples.len(),
            edited: edit.examples.len(),
        });
    }
    let examples = stored_examples
        .into_iter()
        .zip(&edit.examples)
        .map(|(stored, edited)| {
            let Value::Object(mut example) = stored else {
                return Err(EditError::Unreadable);
            };
            example.insert("de".into(), json!(edited.de));
            example.insert("translation".into(), json!(edited.translation));
            example.insert("isSelected".into(), json!(edited.is_selected));
            Ok(Value::Object(example))
        })
        .collect::<Result<Vec<_>, _>>()?;

    data.insert("word".into(), json!(edit.word));
    match &edit.word_type {
        Some(word_type) => data.insert("wordType".into(), json!(word_type)),
        None => data.remove("wordType"),
    };
    match &edit.gender {
        Some(gender) => data.insert("gender".into(), json!(gender)),
        None => data.remove("gender"),
    };
    data.insert("forms".into(), json!(edit.forms));
    data.insert("translation".into(), json!(edit.translation));
    data.insert("examples".into(), Value::Array(examples));
    Ok(Value::Object(data))
}

#[cfg(test)]
mod tests {
    use serde_json::{Value, json};

    use super::*;

    fn edit(body: Value) -> VocabularyEdit {
        serde_json::from_value(body).expect("a valid edit")
    }

    /// An edit of a card with the given examples, everything else fixed.
    fn edit_with_examples(examples: Value) -> VocabularyEdit {
        edit(json!({
            "type": "VOCABULARY",
            "word": "abfahren",
            "wordType": "VERB",
            "forms": ["fährt ab"],
            "translation": { "hu": "elindulni" },
            "examples": examples,
        }))
    }

    #[test]
    fn applies_edits_to_stored_content() {
        let cases = [
            (
                "keeps each example's pictures and unknown keys",
                json!({
                    "word": "abfahren",
                    "forms": [],
                    "translation": { "hu": "elhagyni" },
                    "examples": [
                        { "de": "Wir fahren ab.", "translation": {}, "images": [{ "id": "p1", "isFavorite": true }], "note": 1 },
                        { "de": "Fährt er ab?", "translation": {}, "isSelected": true, "images": [{ "id": "p2" }] },
                    ],
                }),
                edit_with_examples(json!([
                    { "de": "Wir fahren um eins ab.", "translation": { "hu": "Egykor indulunk." }, "isSelected": false },
                    { "de": "Fährt er ab?", "translation": {}, "isSelected": true },
                ])),
                Ok(json!({
                    "word": "abfahren",
                    "wordType": "VERB",
                    "forms": ["fährt ab"],
                    "translation": { "hu": "elindulni" },
                    "examples": [
                        { "de": "Wir fahren um eins ab.", "translation": { "hu": "Egykor indulunk." }, "isSelected": false, "images": [{ "id": "p1", "isFavorite": true }], "note": 1 },
                        { "de": "Fährt er ab?", "translation": {}, "isSelected": true, "images": [{ "id": "p2" }] },
                    ],
                })),
            ),
            (
                "moves the chosen example and keeps the card's other keys",
                json!({
                    "word": "abfahren",
                    "gender": "NEUTER",
                    "flaggedReason": "typo",
                    "examples": [
                        { "de": "A", "isSelected": true },
                        { "de": "B" },
                    ],
                }),
                edit(json!({
                    "type": "VOCABULARY",
                    "word": "abfahren",
                    "gender": "NEUTER",
                    "forms": [],
                    "translation": {},
                    "examples": [
                        { "de": "A", "translation": {}, "isSelected": false },
                        { "de": "B", "translation": {}, "isSelected": true },
                    ],
                })),
                Ok(json!({
                    "word": "abfahren",
                    "gender": "NEUTER",
                    "flaggedReason": "typo",
                    "forms": [],
                    "translation": {},
                    "examples": [
                        { "de": "A", "translation": {}, "isSelected": false },
                        { "de": "B", "translation": {}, "isSelected": true },
                    ],
                })),
            ),
            (
                "drops blank translations and a cleared word type",
                json!({
                    "word": "lernen",
                    "wordType": "VERB",
                    "translation": { "hu": "tanulni", "en": "to learn" },
                    "examples": [{ "de": "Ich lerne.", "translation": { "hu": "Tanulok." } }],
                }),
                edit(json!({
                    "type": "VOCABULARY",
                    "word": "lernen",
                    "forms": [],
                    "translation": { "hu": "tanulni", "en": "  ", "ch": "" },
                    "examples": [{ "de": "Ich lerne.", "translation": { "hu": "" }, "isSelected": false }],
                })),
                Ok(json!({
                    "word": "lernen",
                    "forms": [],
                    "translation": { "hu": "tanulni" },
                    "examples": [{ "de": "Ich lerne.", "translation": {}, "isSelected": false }],
                })),
            ),
            (
                "refuses an edit with fewer examples than stored",
                json!({ "word": "lernen", "examples": [{ "de": "A" }, { "de": "B" }] }),
                edit_with_examples(json!([{ "de": "A", "translation": {}, "isSelected": false }])),
                Err(EditError::ExampleCount {
                    stored: 2,
                    edited: 1,
                }),
            ),
            (
                "refuses content that is not an object",
                json!("lernen"),
                edit_with_examples(json!([])),
                Err(EditError::Unreadable),
            ),
        ];
        for (name, stored, edit, expected) in cases {
            assert_eq!(apply_vocabulary_edit(stored, &edit), expected, "{name}");
        }
    }

    #[test]
    fn shows_a_sentence_cards_sentence() {
        let sentence = |data: Value| {
            CardDetails::new("c".into(), "s".into(), "SPEECH", data)
                .map(|card| serde_json::to_value(card).expect("serializable")["sentence"].clone())
                .map_err(|error| error.to_string())
        };
        let cases = [
            (
                "the first chosen example, every picture, no Swiss German",
                json!({ "examples": [
                    { "de": "A", "translation": { "hu": "a" } },
                    { "de": "B", "translation": { "hu": "b", "en": "b", "ch": "b" }, "isSelected": true,
                      "images": [{ "id": "p1", "isFavorite": true }, { "id": "p2" }] },
                    { "de": "C", "isSelected": true },
                ] }),
                Ok(
                    json!({ "de": "B", "translation": { "hu": "b", "en": "b" }, "pictureIds": ["p1", "p2"] }),
                ),
            ),
            (
                "the first example when none is chosen",
                json!({ "examples": [{ "de": "A" }, { "de": "B" }] }),
                Ok(json!({ "de": "A", "translation": {}, "pictureIds": [] })),
            ),
            (
                "no example is unreadable",
                json!({ "examples": [] }),
                Err(ContentError::NoSentence.to_string()),
            ),
        ];
        for (name, data, expected) in cases {
            assert_eq!(sentence(data), expected, "{name}");
        }
    }

    #[test]
    fn refuses_invalid_edits() {
        let cases = [
            (
                "a blank word",
                json!({ "type": "VOCABULARY", "word": " ", "forms": [], "translation": {}, "examples": [] }),
            ),
            (
                "two chosen examples",
                json!({
                    "type": "VOCABULARY",
                    "word": "lernen",
                    "forms": [],
                    "translation": {},
                    "examples": [
                        { "de": "A", "translation": {}, "isSelected": true },
                        { "de": "B", "translation": {}, "isSelected": true },
                    ],
                }),
            ),
            (
                "another card type",
                json!({ "type": "SIMPLE", "frontText": "Q", "backText": "A" }),
            ),
            (
                "an unknown field",
                json!({ "type": "VOCABULARY", "word": "lernen", "forms": [], "translation": {}, "examples": [], "pictureIds": [] }),
            ),
        ];
        for (name, body) in cases {
            assert!(
                serde_json::from_value::<VocabularyEdit>(body).is_err(),
                "{name} is refused"
            );
        }
    }
}
