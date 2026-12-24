//! The source list (legacy `GET /api/sources`) and the due card counts per
//! source, the upload of a new source's PDF and the creation of a source. The list holds the stored settings and the suggested-known card
//! count so far; the other card counts, `pendingWordImportCount` and
//! `pageCount` arrive with the features that compute them.

mod create;
mod due_counts;
pub mod store;
mod upload;

use axum::extract::DefaultBodyLimit;
use axum::routing::{get, post};
use axum::{Json, Router};
use serde::de::value::{Error as ValueError, StrDeserializer};
use serde::de::{DeserializeOwned, IntoDeserializer};
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::ReadDecks;
use crate::cards;
use crate::db::DbConn;
use crate::error::AppError;
use store::SourceRow;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/sources", get(list))
        .route("/sources/due-cards-count", get(due_counts::due_cards_count))
        .route("/source", post(create::create))
        .route(
            "/source/upload",
            post(upload::upload).layer(DefaultBodyLimit::max(upload::MAX_UPLOAD_BYTES)),
        )
}

async fn list(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
) -> Result<Json<Vec<SourceResponse>>, AppError> {
    let suggested_known_counts = cards::view::suggested_known_counts(&mut conn).await?;
    let sources = store::all(&mut conn)
        .await?
        .into_iter()
        .map(|row| {
            let suggested_known_card_count =
                suggested_known_counts.get(&row.id).copied().unwrap_or(0);
            SourceResponse::try_from(row).map(|source| SourceResponse {
                suggested_known_card_count,
                ..source
            })
        })
        .collect::<Result<_, _>>()
        .map_err(AppError::internal)?;
    Ok(Json(sources))
}

/// The legacy `SourceResponse` fields, in its order. `None` is written as
/// `null`, as Jackson does.
#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
struct SourceResponse {
    id: String,
    name: Option<String>,
    source_type: Option<SourceType>,
    collection_path: Option<String>,
    card_types: Vec<CardType>,
    start_page: Option<i32>,
    /// Legacy `Integer`; 0 for a source without cards.
    suggested_known_card_count: i64,
    language_level: Option<LanguageLevel>,
    format_type: Option<SourceFormatType>,
    card_limit: Option<i32>,
    new_card_limit: Option<i32>,
    new_card_introduction: NewCardIntroduction,
    typing_practice: bool,
    ai_language: AiLanguage,
    learning_partner_id: Option<i32>,
    group_id: Option<String>,
}

// The legacy enums: stored as their Java constant names (`@Enumerated(STRING)`,
// `EBOOK_DICTIONARY`), written as their `@JsonValue` codes (`ebookDictionary`).

#[derive(Debug, Clone, Copy, PartialEq, Deserialize, Serialize)]
#[serde(rename_all(deserialize = "SCREAMING_SNAKE_CASE", serialize = "camelCase"))]
pub enum SourceType {
    Pdf,
    Images,
    EbookDictionary,
    Json,
    WordTriage,
    AudioCollection,
}

#[derive(Debug, Clone, Copy, PartialEq, Deserialize, Serialize)]
#[serde(rename_all(deserialize = "SCREAMING_SNAKE_CASE", serialize = "camelCase"))]
pub enum CardType {
    Vocabulary,
    Speech,
    Grammar,
    Simple,
}

#[derive(Debug, Clone, Copy, PartialEq, Deserialize, Serialize)]
#[serde(rename_all(deserialize = "SCREAMING_SNAKE_CASE", serialize = "camelCase"))]
pub enum SourceFormatType {
    WordListWithExamples,
    WordListWithFormsAndExamples,
    FlowingText,
}

#[derive(Debug, Clone, Copy, PartialEq, Deserialize, Serialize)]
#[serde(rename_all(deserialize = "SCREAMING_SNAKE_CASE", serialize = "camelCase"))]
pub enum AiLanguage {
    Hungarian,
    English,
}

/// Stored and written the same way.
#[derive(Debug, Clone, Copy, PartialEq, Deserialize, Serialize)]
pub enum LanguageLevel {
    A1,
    A2,
    B1,
    B2,
    C1,
    C2,
}

