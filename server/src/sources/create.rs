//! Creating a source (legacy `POST /api/source`, `SourceController.createSource`):
//! the source with the legacy defaults and, for a PDF, its uploaded document.

use axum::Json;
use diesel_async::AsyncConnection;
use serde::de::Error as _;
use serde::{Deserialize, Deserializer};
use serde_json::{Value, json};

use super::store::{self, NewSource};
use super::{
    AiLanguage, CardType, Coded, LanguageLevel, NewCardIntroduction, SourceFormatType, SourceType,
};
use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract::Json as JsonBody;

/// Legacy `SourceRequest` without `collectionPath`, `learningPartnerId` and
/// `groupId`, which later items bring. Other keys are ignored, as Jackson does.
#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SourceRequest {
    id: Option<String>,
    name: Option<String>,
    source_type: Option<Code<SourceType>>,
    file_name: Option<String>,
    start_page: Option<i32>,
    language_level: Option<Code<LanguageLevel>>,
    card_types: Option<Vec<Code<CardType>>>,
    format_type: Option<Code<SourceFormatType>>,
    card_limit: Option<i32>,
    new_card_limit: Option<i32>,
    /// A plain Java enum: only `DIRECT` and `TABLE`, exactly.
    new_card_introduction: Option<NewCardIntroduction>,
    typing_practice: Option<bool>,
    ai_language: Option<Code<AiLanguage>>,
}

/// A wire code read as the legacy `@JsonCreator`s do: the variant whose code
/// equals it ignoring case (`String.equalsIgnoreCase`), anything else refused.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Code<T>(T);

impl<'de, T: Coded> Deserialize<'de> for Code<T> {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        let value = String::deserialize(deserializer)?;
        T::ALL
            .iter()
            .copied()
            .find(|variant| equals_ignore_case(variant.code(), &value))
            .map(Code)
            .ok_or_else(|| D::Error::custom(format!("unknown code {value:?}")))
    }
}

/// Java's `String.equalsIgnoreCase`: equal lengths and every character equal
/// after a one-character upper case mapping, or after its lower case mapping.
fn equals_ignore_case(a: &str, b: &str) -> bool {
    a.chars().count() == b.chars().count()
        && a.chars().zip(b.chars()).all(|(x, y)| {
            let (upper_x, upper_y) = (upper(x), upper(y));
            x == y || upper_x == upper_y || lower(upper_x) == lower(upper_y)
        })
}

/// Java's `Character.toUpperCase(char)`: a character whose upper case is
/// longer than one character (`ß`) stays as it is.
fn upper(c: char) -> char {
    single(c.to_uppercase()).unwrap_or(c)
}

fn lower(c: char) -> char {
    single(c.to_lowercase()).unwrap_or(c)
}

fn single(mut chars: impl Iterator<Item = char>) -> Option<char> {
    match (chars.next(), chars.next()) {
        (Some(c), None) => Some(c),
        _ => None,
    }
}

pub async fn create(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    JsonBody(request): JsonBody<SourceRequest>,
) -> Result<Json<Value>, AppError> {
    let (source, document) = to_rows(request).map_err(AppError::internal)?;
    // Legacy saves the source and its document in two transactions; one
    // never leaves a source without its document.
    conn.transaction(async |conn| {
        store::upsert(conn, &source).await?;
        if let Some(file_name) = &document {
            store::insert_pdf_document(conn, &source.id, file_name).await?;
        }
        Ok::<_, diesel::result::Error>(())
    })
    .await?;
    Ok(Json(json!({})))
}

/// The stored source with the legacy defaults, and the file name of the PDF
/// document to store with it: only for a `pdf` source with a `fileName`.
/// Bookmarks, partner, group and collection path are cleared, as legacy's
/// new entity overwrites them.
fn to_rows(request: SourceRequest) -> Result<(NewSource, Option<String>), MissingId> {
    let id = request.id.ok_or(MissingId)?;
    let source_type = request.source_type.map(|Code(source_type)| source_type);
    let document = request
        .file_name
        .filter(|_| source_type == Some(SourceType::Pdf));
    let source = NewSource {
        id,
        name: request.name,
        source_type: source_type.map(Coded::stored),
        collection_path: None,
        start_page: Some(request.start_page.unwrap_or(1)),
        bookmarked_page: None,
        bookmarked_document_id: None,
        language_level: request.language_level.map(|Code(level)| level.stored()),
        card_types: request
            .card_types
            .unwrap_or_default()
            .into_iter()
            .map(|Code(card_type)| card_type.stored())
            .collect::<Vec<_>>()
            .join(","),
        format_type: request.format_type.map(|Code(format)| format.stored()),
        card_limit: request.card_limit,
        new_card_limit: request.new_card_limit,
        new_card_introduction: request
            .new_card_introduction
            .unwrap_or(NewCardIntroduction::Direct)
            .stored(),
        typing_practice: request.typing_practice.unwrap_or(false),
        ai_language: request
            .ai_language
            .map_or(AiLanguage::Hungarian, |Code(language)| language)
            .stored(),
        learning_partner_id: None,
        group_id: None,
    };
    Ok((source, document))
}

