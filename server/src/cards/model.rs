//! The card model stored in `cards.data` (legacy `CardData`, `ExampleData`,
//! `ExampleImageData`, `AudioData`). Reading and writing `data` goes through
//! it, so a stored key outside the model fails as legacy's Jackson mapping does,
//! and a written card has legacy's `@JsonInclude` rules: plain fields are
//! always written (`null` when absent), `NON_DEFAULT` ones only when not empty
//! or false, `NON_NULL` ones only when present.

use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CardData {
    pub word: Option<String>,
    #[serde(rename = "type")]
    pub word_type: Option<String>,
    #[serde(skip_serializing_if = "is_none_or_empty")]
    pub gender: Option<String>,
    pub translation: Option<BTreeMap<String, Option<String>>>,
    pub forms: Option<Vec<String>>,
    pub examples: Option<Vec<Example>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub audio: Option<Vec<Audio>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub translation_model: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub classification_model: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extraction_model: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub grammar_topic: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub hint: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub front_text: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub back_text: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub topic: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub category: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Example {
    pub de: Option<String>,
    pub en: Option<String>,
    pub hu: Option<String>,
    pub ch: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub voice_gender_hint: Option<String>,
    #[serde(skip_serializing_if = "is_none_or_false")]
    pub is_selected: Option<bool>,
    pub images: Option<Vec<ExampleImage>>,
}

#[derive(Debug, Clone, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ExampleImage {
    pub id: Option<String>,
    #[serde(skip_serializing_if = "is_none_or_false")]
    pub is_favorite: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub model: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Audio {
    pub id: Option<String>,
    pub text: Option<String>,
    pub language: Option<String>,
    pub voice: Option<String>,
    pub model: Option<String>,
    #[serde(skip_serializing_if = "is_none_or_false")]
    pub selected: Option<bool>,
}

/// Jackson's `NON_DEFAULT` for a `String`: neither null nor empty.
fn is_none_or_empty(value: &Option<String>) -> bool {
    value.as_deref().is_none_or(str::is_empty)
}

/// Jackson's `NON_DEFAULT` for a `Boolean`: neither null nor false.
fn is_none_or_false(value: &Option<bool>) -> bool {
    !value.unwrap_or(false)
}

impl CardData {
    /// Reads stored `cards.data`. A key outside the model is an error.
    pub fn from_stored(data: serde_json::Value) -> serde_json::Result<Self> {
        serde_json::from_value(data)
    }
}

#[cfg(test)]
mod tests {
    use serde_json::{Value, json};

    use super::*;

    /// Reads stored data and writes it again, as the API does.
    fn written(stored: Value) -> Value {
        serde_json::to_value(CardData::from_stored(stored).unwrap()).unwrap()
    }

    #[test]
    fn absent_plain_fields_are_written_as_null() {
        assert_eq!(
            written(json!({
                "word": "lernen",
                "type": "VERB",
                "translation": {"hu": "tanulni"},
                "examples": [{"de": "x", "isSelected": false, "images": [{"id": "a", "isFavorite": false}]}]
            })),
            json!({
                "word": "lernen",
                "type": "VERB",
                "translation": {"hu": "tanulni"},
                "forms": null,
                "examples": [{"de": "x", "en": null, "hu": null, "ch": null, "images": [{"id": "a"}]}]
            })
        );
        assert_eq!(
            written(json!({})),
            json!({"word": null, "type": null, "translation": null, "forms": null, "examples": null})
        );
        assert_eq!(
            written(json!({"examples": [{}]})),
            json!({
                "word": null, "type": null, "translation": null, "forms": null,
                "examples": [{"de": null, "en": null, "hu": null, "ch": null, "images": null}]
            })
        );
    }

    #[test]
    fn optional_fields_are_written_when_set() {
        assert_eq!(
            written(json!({
                "word": "Datenbank",
                "type": "NOUN",
                "gender": "FEMININE",
                "translation": {"hu": "adatbázis"},
                "forms": [],
                "examples": [{"de": "a", "hu": "b", "isSelected": true, "images": [{"id": "i1", "isFavorite": true, "model": "gpt-image-1"}]}],
                "hint": null
            })),
            json!({
                "word": "Datenbank",
                "type": "NOUN",
                "gender": "FEMININE",
                "translation": {"hu": "adatbázis"},
                "forms": [],
                "examples": [{"de": "a", "en": null, "hu": "b", "ch": null, "isSelected": true, "images": [{"id": "i1", "isFavorite": true, "model": "gpt-image-1"}]}]
            })
        );
    }

    #[test]
    fn gender_is_written_only_when_not_empty() {
        for gender in [json!(null), json!("")] {
            let data = written(json!({"gender": gender}));
            assert!(data.get("gender").is_none(), "{gender}");
        }
        assert_eq!(written(json!({"gender": "NEUTER"}))["gender"], "NEUTER");
    }

    #[test]
    fn flags_are_written_only_when_true() {
        for flag in [json!(null), json!(false)] {
            let data = written(json!({
                "examples": [{"isSelected": flag, "images": [{"id": "a", "isFavorite": flag}]}],
                "audio": [{"id": "s", "selected": flag}]
            }));
            assert!(data["examples"][0].get("isSelected").is_none(), "{flag}");
            assert!(
                data["examples"][0]["images"][0].get("isFavorite").is_none(),
                "{flag}"
            );
            assert!(data["audio"][0].get("selected").is_none(), "{flag}");
        }
        let data = written(json!({
            "examples": [{"isSelected": true, "images": [{"id": "a", "isFavorite": true}]}],
            "audio": [{"id": "s", "selected": true}]
        }));
        assert_eq!(data["examples"][0]["isSelected"], true);
        assert_eq!(data["examples"][0]["images"][0]["isFavorite"], true);
        assert_eq!(data["audio"][0]["selected"], true);
    }

    #[test]
    fn non_null_fields_are_written_only_when_present() {
        let names = [
            "translationModel",
            "classificationModel",
            "extractionModel",
            "grammarTopic",
            "hint",
            "frontText",
            "backText",
            "topic",
            "category",
        ];
        for name in names {
            assert!(written(json!({name: null})).get(name).is_none(), "{name}");
            assert_eq!(written(json!({name: "value"}))[name], "value", "{name}");
        }
        assert!(written(json!({"audio": null})).get("audio").is_none());
        assert_eq!(written(json!({"audio": []}))["audio"], json!([]));

        let example = |value: Value| written(json!({"examples": [value]}))["examples"][0].clone();
        assert!(
            example(json!({"voiceGenderHint": null}))
                .get("voiceGenderHint")
                .is_none()
        );
        assert_eq!(
            example(json!({"voiceGenderHint": "male"}))["voiceGenderHint"],
            "male"
        );

        let image = |value: Value| example(json!({"images": [value]}))["images"][0].clone();
        assert_eq!(image(json!({})), json!({"id": null}));
        assert_eq!(
            image(json!({"id": "a", "model": "m", "description": "d"})),
            json!({"id": "a", "model": "m", "description": "d"})
        );
    }

    #[test]
    fn audio_entries_always_have_their_plain_fields() {
        assert_eq!(
            written(json!({"audio": [{"id": "s"}]}))["audio"],
            json!([{"id": "s", "text": null, "language": null, "voice": null, "model": null}])
        );
        assert_eq!(
            written(
                json!({"audio": [{"id": "s", "text": "lernen", "language": "de", "voice": "v", "model": "m"}]})
            )["audio"],
            json!([{"id": "s", "text": "lernen", "language": "de", "voice": "v", "model": "m"}])
        );
    }

    #[test]
    fn translations_keep_every_language_and_null() {
        assert_eq!(
            written(json!({"translation": {"en": "learn", "hu": "tanulni", "ch": null}}))["translation"],
            json!({"en": "learn", "hu": "tanulni", "ch": null})
        );
    }

    #[test]
    fn unknown_keys_fail_at_every_level() {
        let cases = [
            json!({"word": "lernen", "unknownKey": 1}),
            json!({"examples": [{"de": "x", "unknownKey": 1}]}),
            json!({"examples": [{"images": [{"id": "a", "unknownKey": 1}]}]}),
            json!({"audio": [{"id": "s", "unknownKey": 1}]}),
        ];
        for stored in cases {
            assert!(CardData::from_stored(stored.clone()).is_err(), "{stored}");
        }
    }
}