/// Stored and written the same way.
#[derive(Debug, Clone, Copy, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
enum NewCardIntroduction {
    Direct,
    Table,
}

/// A legacy enum's wire code (`@JsonValue`) and stored name
/// (`@Enumerated(STRING)`), for reading requests and writing rows.
pub trait Coded: Sized + Copy + 'static {
    const ALL: &'static [Self];
    fn code(self) -> &'static str;
    fn stored(self) -> &'static str;
}

macro_rules! coded {
    ($enum:ty { $($variant:ident => $code:literal, $stored:literal;)+ }) => {
        impl Coded for $enum {
            const ALL: &'static [Self] = &[$(Self::$variant),+];

            fn code(self) -> &'static str {
                match self {
                    $(Self::$variant => $code),+
                }
            }

            fn stored(self) -> &'static str {
                match self {
                    $(Self::$variant => $stored),+
                }
            }
        }
    };
}

coded!(SourceType {
    Pdf => "pdf", "PDF";
    Images => "images", "IMAGES";
    EbookDictionary => "ebookDictionary", "EBOOK_DICTIONARY";
    Json => "json", "JSON";
    WordTriage => "wordTriage", "WORD_TRIAGE";
    AudioCollection => "audioCollection", "AUDIO_COLLECTION";
});

coded!(CardType {
    Vocabulary => "vocabulary", "VOCABULARY";
    Speech => "speech", "SPEECH";
    Grammar => "grammar", "GRAMMAR";
    Simple => "simple", "SIMPLE";
});

coded!(SourceFormatType {
    WordListWithExamples => "wordListWithExamples", "WORD_LIST_WITH_EXAMPLES";
    WordListWithFormsAndExamples => "wordListWithFormsAndExamples", "WORD_LIST_WITH_FORMS_AND_EXAMPLES";
    FlowingText => "flowingText", "FLOWING_TEXT";
});

coded!(AiLanguage {
    Hungarian => "hungarian", "HUNGARIAN";
    English => "english", "ENGLISH";
});

coded!(LanguageLevel {
    A1 => "A1", "A1";
    A2 => "A2", "A2";
    B1 => "B1", "B1";
    B2 => "B2", "B2";
    C1 => "C1", "C1";
    C2 => "C2", "C2";
});

coded!(NewCardIntroduction {
    Direct => "DIRECT", "DIRECT";
    Table => "TABLE", "TABLE";
});

/// A stored value outside the legacy set, which legacy JPA also fails on.
#[derive(Debug, PartialEq, thiserror::Error)]
#[error("{column} holds an unknown value {value:?}")]
pub struct UnknownValue {
    column: &'static str,
    value: String,
}

pub fn parse<T: DeserializeOwned>(column: &'static str, value: &str) -> Result<T, UnknownValue> {
    let deserializer: StrDeserializer<'_, ValueError> = value.into_deserializer();
    T::deserialize(deserializer).map_err(|_| UnknownValue {
        column,
        value: value.to_owned(),
    })
}

pub fn parse_optional<T: DeserializeOwned>(
    column: &'static str,
    value: Option<&str>,
) -> Result<Option<T>, UnknownValue> {
    value.map(|value| parse(column, value)).transpose()
}

/// Legacy `CardTypeListConverter`: blank is no type, otherwise the names
/// joined by `,`. Java's `split` drops trailing empty parts.
pub fn parse_card_types(stored: &str) -> Result<Vec<CardType>, UnknownValue> {
    if stored.trim().is_empty() {
        return Ok(Vec::new());
    }
    let mut names: Vec<&str> = stored.split(',').collect();
    while names.last() == Some(&"") {
        names.pop();
    }
    names
        .into_iter()
        .map(|name| parse("card_types", name))
        .collect()
}

impl TryFrom<SourceRow> for SourceResponse {
    type Error = UnknownValue;