/// Legacy JPA refuses to save a source without an assigned id (500).
#[derive(Debug, PartialEq, thiserror::Error)]
#[error("a source needs an id")]
pub struct MissingId;

#[cfg(test)]
mod tests {
    use super::*;

    fn request(json: &str) -> Result<SourceRequest, serde_json::Error> {
        serde_json::from_str(json)
    }

    /// The rows of a request; `id` is added when the JSON has none.
    fn rows(json: &str) -> (NewSource, Option<String>) {
        let mut request = request(json).unwrap();
        request.id.get_or_insert_with(|| "id".to_owned());
        to_rows(request).unwrap()
    }

    #[test]
    fn a_full_request_is_stored_with_the_legacy_names() {
        let (source, document) = rows(
            r#"{"id":"api-source","name":"API Source","sourceType":"pdf","fileName":"api.pdf","startPage":3,"languageLevel":"C1","cardTypes":["vocabulary"],"formatType":"flowingText","cardLimit":20,"newCardLimit":5,"newCardIntroduction":"TABLE","typingPractice":true,"aiLanguage":"english"}"#,
        );
        assert_eq!(
            source,
            NewSource {
                id: "api-source".to_owned(),
                name: Some("API Source".to_owned()),
                source_type: Some("PDF"),
                collection_path: None,
                start_page: Some(3),
                bookmarked_page: None,
                bookmarked_document_id: None,
                language_level: Some("C1"),
                card_types: "VOCABULARY".to_owned(),
                format_type: Some("FLOWING_TEXT"),
                card_limit: Some(20),
                new_card_limit: Some(5),
                new_card_introduction: "TABLE",
                typing_practice: true,
                ai_language: "ENGLISH",
                learning_partner_id: None,
                group_id: None,
            }
        );
        assert_eq!(document, Some("api.pdf".to_owned()));
    }

    #[test]
    fn a_minimal_request_gets_the_legacy_defaults() {
        let (source, document) = rows(
            r#"{"id":"minimal","name":"Minimal","sourceType":"pdf","cardTypes":["vocabulary"]}"#,
        );
        assert_eq!(source.start_page, Some(1));
        assert!(!source.typing_practice);
        assert_eq!(source.new_card_introduction, "DIRECT");
        assert_eq!(source.ai_language, "HUNGARIAN");
        assert_eq!(source.language_level, None);
        assert_eq!(source.format_type, None);
        assert_eq!(source.card_limit, None);
        assert_eq!(source.new_card_limit, None);
        assert_eq!(document, None);
    }

    #[test]
    fn nulls_are_absent_values() {
        let (source, document) = rows(
            r#"{"id":"n","name":null,"sourceType":null,"fileName":null,"startPage":null,"languageLevel":null,"cardTypes":null,"formatType":null,"newCardIntroduction":null,"typingPractice":null,"aiLanguage":null}"#,
        );
        assert_eq!(source.name, None);
        assert_eq!(source.source_type, None);
        assert_eq!(source.start_page, Some(1));
        assert_eq!(source.card_types, "");
        assert_eq!(source.new_card_introduction, "DIRECT");
        assert!(!source.typing_practice);
        assert_eq!(source.ai_language, "HUNGARIAN");
        assert_eq!(document, None);
    }

