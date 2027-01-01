//! Adds drafts of sentence cards for sentences found on a source's pages.

use axum::Json;
use serde::Deserialize;

use super::SourceCard;
use crate::auth::CreateDeck;
use crate::cards::NewCard;
use crate::chat_model_settings::ModelName;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;
use crate::sources::CardType;

/// The cards to add to a source, all of them for sentences that make sense.
#[derive(Deserialize)]
#[serde(try_from = "SentenceCardsInput")]
pub struct SentenceCardsRequest {
    source_id: String,
    cards: Vec<NewCard>,
}

/// The sentences as the learner's page sends them.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct SentenceCardsInput {
    /// The source's identifier, which may be empty.
    source_id: String,
    sentences: Vec<SentenceInput>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct SentenceInput {
    /// The number of the page it was found on, from 1.
    page: i32,
    sentence: String,
    /// The model that found it.
    extraction_model: ModelName,
}

impl TryFrom<SentenceCardsInput> for SentenceCardsRequest {
    type Error = &'static str;

    fn try_from(input: SentenceCardsInput) -> Result<Self, Self::Error> {
        let SentenceCardsInput {
            source_id,
            sentences,
        } = input;
        let cards = sentences
            .into_iter()
            .map(|sentence| sentence.into_card(&source_id))
            .collect::<Result<_, _>>()?;
        Ok(Self { source_id, cards })
    }
}

impl SentenceInput {
    /// The card of the source `source_id` for this sentence, or why it makes no sense.
    fn into_card(self, source_id: &str) -> Result<NewCard, &'static str> {
        let Self {
            page,
            sentence,
            extraction_model,
        } = self;
        if page < 1 {
            return Err("pages are counted from 1");
        }
        NewCard::found_sentence(source_id, page, sentence, extraction_model)
    }
}

/// Adds a draft for each of the sentences to the source, and asks no model. Answers
/// the cards that were there already, in whatever source, and stay as they are.
/// Without such a source, or when it holds no sentence cards, nothing is added.
pub async fn create(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(request): extract::Json<SentenceCardsRequest>,
) -> Result<Json<Vec<SourceCard>>, AppError> {
    let SentenceCardsRequest { source_id, cards } = request;
    super::add_drafts(&mut conn, &source_id, CardType::Speech, &cards).await
}
