//! Cards (legacy `Card` entity and `CardResponse`).

mod known;
pub mod model;
mod store;
mod update;
pub mod view;

use axum::Router;

use crate::AppState;

pub fn routes() -> Router<AppState> {
    update::routes().merge(known::routes())
}

use chrono::NaiveDateTime;
use diesel::{Queryable, Selectable};
use serde::{Deserialize, Serialize};

use crate::schema::learn_language::cards;
use crate::sources::store::SourceRow;
use crate::sources::{
    AiLanguage, CardType, LanguageLevel, SourceFormatType, SourceType, UnknownValue, parse,
    parse_card_types, parse_optional,
};
use model::CardData;

/// A `cards` row as stored: enum columns hold the legacy constant names and
/// timestamps are UTC wall-clock times.
#[derive(Debug, Clone, Queryable, Selectable)]
#[diesel(table_name = cards)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct CardRow {
    pub id: String,
    pub source_page_number: i32,
    #[diesel(column_name = type_)]
    pub card_type: String,
    pub data: serde_json::Value,
    pub readiness: String,
    pub due: NaiveDateTime,
    pub stability: f32,
    pub difficulty: f32,
    pub elapsed_days: f32,
    pub scheduled_days: f32,
    pub learning_steps: i32,
    pub reps: i32,
    pub lapses: i32,
    pub state: String,
    pub last_review: Option<NaiveDateTime>,
    pub flagged: bool,
}

/// Legacy `CardReadiness`, stored and written as its constant name.
#[derive(Debug, Clone, Copy, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum Readiness {
    Draft,
    InReview,
    Reviewed,
    Ready,
    Known,
}

/// A stored card legacy could not load either.
#[derive(Debug, thiserror::Error)]
pub enum StoredCardError {
    #[error(transparent)]
    UnknownValue(#[from] UnknownValue),
    #[error("cards.data does not match the card model: {0}")]
    Data(#[from] serde_json::Error),
}

/// The legacy `CardResponse` fields, in its order. `None` is written as
/// `null`; dates are UTC without an offset.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CardResponse {
    pub id: String,
    pub source: CardSourceResponse,
    pub source_page_number: i32,
    #[serde(rename = "type")]
    pub card_type: CardType,
    pub data: CardData,
    pub readiness: Readiness,
    pub due: NaiveDateTime,
    pub stability: f32,
    pub difficulty: f32,
    pub elapsed_days: f32,
    pub scheduled_days: f32,
    pub learning_steps: i32,
    pub reps: i32,
    pub lapses: i32,
    pub state: String,
    pub last_review: Option<NaiveDateTime>,
    pub flagged: bool,
}

/// Legacy `CardResponse.CardSourceResponse`: the stored start page, not the
/// bookmark the source list shows.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CardSourceResponse {
    pub id: String,
    pub name: Option<String>,
    pub source_type: Option<SourceType>,
    pub start_page: Option<i32>,
    pub bookmarked_page: Option<i32>,
    pub language_level: Option<LanguageLevel>,
    pub card_types: Vec<CardType>,
    pub format_type: Option<SourceFormatType>,
    pub typing_practice: bool,
    pub ai_language: AiLanguage,
}

impl CardResponse {
    /// Legacy `CardResponse.from` of a card loaded with its source.
    pub fn from_rows(card: CardRow, source: SourceRow) -> Result<Self, StoredCardError> {
        Ok(Self {
            source: CardSourceResponse::try_from(source)?,
            card_type: parse("cards.type", &card.card_type)?,
            data: CardData::from_stored(card.data)?,
            readiness: parse("cards.readiness", &card.readiness)?,
            id: card.id,
            source_page_number: card.source_page_number,
            due: card.due,
            stability: card.stability,
            difficulty: card.difficulty,
            elapsed_days: card.elapsed_days,
            scheduled_days: card.scheduled_days,
            learning_steps: card.learning_steps,
            reps: card.reps,
            lapses: card.lapses,
            state: card.state,
            last_review: card.last_review,
            flagged: card.flagged,
        })
    }
}

impl TryFrom<SourceRow> for CardSourceResponse {
    type Error = UnknownValue;

    fn try_from(row: SourceRow) -> Result<Self, UnknownValue> {
        Ok(Self {
            source_type: parse_optional("source_type", row.source_type.as_deref())?,
            language_level: parse_optional("language_level", row.language_level.as_deref())?,
            card_types: parse_card_types(&row.card_types)?,
            format_type: parse_optional("format_type", row.format_type.as_deref())?,
            ai_language: parse("ai_language", &row.ai_language)?,
            id: row.id,
            name: row.name,
            start_page: row.start_page,
            bookmarked_page: row.bookmarked_page,
            typing_practice: row.typing_practice,
        })
    }
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;

    fn source() -> SourceRow {
        SourceRow {
            id: "probe-src".to_owned(),
            name: Some("Probe".to_owned()),
            source_type: Some("PDF".to_owned()),
            collection_path: None,
            card_types: "VOCABULARY".to_owned(),
            start_page: Some(1),
            bookmarked_page: None,
            language_level: None,
            format_type: None,
            card_limit: None,
            new_card_limit: None,
            new_card_introduction: "DIRECT".to_owned(),
            typing_practice: false,
            ai_language: "HUNGARIAN".to_owned(),
            learning_partner_id: None,
            group_id: None,
        }
    }