    fn try_from(row: SourceRow) -> Result<Self, UnknownValue> {
        Ok(Self {
            source_type: parse_optional("source_type", row.source_type.as_deref())?,
            card_types: parse_card_types(&row.card_types)?,
            start_page: row.bookmarked_page.or(row.start_page),
            suggested_known_card_count: 0,
            language_level: parse_optional("language_level", row.language_level.as_deref())?,
            format_type: parse_optional("format_type", row.format_type.as_deref())?,
            new_card_introduction: parse("new_card_introduction", &row.new_card_introduction)?,
            ai_language: parse("ai_language", &row.ai_language)?,
            id: row.id,
            name: row.name,
            collection_path: row.collection_path,
            card_limit: row.card_limit,
            new_card_limit: row.new_card_limit,
            typing_practice: row.typing_practice,
            learning_partner_id: row.learning_partner_id,
            group_id: row.group_id,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn row() -> SourceRow {
        SourceRow {
            id: "goethe-a1".to_owned(),
            name: Some("Goethe A1".to_owned()),
            source_type: Some("PDF".to_owned()),
            collection_path: None,
            card_types: "VOCABULARY".to_owned(),
            start_page: Some(9),
            bookmarked_page: None,
            language_level: Some("A1".to_owned()),
            format_type: Some("WORD_LIST_WITH_FORMS_AND_EXAMPLES".to_owned()),
            card_limit: Some(50),
            new_card_limit: None,
            new_card_introduction: "DIRECT".to_owned(),
            typing_practice: false,
            ai_language: "HUNGARIAN".to_owned(),
            learning_partner_id: None,
            group_id: None,
        }
    }

    fn json(row: SourceRow) -> serde_json::Value {
        serde_json::to_value(SourceResponse::try_from(row).unwrap()).unwrap()
    }

    #[test]
    fn writes_every_field_in_the_legacy_format() {
        assert_eq!(
            serde_json::to_string(&SourceResponse::try_from(row()).unwrap()).unwrap(),
            r#"{"id":"goethe-a1","name":"Goethe A1","sourceType":"pdf","collectionPath":null,"cardTypes":["vocabulary"],"startPage":9,"suggestedKnownCardCount":0,"languageLevel":"A1","formatType":"wordListWithFormsAndExamples","cardLimit":50,"newCardLimit":null,"newCardIntroduction":"DIRECT","typingPractice":false,"aiLanguage":"hungarian","learningPartnerId":null,"groupId":null}"#
        );
    }

    #[test]
    fn start_page_is_the_bookmarked_page_when_stored() {
        let cases = [
            (Some(8), Some(12), Some(12)),
            (Some(16), None, Some(16)),
            (None, Some(3), Some(3)),
            (None, None, None),
        ];
        for (start_page, bookmarked_page, expected) in cases {
            let response = SourceResponse::try_from(SourceRow {
                start_page,
                bookmarked_page,
                ..row()
            })
            .unwrap();
            assert_eq!(response.start_page, expected);
        }
    }

    #[test]
    fn source_types() {
        let cases = [
            ("PDF", "pdf"),
            ("IMAGES", "images"),
            ("EBOOK_DICTIONARY", "ebookDictionary"),
            ("JSON", "json"),
            ("WORD_TRIAGE", "wordTriage"),
            ("AUDIO_COLLECTION", "audioCollection"),
        ];
        for (stored, code) in cases {
            let source = json(SourceRow {
                source_type: Some(stored.to_owned()),
                ..row()
            });
            assert_eq!(source["sourceType"], code);
        }
    }

    #[test]
    fn format_types() {
        let cases = [
            ("WORD_LIST_WITH_EXAMPLES", "wordListWithExamples"),
            (
                "WORD_LIST_WITH_FORMS_AND_EXAMPLES",
                "wordListWithFormsAndExamples",
            ),
            ("FLOWING_TEXT", "flowingText"),
        ];
        for (stored, code) in cases {
            let source = json(SourceRow {
                format_type: Some(stored.to_owned()),
                ..row()
            });
            assert_eq!(source["formatType"], code);
        }
    }

    #[test]
    fn language_levels_and_new_card_introductions_stay_as_stored() {
        for level in ["A1", "A2", "B1", "B2", "C1", "C2"] {
            let source = json(SourceRow {
                language_level: Some(level.to_owned()),
                ..row()
            });
            assert_eq!(source["languageLevel"], level);
        }
        for introduction in ["DIRECT", "TABLE"] {
            let source = json(SourceRow {
                new_card_introduction: introduction.to_owned(),
                ..row()
            });
            assert_eq!(source["newCardIntroduction"], introduction);
        }
    }

    #[test]
    fn ai_languages() {
        for (stored, code) in [("HUNGARIAN", "hungarian"), ("ENGLISH", "english")] {
            let source = json(SourceRow {
                ai_language: stored.to_owned(),
                ..row()
            });
            assert_eq!(source["aiLanguage"], code);
        }
    }

    #[test]
    fn missing_optional_values_are_null() {
        let source = json(SourceRow {
            name: None,
            source_type: None,
            language_level: None,
            format_type: None,
            ..row()
        });
        assert!(source["name"].is_null());
        assert!(source["sourceType"].is_null());
        assert!(source["languageLevel"].is_null());
        assert!(source["formatType"].is_null());
    }

    #[test]
    fn card_types_keep_the_stored_order() {
        let cases: [(&str, &[&str]); 6] = [
            ("", &[]),
            ("  ", &[]),
            ("VOCABULARY,SPEECH", &["vocabulary", "speech"]),
            ("GRAMMAR,SIMPLE", &["grammar", "simple"]),
            ("SPEECH,", &["speech"]),
            ("SIMPLE,VOCABULARY,,", &["simple", "vocabulary"]),
        ];
        for (stored, codes) in cases {
            let source = json(SourceRow {
                card_types: stored.to_owned(),
                ..row()
            });
            assert_eq!(source["cardTypes"], serde_json::json!(codes), "{stored:?}");
        }
    }

    fn same_as_serde<T: Coded + Serialize + DeserializeOwned + PartialEq + std::fmt::Debug>() {
        for &variant in T::ALL {
            assert_eq!(serde_json::to_value(variant).unwrap(), variant.code());
            assert_eq!(parse::<T>("test", variant.stored()), Ok(variant));
        }
    }

    #[test]
    fn codes_and_stored_names_are_the_ones_read_and_written() {
        same_as_serde::<SourceType>();
        same_as_serde::<CardType>();
        same_as_serde::<SourceFormatType>();
        same_as_serde::<AiLanguage>();
        same_as_serde::<LanguageLevel>();
        same_as_serde::<NewCardIntroduction>();
        assert_eq!(SourceType::ALL.len(), 6);
        assert_eq!(CardType::ALL.len(), 4);
        assert_eq!(SourceFormatType::ALL.len(), 3);
        assert_eq!(LanguageLevel::ALL.len(), 6);
    }

    #[test]
    fn unknown_stored_values_fail() {
        let cases = [
            (
                SourceRow {
                    source_type: Some("EXTENSION".to_owned()),
                    ..row()
                },
                "source_type",
                "EXTENSION",
            ),
            (
                SourceRow {
                    source_type: Some("pdf".to_owned()),
                    ..row()
                },
                "source_type",
                "pdf",
            ),
            (
                SourceRow {
                    card_types: "VOCABULARY,,SPEECH".to_owned(),
                    ..row()
                },
                "card_types",
                "",
            ),
            (
                SourceRow {
                    card_types: "VOCABULARY, SPEECH".to_owned(),
                    ..row()
                },
                "card_types",
                " SPEECH",
            ),
            (
                SourceRow {
                    language_level: Some("D1".to_owned()),
                    ..row()
                },
                "language_level",
                "D1",
            ),
            (
                SourceRow {
                    format_type: Some("TEXT".to_owned()),
                    ..row()
                },
                "format_type",
                "TEXT",
            ),
            (
                SourceRow {
                    new_card_introduction: "Direct".to_owned(),
                    ..row()
                },
                "new_card_introduction",
                "Direct",
            ),
            (
                SourceRow {
                    ai_language: "GERMAN".to_owned(),
                    ..row()
                },
                "ai_language",
                "GERMAN",
            ),
        ];
        for (row, column, value) in cases {
            assert_eq!(
                SourceResponse::try_from(row),
                Err(UnknownValue {
                    column,
                    value: value.to_owned()
                })
            );
        }
    }
}
