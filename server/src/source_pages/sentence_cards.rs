//! Adds drafts of sentence and grammar cards for sentences found on a source's pages.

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

/// The grammar cards to add to a source, all of them for sentences that make sense.
#[derive(Deserialize)]
#[serde(try_from = "GrammarCardsInput")]
pub struct GrammarCardsRequest {
    source_id: String,
    cards: Vec<NewCard>,
}

/// The sentences with gaps as the learner's page sends them.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct GrammarCardsInput {
    /// The source's identifier, which may be empty.
    source_id: String,
    /// The name of the topic that all the cards practise. It need not be one of the
    /// learner's topics any more, as cards keep the name whatever happens to those.
    grammar_topic: String,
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
        let cards = new_cards(sentences, |page, sentence, model| {
            NewCard::found_sentence(&source_id, page, sentence, model)
        })?;
        Ok(Self { source_id, cards })
    }
}

impl TryFrom<GrammarCardsInput> for GrammarCardsRequest {
    type Error = &'static str;

    fn try_from(input: GrammarCardsInput) -> Result<Self, Self::Error> {
        let GrammarCardsInput {
            source_id,
            grammar_topic,
            sentences,
        } = input;
        let cards = new_cards(sentences, |page, sentence, model| {
            let topic = grammar_topic.clone();
            NewCard::found_grammar_sentence(&source_id, page, sentence, topic, model)
        })?;
        Ok(Self { source_id, cards })
    }
}

/// The cards that `new_card` makes of the page, the text and the model of each of the
/// `sentences`, or why one of them makes no sense.
fn new_cards(
    sentences: Vec<SentenceInput>,
    new_card: impl Fn(i32, String, ModelName) -> Result<NewCard, &'static str>,
) -> Result<Vec<NewCard>, &'static str> {
    sentences
        .into_iter()
        .map(|input| {
            let SentenceInput {
                page,
                sentence,
                extraction_model,
            } = input;
            if page < 1 {
                return Err("pages are counted from 1");
            }
            new_card(page, sentence, extraction_model)
        })
        .collect()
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

/// Like [`create`], but adds grammar cards, for sentences with gaps.
pub async fn create_for_grammar(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(request): extract::Json<GrammarCardsRequest>,
) -> Result<Json<Vec<SourceCard>>, AppError> {
    let GrammarCardsRequest { source_id, cards } = request;
    super::add_drafts(&mut conn, &source_id, CardType::Grammar, &cards).await
}