    #[test]
    fn unknown_keys_are_ignored() {
        let (source, _) = rows(r#"{"id":"x","learningPartnerId":null,"groupId":null,"extra":1}"#);
        assert_eq!(source.id, "x");
    }

    #[test]
    fn a_source_needs_an_id() {
        let request = request(r#"{"name":"No id","cardTypes":["vocabulary"]}"#).unwrap();
        assert_eq!(to_rows(request).err(), Some(MissingId));
    }

    #[test]
    fn a_document_only_for_a_pdf_with_a_file_name() {
        assert_eq!(
            rows(r#"{"sourceType":"PDF","fileName":"a.pdf"}"#).1,
            Some("a.pdf".to_owned())
        );
        assert_eq!(
            rows(r#"{"sourceType":"images","fileName":"a.pdf"}"#).1,
            None
        );
        assert_eq!(rows(r#"{"fileName":"a.pdf"}"#).1, None);
        assert_eq!(rows(r#"{"sourceType":"pdf"}"#).1, None);
    }

    #[test]
    fn several_card_types_are_joined_in_order() {
        let (source, _) = rows(r#"{"cardTypes":["speech","Vocabulary","GRAMMAR","simple"]}"#);
        assert_eq!(source.card_types, "SPEECH,VOCABULARY,GRAMMAR,SIMPLE");
        assert_eq!(rows(r#"{"cardTypes":[]}"#).0.card_types, "");
    }

    #[test]
    fn codes_match_in_any_case() {
        let (source, _) = rows(
            r#"{"id":"cased","name":"Cased","sourceType":"PDF","languageLevel":"b1","cardTypes":["VOCABULARY"],"formatType":"FLOWINGTEXT","aiLanguage":"English"}"#,
        );
        assert_eq!(source.source_type, Some("PDF"));
        assert_eq!(source.language_level, Some("B1"));
        assert_eq!(source.card_types, "VOCABULARY");
        assert_eq!(source.format_type, Some("FLOWING_TEXT"));
        assert_eq!(source.ai_language, "ENGLISH");
    }

    #[test]
    fn every_code_is_stored_under_its_legacy_name() {
        let cases = [
            ("pdf", "PDF"),
            ("images", "IMAGES"),
            ("ebookDictionary", "EBOOK_DICTIONARY"),
            ("json", "JSON"),
            ("wordTriage", "WORD_TRIAGE"),
            ("audioCollection", "AUDIO_COLLECTION"),
        ];
        for (code, stored) in cases {
            let source = rows(&format!(r#"{{"sourceType":"{code}"}}"#)).0;
            assert_eq!(source.source_type, Some(stored));
        }
        let formats = [
            ("wordListWithExamples", "WORD_LIST_WITH_EXAMPLES"),
            (
                "wordListWithFormsAndExamples",
                "WORD_LIST_WITH_FORMS_AND_EXAMPLES",
            ),
            ("flowingText", "FLOWING_TEXT"),
        ];
        for (code, stored) in formats {
            let source = rows(&format!(r#"{{"formatType":"{code}"}}"#)).0;
            assert_eq!(source.format_type, Some(stored));
        }
        for level in ["A1", "A2", "B1", "B2", "C1", "C2"] {
            let source = rows(&format!(r#"{{"languageLevel":"{level}"}}"#)).0;
            assert_eq!(source.language_level, Some(level));
        }
        assert_eq!(
            rows(r#"{"aiLanguage":"hungarian"}"#).0.ai_language,
            "HUNGARIAN"
        );
        assert_eq!(
            rows(r#"{"newCardIntroduction":"DIRECT"}"#)
                .0
                .new_card_introduction,
            "DIRECT"
        );
    }

    #[test]
    fn unknown_codes_are_refused() {
        for json in [
            r#"{"languageLevel":"D1"}"#,
            r#"{"sourceType":"extension"}"#,
            r#"{"sourceType":"PDF "}"#,
            r#"{"sourceType":"WORD_TRIAGE"}"#,
            r#"{"cardTypes":["vocabulary","words"]}"#,
            r#"{"formatType":"text"}"#,
            r#"{"aiLanguage":"german"}"#,
            r#"{"languageLevel":1}"#,
        ] {
            assert!(request(json).is_err(), "{json}");
        }
    }

    #[test]
    fn new_card_introduction_must_match_exactly() {
        for json in [
            r#"{"newCardIntroduction":"direct"}"#,
            r#"{"newCardIntroduction":"Table"}"#,
        ] {
            assert!(request(json).is_err(), "{json}");
        }
        assert_eq!(
            rows(r#"{"newCardIntroduction":"TABLE"}"#)
                .0
                .new_card_introduction,
            "TABLE"
        );
    }

    #[test]
    fn case_is_ignored_as_java_ignores_it() {
        assert!(equals_ignore_case("wordTriage", "WORDTRIAGE"));
        assert!(
            equals_ignore_case("images", "\u{131}mages"),
            "dotless i upper-cases to I"
        );
        assert!(equals_ignore_case("A1", "a1"));
        assert!(!equals_ignore_case("pdf", "pd"));
        assert!(
            !equals_ignore_case("ss", "\u{df}"),
            "ß has no one-character upper case"
        );
    }
}
