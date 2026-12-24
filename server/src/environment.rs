use axum::routing::get;
use axum::{Json, Router};
use serde::Serialize;

use crate::AppState;
use crate::auth::ApiAccess;

/// Behind the token check like every other `/api` route, but open to every
/// signed-in user whatever their roles: the legacy `permitAll` only served the
/// pre-sign-in MSAL settings, which are gone, and legacy serves users with
/// either role.
pub fn routes() -> Router<AppState> {
    Router::new().route("/environment", get(environment))
}

/// The client's runtime configuration. Each field arrives with the feature
/// that reads it.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Environment {
    language_levels: &'static [Info],
    source_format_types: &'static [Info],
    source_types: &'static [Info],
}

/// A legacy enum constant's `code` and `displayName`.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Info {
    code: &'static str,
    display_name: &'static str,
}

const fn info(code: &'static str, display_name: &'static str) -> Info {
    Info { code, display_name }
}

/// Legacy `LanguageLevel`, in declaration order.
const LANGUAGE_LEVELS: &[Info] = &[
    info("A1", "A1 - Beginner"),
    info("A2", "A2 - Elementary"),
    info("B1", "B1 - Intermediate"),
    info("B2", "B2 - Upper Intermediate"),
    info("C1", "C1 - Advanced"),
    info("C2", "C2 - Proficient"),
];

/// Legacy `SourceFormatType`, in declaration order.
const SOURCE_FORMAT_TYPES: &[Info] = &[
    info("wordListWithExamples", "Word list with examples"),
    info(
        "wordListWithFormsAndExamples",
        "Word list with forms and examples",
    ),
    info("flowingText", "Flowing text"),
];

/// Legacy `SourceType`, in declaration order.
const SOURCE_TYPES: &[Info] = &[
    info("pdf", "PDF Document"),
    info("images", "Image Collection"),
    info("ebookDictionary", "Ebook Dictionary"),
    info("json", "JSON"),
    info("wordTriage", "Word Triage"),
    info("audioCollection", "Audio Collection"),
];

async fn environment(_: ApiAccess) -> Json<Environment> {
    Json(Environment {
        language_levels: LANGUAGE_LEVELS,
        source_format_types: SOURCE_FORMAT_TYPES,
        source_types: SOURCE_TYPES,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::sources::{Coded, LanguageLevel, SourceFormatType, SourceType};

    fn codes(infos: &[Info]) -> Vec<&'static str> {
        infos.iter().map(|info| info.code).collect()
    }

    fn accepted<T: Coded>() -> Vec<&'static str> {
        T::ALL.iter().map(|value| value.code()).collect()
    }

    #[test]
    fn lists_the_codes_the_server_accepts_in_legacy_order() {
        assert_eq!(codes(LANGUAGE_LEVELS), accepted::<LanguageLevel>());
        assert_eq!(codes(SOURCE_FORMAT_TYPES), accepted::<SourceFormatType>());
        assert_eq!(codes(SOURCE_TYPES), accepted::<SourceType>());
    }
}