    fn card() -> CardRow {
        CardRow {
            id: "probe-f04".to_owned(),
            source_page_number: 1,
            card_type: "VOCABULARY".to_owned(),
            data: json!({
                "word": "lernen",
                "type": "VERB",
                "translation": {"hu": "tanulni"},
                "examples": [{"de": "x", "isSelected": false, "images": [{"id": "a", "isFavorite": false}]}]
            }),
            readiness: "READY".to_owned(),
            due: "2026-12-22T14:07:31.216789".parse().unwrap(),
            stability: 0.0,
            difficulty: 0.0,
            elapsed_days: 0.0,
            scheduled_days: 0.0,
            learning_steps: 0,
            reps: 0,
            lapses: 0,
            state: "NEW".to_owned(),
            last_review: None,
            flagged: false,
        }
    }

    fn json(card: CardRow, source: SourceRow) -> serde_json::Value {
        serde_json::to_value(CardResponse::from_rows(card, source).unwrap()).unwrap()
    }

    #[test]
    fn writes_every_field_in_the_legacy_format() {
        assert_eq!(
            serde_json::to_string(&CardResponse::from_rows(card(), source()).unwrap()).unwrap(),
            r#"{"id":"probe-f04","source":{"id":"probe-src","name":"Probe","sourceType":"pdf","startPage":1,"bookmarkedPage":null,"languageLevel":null,"cardTypes":["vocabulary"],"formatType":null,"typingPractice":false,"aiLanguage":"hungarian"},"sourcePageNumber":1,"type":"vocabulary","data":{"word":"lernen","type":"VERB","translation":{"hu":"tanulni"},"forms":null,"examples":[{"de":"x","en":null,"hu":null,"ch":null,"images":[{"id":"a"}]}]},"readiness":"READY","due":"2026-12-22T14:07:31.216789","stability":0.0,"difficulty":0.0,"elapsedDays":0.0,"scheduledDays":0.0,"learningSteps":0,"reps":0,"lapses":0,"state":"NEW","lastReview":null,"flagged":false}"#
        );
    }

    #[test]
    fn writes_scheduling_values_as_stored() {
        let card = CardRow {
            stability: 2.3065,
            difficulty: 2.118_104,
            elapsed_days: 3.0,
            scheduled_days: 12.0,
            last_review: Some("2026-12-23T12:00:00".parse().unwrap()),
            state: "REVIEW".to_owned(),
            flagged: true,
            ..card()
        };
        let written =
            serde_json::to_string(&CardResponse::from_rows(card, source()).unwrap()).unwrap();
        assert!(
            written.contains(r#""stability":2.3065,"difficulty":2.118104,"elapsedDays":3.0,"scheduledDays":12.0,"#),
            "{written}"
        );
        assert!(
            written
                .contains(r#""state":"REVIEW","lastReview":"2026-12-23T12:00:00","flagged":true}"#),
            "{written}"
        );
    }

    #[test]
    fn source_keeps_the_stored_start_page_and_bookmark() {
        let card = json(
            card(),
            SourceRow {
                start_page: Some(9),
                bookmarked_page: Some(12),
                language_level: Some("A1".to_owned()),
                format_type: Some("WORD_LIST_WITH_FORMS_AND_EXAMPLES".to_owned()),
                ..source()
            },
        );
        assert_eq!(card["source"]["startPage"], 9);
        assert_eq!(card["source"]["bookmarkedPage"], 12);
        assert_eq!(card["source"]["languageLevel"], "A1");
        assert_eq!(card["source"]["formatType"], "wordListWithFormsAndExamples");
    }

    #[test]
    fn card_types_and_readiness() {
        for (stored, code) in [
            ("VOCABULARY", "vocabulary"),
            ("SPEECH", "speech"),
            ("GRAMMAR", "grammar"),
            ("SIMPLE", "simple"),
        ] {
            let card = json(
                CardRow {
                    card_type: stored.to_owned(),
                    ..card()
                },
                source(),
            );
            assert_eq!(card["type"], code);
        }
        for readiness in ["DRAFT", "IN_REVIEW", "REVIEWED", "READY", "KNOWN"] {
            let card = json(
                CardRow {
                    readiness: readiness.to_owned(),
                    ..card()
                },
                source(),
            );
            assert_eq!(card["readiness"], readiness);
        }
    }

    #[test]
    fn unknown_stored_values_fail() {
        let cases = [
            CardRow {
                card_type: "vocabulary".to_owned(),
                ..card()
            },
            CardRow {
                readiness: "DONE".to_owned(),
                ..card()
            },
            CardRow {
                data: json!({"word": "lernen", "unknownKey": 1}),
                ..card()
            },
        ];
        for card in cases {
            assert!(CardResponse::from_rows(card, source()).is_err());
        }
    }
}
