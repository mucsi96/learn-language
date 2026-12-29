//! The learner's own cards that voices are compared on.

use axum::Json;
use serde::Serialize;

use crate::auth::CreateDeck;
use crate::cards::{self, Gender};
use crate::db::DbConn;
use crate::error::AppError;
use crate::study::VocabularyData;

/// How many cards the preview offers at most.
const MAX_CARDS: i64 = 10;

/// What the preview shows of a vocabulary card. No text in it is blank.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PreviewCard {
    id: String,
    /// The German word.
    word: String,
    gender: Option<Gender>,
    forms: Vec<String>,
    hungarian: Option<String>,
    /// The chosen example's, as is its translation.
    german_sentence: Option<String>,
    hungarian_sentence: Option<String>,
}

impl PreviewCard {
    fn new(id: String, content: VocabularyData) -> Self {
        let (german_sentence, hungarian_sentence) = content
            .examples
            .into_iter()
            .find(|example| example.is_selected)
            .map_or((None, None), |example| {
                (Some(example.de), example.translation.hu)
            });
        Self {
            id,
            word: content.word,
            gender: content.gender,
            forms: content
                .forms
                .into_iter()
                .filter(|text| is_not_blank(text))
                .collect(),
            hungarian: content.translation.hu.filter(|text| is_not_blank(text)),
            german_sentence: german_sentence.filter(|text| is_not_blank(text)),
            hungarian_sentence: hungarian_sentence.filter(|text| is_not_blank(text)),
        }
    }
}

fn is_not_blank(text: &str) -> bool {
    !text.trim().is_empty()
}

/// The cards the preview offers, in the order it shows them.
pub async fn cards(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
) -> Result<Json<Vec<PreviewCard>>, AppError> {
    let cards = cards::store::recent_vocabulary(&mut conn, MAX_CARDS)
        .await?
        .into_iter()
        .map(|(id, data)| Ok(PreviewCard::new(id, serde_json::from_value(data)?)))
        .collect::<Result<_, serde_json::Error>>()
        .map_err(AppError::internal)?;
    Ok(Json(cards))
}
