//! Adds drafts of vocabulary cards for words found on a source's pages.

use axum::Json;
use chrono::Utc;
use serde::Deserialize;

use super::SourceCard;
use crate::auth::CreateDeck;
use crate::cards::{self, ExampleSentence, FoundBy, NewCard};
use crate::chat_model_settings::ModelName;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;
use crate::sources::{self, CardType};

/// The cards to add to a source, all of them for words that make sense.
#[derive(Deserialize)]
#[serde(try_from = "WordCardsInput")]
pub struct WordCardsRequest {
    source_id: String,
    cards: Vec<NewCard>,
}

/// The words as the learner's page sends them.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct WordCardsInput {
    /// The source's identifier, which may be empty.
    source_id: String,
    words: Vec<WordInput>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct WordInput {
    /// The number of the page it was found on, from 1.
    page: i32,
    word: String,
    forms: Vec<String>,
    examples: Vec<String>,
    /// The model that found it.
    extraction_model: ModelName,
    translation: TranslationInput,
}

/// A word in Hungarian.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct TranslationInput {
    word: String,
    /// One for each of the word's examples, in their order.
    examples: Vec<String>,
    /// The model that gave all of these.
    model: ModelName,
}

impl TryFrom<WordCardsInput> for WordCardsRequest {
    type Error = &'static str;

    fn try_from(WordCardsInput { source_id, words }: WordCardsInput) -> Result<Self, Self::Error> {
        let cards = words
            .into_iter()
            .map(|word| word.into_card(&source_id))
            .collect::<Result<_, _>>()?;
        Ok(Self { source_id, cards })
    }
}

impl WordInput {
    /// The card of the source `source_id` for this word, or why it makes no sense.
    fn into_card(self, source_id: &str) -> Result<NewCard, &'static str> {
        let Self {
            page,
            word,
            forms,
            examples,
            extraction_model,
            translation,
        } = self;
        if page < 1 {
            return Err("pages are counted from 1");
        }
        if examples.len() != translation.examples.len() {
            return Err("each example needs its translation");
        }
        let examples = examples
            .into_iter()
            .zip(translation.examples)
            .map(|(german, hungarian)| ExampleSentence {
                german,
                hungarian: Some(hungarian),
            })
            .collect();
        let models = FoundBy {
            extraction: extraction_model,
            translation: translation.model,
        };
        NewCard::found_on_page(
            source_id,
            page,
            word,
            translation.word,
            forms,
            examples,
            models,
        )
    }
}

/// Adds a draft for each of the words to the source, and asks no model. Answers the
/// cards that were there already, in whatever source, and stay as they are. Without
/// such a source, or when it holds no vocabulary cards, nothing is added.
pub async fn create(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(WordCardsRequest { source_id, cards }): extract::Json<WordCardsRequest>,
) -> Result<Json<Vec<SourceCard>>, AppError> {
    let holds_vocabulary =
        sources::holds_card_type(&mut conn, &source_id, CardType::Vocabulary).await?;
    if !holds_vocabulary.ok_or(AppError::NotFound)? {
        return Err(AppError::Invalid(
            "The source does not hold vocabulary cards".into(),
        ));
    }
    let in_the_way = cards::store::add(&mut conn, &cards, Utc::now().naive_utc())
        .await
        .map_err(cards::new_card_error)?;
    Ok(Json(in_the_way.into_iter().map(SourceCard::from).collect()))
}
