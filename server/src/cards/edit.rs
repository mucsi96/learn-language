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

/// An example of a vocabulary card as stored.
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
            t if t == CardType::Speech.as_str() => Self::Speech { id, source_id },
            t if t == CardType::Grammar.as_str() => Self::Grammar { id, source_id },
            _ => return Err(ContentError::UnknownType(card_type.to_owned())),
        })
    }
}
