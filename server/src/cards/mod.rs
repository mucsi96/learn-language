//! The learner's flashcards.

use std::collections::HashMap;

use axum::extract::DefaultBodyLimit;
use axum::http::StatusCode;
use axum::routing::{get, post, put};
use axum::{Json, Router};
use chrono::{DateTime, Utc};
use diesel::result::{DatabaseErrorKind, Error as DieselError};
use diesel_async::{AsyncConnection, AsyncPgConnection};
use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::AppState;
use crate::auth::{CreateDeck, ReadDecks};
use crate::chat_model_settings::ModelName;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;
use crate::sources::{self, CardType};
use crate::study::{History, calendar_days, histories};

pub(crate) mod audio;
mod completion;
mod edit;
mod gaps;
mod health;
mod retention;
mod sentence_id;
pub mod store;
mod word_id;

pub(crate) use completion::{
    NO_TRANSLATION_MODEL, WordTranslation, hungarian_translation, primary_hungarian_translation,
};
pub(crate) use gaps::{blank_gaps, without_gaps};
pub use retention::remove_unused_pictures;
pub(crate) use sentence_id::sentence_id;
pub(crate) use word_id::{word_id, word_id_prefix};

pub fn routes() -> Router<AppState> {
    // The source identifier travels in the query: an empty one is allowed,
    // and a path segment could not carry it. A single card's route is
    // singular, so no card identifier can collide with an action such as
    // `/cards/complete`.
    Router::new()
        .route("/cards", get(list).post(create))
        .route("/cards/complete", post(completion::complete))
        .route("/cards/delete", post(delete_all))
        .route("/cards/delete-audio", post(delete_audio))
        .route("/cards/in-review", get(list_in_review))
        .route("/cards/mark-known", post(mark_known))
        .route("/cards/mark-suggested-known", post(mark_suggested_known))
        .route("/cards/missing-audio", get(audio::list_missing))
        .route("/cards/move-to-draft", post(move_to_draft))
        .route("/cards/suggested-known", get(count_suggested_known))
        .route("/card", get(show).put(update).delete(remove))
        .route("/card/approve", post(approve))
        .route(
            "/card/audio",
            post(audio::save).layer(DefaultBodyLimit::max(audio::MAX_BODY_LEN)),
        )
        .route("/card/flag", put(set_flag))
        .route(
            "/card/voices",
            get(audio::voice_selection::show)
                .put(audio::voice_selection::save)
                .layer(DefaultBodyLimit::max(audio::MAX_BODY_LEN)),
        )
        .route("/card-audio/{id}", get(audio::sound))
}

/// The part of speech of a vocabulary card's word, as stored and on the wire.
#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "UPPERCASE")]
pub(crate) enum WordType {
    Verb,
    Adjective,
    Adverb,
    Pronoun,
    Preposition,
    Conjunction,
    Interjection,
    Article,
    Numeral,
    Determiner,
    Noun,
    Expression,
    Other,
}

/// The grammatical gender of a vocabulary card's German word, as stored and on
/// the wire.
#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "UPPERCASE")]
pub(crate) enum Gender {
    Masculine,
    Feminine,
    Neuter,
}

/// Who clearly says a sentence, as stored with it. A sentence that leaves it
/// open has none.
#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "UPPERCASE")]
enum SpeakerGender {
    Male,
    Female,
}

/// One card of a source.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct CardQuery {
    /// The source's identifier, which may be empty.
    pub(crate) source_id: String,
    pub(crate) id: String,
}

/// The card with everything the Edit Card page shows of it. A card the source
/// does not hold is not found.
async fn show(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Query(CardQuery { source_id, id }): extract::Query<CardQuery>,
) -> Result<Json<edit::CardDetails>, AppError> {
    let (flagged, readiness, card_type, data) = store::find(&mut conn, &source_id, &id)
        .await?
        .ok_or(AppError::NotFound)?;
    let (readiness, card_type) = parse_stored(readiness, card_type).map_err(AppError::internal)?;
    let content = edit::ContentDetails::new(card_type, data).map_err(AppError::internal)?;
    Ok(Json(edit::CardDetails {
        id,
        source_id,
        flagged,
        readiness,
        content,
    }))
}

/// The cards of all sources and types that wait in review, each with everything
/// needed to edit it, earliest due first.
async fn list_in_review(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
) -> Result<Json<Vec<edit::CardDetails>>, AppError> {
    let cards = store::in_review(&mut conn)
        .await?
        .into_iter()
        .map(|(id, source_id, flagged, card_type, data)| {
            let card_type = parse_card_type(card_type).map_err(AppError::internal)?;
            let content = edit::ContentDetails::new(card_type, data).map_err(AppError::internal)?;
            Ok(edit::CardDetails {
                id,
                source_id,
                flagged,
                readiness: Readiness::InReview,
                content,
            })
        })
        .collect::<Result<_, AppError>>()?;
    Ok(Json(cards))
}

/// Saves a card's content as the Edit Card page shows it, keeping its
/// pictures, readiness and learning progress. A card the source does not hold
/// is not found; an edit of another kind of card than the stored one is
/// refused.
async fn update(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(CardQuery { source_id, id }): extract::Query<CardQuery>,
    extract::Json(edit): extract::Json<edit::CardEdit>,
) -> Result<StatusCode, AppError> {
    conn.transaction(async |conn| save_edit(conn, &source_id, &id, &edit).await)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Applies `edit` to the source's card `id` and stores the result, within the
/// caller's transaction. A card the source does not hold is not found; an edit
/// of another kind of card than the stored one is refused.
async fn save_edit(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    id: &str,
    edit: &edit::CardEdit,
) -> Result<(), AppError> {
    let (card_type, data) = store::find_for_update(conn, source_id, id)
        .await?
        .ok_or(AppError::NotFound)?;
    let data = edit::apply_edit(&card_type, data, edit).map_err(|error| match error {
        edit::EditError::OtherKind { .. } => {
            AppError::Invalid("The card cannot be changed into another kind of card".into())
        }
        edit::EditError::ExampleCount { .. } => {
            AppError::Invalid("The card's examples cannot be added or removed".into())
        }
        error @ edit::EditError::Unreadable => AppError::internal(error),
    })?;
    store::replace_data(conn, id, data).await?;
    Ok(())
}

/// Approves a card waiting in review and saves its content exactly as `update`
/// does, all or nothing. A card the source does not hold is not found; one that
/// does not meet the rule of its kind, or does not wait in review, is refused.
async fn approve(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(CardQuery { source_id, id }): extract::Query<CardQuery>,
    extract::Json(edit): extract::Json<edit::CardEdit>,
) -> Result<StatusCode, AppError> {
    edit.check_approval()
        .map_err(|reason| AppError::Invalid(reason.into()))?;
    conn.transaction(async |conn| {
        save_edit(conn, &source_id, &id, &edit).await?;
        if !store::approve(conn, &id).await? {
            return Err(AppError::Conflict(
                "The card does not wait in review".into(),
            ));
        }
        Ok(())
    })
    .await?;
    Ok(StatusCode::NO_CONTENT)
}

/// The mark a learner sets on a card for a closer look later, with the
/// changes to save together with it.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Flag {
    flagged: bool,
    edit: Option<edit::CardEdit>,
}

/// Flags a card or clears its flag. Without an edit it touches nothing else of
/// the card: flagging is no grading. With one, it also saves that edit exactly
/// as `update` does, all or nothing. A card the source does not hold is not
/// found.
async fn set_flag(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(CardQuery { source_id, id }): extract::Query<CardQuery>,
    extract::Json(Flag { flagged, edit }): extract::Json<Flag>,
) -> Result<StatusCode, AppError> {
    conn.transaction(async |conn| {
        match &edit {
            Some(edit) => save_edit(conn, &source_id, &id, edit).await?,
            None => {
                store::find_for_update(conn, &source_id, &id)
                    .await?
                    .ok_or(AppError::NotFound)?;
            }
        }
        store::set_flagged(conn, &id, flagged).await?;
        Ok::<_, AppError>(())
    })
    .await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Deletes a card for good, with its learning history. A card the source does
/// not hold is not found.
async fn remove(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(CardQuery { source_id, id }): extract::Query<CardQuery>,
) -> Result<StatusCode, AppError> {
    conn.transaction(async |conn| {
        store::find_for_update(conn, &source_id, &id)
            .await?
            .ok_or(AppError::NotFound)?;
        store::delete(conn, &[id]).await?;
        Ok::<_, AppError>(())
    })
    .await?;
    Ok(StatusCode::NO_CONTENT)
}

/// The cards a learner selected for an action.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct SelectedCards {
    ids: Vec<String>,
}

/// Deletes the selected cards for good, with their learning history, all or
/// nothing. A card that no longer exists does not stop the others.
async fn delete_all(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(SelectedCards { ids }): extract::Json<SelectedCards>,
) -> Result<StatusCode, AppError> {
    store::delete(&mut conn, &ids).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Deletes all audio of the selected cards for good, all or nothing, touching
/// nothing else of them. A card that no longer exists does not stop the others.
async fn delete_audio(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(SelectedCards { ids }): extract::Json<SelectedCards>,
) -> Result<StatusCode, AppError> {
    audio::delete_all_of(&mut conn, &ids).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Marks the selected cards as known, so they are no longer studied, all or
/// nothing. A card that no longer exists does not stop the others.
async fn mark_known(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(SelectedCards { ids }): extract::Json<SelectedCards>,
) -> Result<StatusCode, AppError> {
    store::mark_known(&mut conn, &ids).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Turns the selected cards back into drafts that were never studied, all or
/// nothing. A card that no longer exists does not stop the others.
async fn move_to_draft(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(SelectedCards { ids }): extract::Json<SelectedCards>,
) -> Result<StatusCode, AppError> {
    store::move_to_draft(&mut conn, &ids, Utc::now().naive_utc()).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Where a card is between being written and being studied.
#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum Readiness {
    /// Still being prepared.
    Draft,
    /// Ready to study.
    Ready,
    /// Waiting for the learner's approval.
    InReview,
    /// Approved, but not ready to study yet.
    Reviewed,
    /// Marked as known, so no longer studied.
    Known,
}

impl Readiness {
    /// The readiness as the database stores it.
    const fn as_str(self) -> &'static str {
        match self {
            Self::Draft => "DRAFT",
            Self::Ready => "READY",
            Self::InReview => "IN_REVIEW",
            Self::Reviewed => "REVIEWED",
            Self::Known => "KNOWN",
        }
    }

    /// The readiness a stored value names, if any.
    fn parse(stored: &str) -> Option<Self> {
        [
            Self::Draft,
            Self::Ready,
            Self::InReview,
            Self::Reviewed,
            Self::Known,
        ]
        .into_iter()
        .find(|readiness| readiness.as_str() == stored)
    }
}

/// A card is stored with a value the product does not know.
#[derive(Debug, thiserror::Error)]
enum UnknownStoredValue {
    #[error("stored card readiness is unknown: {0}")]
    Readiness(String),
    #[error("stored card type is unknown: {0}")]
    CardType(String),
}

/// The readiness a card is stored with.
fn parse_readiness(readiness: String) -> Result<Readiness, UnknownStoredValue> {
    Readiness::parse(&readiness).ok_or(UnknownStoredValue::Readiness(readiness))
}

/// The type a card is stored with.
fn parse_card_type(card_type: String) -> Result<CardType, UnknownStoredValue> {
    CardType::parse(&card_type).ok_or(UnknownStoredValue::CardType(card_type))
}

/// The readiness and type a card is stored with.
fn parse_stored(
    readiness: String,
    card_type: String,
) -> Result<(Readiness, CardType), UnknownStoredValue> {
    Ok((parse_readiness(readiness)?, parse_card_type(card_type)?))
}

/// The stored text, or none when it is absent, `null` or blank.
fn given(text: &Value) -> Option<&str> {
    text.as_str().filter(|text| !text.trim().is_empty())
}

/// How many cards a source holds, as the Sources page shows them.
#[derive(Default, Serialize)]
pub(crate) struct CardCounts {
    #[serde(flatten)]
    stored: store::StoredCardCounts,
    /// The cards in use although they miss information their type needs.
    unhealthy: i64,
}

/// The card counts of every source that holds cards, by the source's
/// identifier.
pub(crate) async fn count_by_source(
    conn: &mut AsyncPgConnection,
) -> Result<HashMap<String, CardCounts>, AppError> {
    let mut counts: HashMap<_, _> = store::count_by_source(conn)
        .await?
        .into_iter()
        .map(|(source_id, stored)| {
            let counts = CardCounts {
                stored,
                unhealthy: 0,
            };
            (source_id, counts)
        })
        .collect();
    for (source_id, readiness, card_type, data) in store::contents_past_draft(conn).await? {
        let (readiness, card_type) =
            parse_stored(readiness, card_type).map_err(AppError::internal)?;
        if health::is_unhealthy(readiness, card_type, &data) {
            counts.entry(source_id).or_default().unhealthy += 1;
        }
    }
    Ok(counts)
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CardsQuery {
    /// The source's identifier, which may be empty.
    source_id: String,
}

/// A card as the Cards page lists it.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct CardSummary {
    id: String,
    readiness: Readiness,
    state: String,
    /// Memory stability in days, not rounded.
    stability: f32,
    reps: i32,
    lapses: i32,
    /// When it is next due.
    due: DateTime<Utc>,
    /// When it was last graded; `null` when never graded.
    last_review: Option<DateTime<Utc>>,
    /// UTC calendar days since the last grading; `null` when never graded.
    last_review_days_ago: Option<u32>,
    /// How many of the latest gradings in a row were correct; `null` without
    /// a remembered grading.
    streak: Option<usize>,
    /// How well the gradings went, the latest weighing as much as all earlier
    /// ones, in whole percents; `null` without a remembered grading.
    score: Option<usize>,
    /// Whether the learner marked it for a closer look.
    flagged: bool,
    /// Whether the learner seems to know it by heart, so it is suggested to be
    /// marked as known.
    suggested_known: bool,
    /// Whether it is in use although it misses information its type needs.
    unhealthy: bool,
}

impl CardSummary {
    /// The card as it is listed at `now`, with the history of its gradings.
    fn new(
        card: store::CardListing,
        history: Option<History>,
        now: DateTime<Utc>,
    ) -> Result<Self, UnknownStoredValue> {
        let (readiness, card_type) = parse_stored(card.readiness, card.type_)?;
        let last_review = card.last_review.map(|moment| moment.and_utc());
        Ok(Self {
            id: card.id,
            readiness,
            state: card.state,
            stability: card.stability,
            reps: card.reps,
            lapses: card.lapses,
            due: card.due.and_utc(),
            last_review,
            last_review_days_ago: last_review.map(|moment| calendar_days(moment, now)),
            streak: history.map(|history| history.streak),
            score: history.map(|history| history.score),
            flagged: card.flagged,
            suggested_known: card.suggested_known,
            unhealthy: health::is_unhealthy(readiness, card_type, &card.data),
        })
    }
}

/// Every card of the source, earliest due first. An unknown source simply has
/// none.
async fn list(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Query(CardsQuery { source_id }): extract::Query<CardsQuery>,
) -> Result<Json<Vec<CardSummary>>, AppError> {
    let mut cards = store::list(&mut conn, &source_id).await?;
    in_due_order(&mut cards);
    let histories = histories(&mut conn, cards.iter().map(|card| card.id.as_str()))
        .await
        .map_err(AppError::internal)?;
    let now = Utc::now();
    let summaries = cards
        .into_iter()
        .map(|card| {
            let history = histories.get(&card.id).copied();
            CardSummary::new(card, history, now)
        })
        .collect::<Result<_, _>>()
        .map_err(AppError::internal)?;
    Ok(Json(summaries))
}

#[derive(Serialize)]
struct SuggestedKnownCount {
    count: i64,
}

/// How many of the source's cards are suggested as known. An unknown source
/// simply has none.
async fn count_suggested_known(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Query(CardsQuery { source_id }): extract::Query<CardsQuery>,
) -> Result<Json<SuggestedKnownCount>, AppError> {
    let count = store::count_suggested_known(&mut conn, &source_id).await?;
    Ok(Json(SuggestedKnownCount { count }))
}

/// The source whose suggested cards a learner asks to mark as known.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct SuggestedKnownCards {
    /// The source's identifier, which may be empty.
    source_id: String,
}

#[derive(Serialize)]
struct MarkedCards {
    marked: usize,
}

/// Marks every card of the source that is suggested as known at this moment as
/// known, also one suggested since the learner was told their number, all or
/// nothing. Answers how many were marked.
async fn mark_suggested_known(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(SuggestedKnownCards { source_id }): extract::Json<SuggestedKnownCards>,
) -> Result<Json<MarkedCards>, AppError> {
    let marked = store::mark_suggested_known(&mut conn, &source_id).await?;
    Ok(Json(MarkedCards { marked }))
}

/// Sorts by when each card is next due, then by identifier by code point, so
/// the order never depends on the database's collation.
fn in_due_order(cards: &mut [store::CardListing]) {
    cards.sort_by(|a, b| (a.due, &a.id).cmp(&(b.due, &b.id)));
}

#[derive(Serialize)]
struct CreatedCard {
    id: String,
}

/// Adds a draft card to a source, or replaces the content of the source's card
/// of that type with the same id. Refuses a card type the source does not
/// hold, and an id a card of another source or type already has.
async fn create(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(card): extract::Json<NewCard>,
) -> Result<(StatusCode, Json<CreatedCard>), AppError> {
    match sources::holds_card_type(&mut conn, &card.source_id, card.content.card_type()).await? {
        None => return Err(AppError::NotFound),
        Some(false) => return Err(AppError::BadRequest),
        Some(true) => {}
    }
    let now = Utc::now().naive_utc();
    let saved = store::save(&mut conn, &card, now)
        .await
        .map_err(new_card_error)?;
    if !saved {
        return Err(AppError::Conflict(
            "A card with this id already exists".into(),
        ));
    }
    Ok((StatusCode::CREATED, Json(CreatedCard { id: card.id })))
}

/// A failure to store new cards: their source is not found when it was deleted
/// meanwhile.
pub(crate) fn new_card_error(error: DieselError) -> AppError {
    match error {
        DieselError::DatabaseError(DatabaseErrorKind::ForeignKeyViolation, _) => AppError::NotFound,
        error => error.into(),
    }
}

/// Longest card or source id, in characters, as the database stores it.
const MAX_ID_LEN: usize = 255;

/// A card to add, with every text trimmed and empty optional texts left out.
#[derive(Deserialize)]
#[serde(try_from = "NewCardInput")]
pub struct NewCard {
    /// The source's identifier, which may be empty.
    source_id: String,
    /// The page of the source it comes from, or 0 when none is told.
    source_page: i32,
    id: String,
    content: CardContent,
}

/// What a card holds, which also decides its card type.
enum CardContent {
    /// A question and its answer, both in Markdown.
    Simple {
        front_text: String,
        back_text: String,
        topic: Option<String>,
        category: Option<String>,
    },
    /// A German word, its translations, its other forms and its example sentences,
    /// and for a word found on a page the models that gave them.
    Vocabulary {
        word: String,
        translation: Translation,
        forms: Vec<String>,
        examples: Vec<ExampleSentence>,
        models: Option<FoundBy>,
    },
    /// A German sentence with its translations, and for one found on a page the
    /// model that found it.
    Speech {
        sentence: String,
        translation: Translation,
        extraction_model: Option<ModelName>,
    },
    /// A German sentence practising a grammar topic, with its Hungarian
    /// translation and a hint for the learner, and for one found on a page the
    /// model that found it.
    Grammar {
        sentence: String,
        hu: Option<String>,
        grammar_topic: Option<String>,
        hint: Option<String>,
        extraction_model: Option<ModelName>,
    },
}

/// A German sentence that shows how a word is used.
pub(crate) struct ExampleSentence {
    pub german: String,
    /// Its Hungarian translation, if there is one yet.
    pub hungarian: Option<String>,
}

/// The models that gave what a card holds of a word found on a page.
pub(crate) struct FoundBy {
    /// Gave the word, its forms and its examples.
    pub extraction: ModelName,
    /// Gave the Hungarian translations.
    pub translation: ModelName,
}

impl NewCard {
    /// The identifier it is added with.
    pub(crate) fn id(&self) -> &str {
        &self.id
    }

    /// The vocabulary card `id` of a `word` looked up in a book, with the
    /// `example` the reader got. It belongs to the source whatever card types
    /// that one holds.
    pub(crate) fn looked_up(
        source_id: &str,
        id: String,
        word: &str,
        translation: Translation,
        forms: &[String],
        example: &str,
    ) -> Self {
        Self {
            source_id: source_id.to_owned(),
            source_page: 0,
            id,
            content: CardContent::Vocabulary {
                word: word.to_owned(),
                translation,
                forms: forms.to_vec(),
                examples: vec![ExampleSentence {
                    german: example.to_owned(),
                    hungarian: None,
                }],
                models: None,
            },
        }
    }

    /// The vocabulary card of a `word` found on the page `source_page` of the source,
    /// with the identifier that the word and its `hungarian` translation give. The
    /// `models` are told for a word that models found. Refuses
    /// blank texts and a word too long for an identifier.
    pub(crate) fn found_word(
        source_id: &str,
        source_page: i32,
        word: String,
        hungarian: String,
        forms: Vec<String>,
        examples: Vec<ExampleSentence>,
        models: Option<FoundBy>,
    ) -> Result<Self, &'static str> {
        let word = required(word, "a vocabulary card needs a word")?;
        let hungarian = required(hungarian, "a found word needs a translation")?;
        let forms = forms
            .into_iter()
            .map(|form| required(form, "a form must not be blank"))
            .collect::<Result<_, _>>()?;
        let examples = examples
            .into_iter()
            .map(|ExampleSentence { german, hungarian }| {
                Ok(ExampleSentence {
                    german: required(german, "an example must not be blank")?,
                    hungarian: hungarian
                        .map(|text| required(text, "an example's translation must not be blank"))
                        .transpose()?,
                })
            })
            .collect::<Result<_, &'static str>>()?;
        Ok(Self {
            source_id: source_id.to_owned(),
            source_page,
            id: storable_id(word_id(&word, &hungarian))?,
            content: CardContent::Vocabulary {
                word,
                translation: Translation {
                    hu: Some(hungarian),
                    ..Translation::default()
                },
                forms,
                examples,
                models,
            },
        })
    }

    /// The sentence card of a `sentence` that `extraction_model` found on the page
    /// `source_page` of the source, with the identifier that the sentence gives.
    /// Refuses a blank sentence.
    pub(crate) fn found_sentence(
        source_id: &str,
        source_page: i32,
        sentence: String,
        extraction_model: ModelName,
    ) -> Result<Self, &'static str> {
        let sentence = required(sentence, "a sentence card needs a sentence")?;
        Ok(Self {
            source_id: source_id.to_owned(),
            source_page,
            id: sentence_id(&sentence),
            content: CardContent::Speech {
                sentence,
                translation: Translation::default(),
                extraction_model: Some(extraction_model),
            },
        })
    }

    /// The grammar card of a `sentence` that `extraction_model` found on the page
    /// `source_page` of the source, with the identifier that the sentence gives. Its
    /// gaps are in square brackets, and it practises the `grammar_topic`. A blank `hint`
    /// is none. Refuses a blank sentence or topic.
    pub(crate) fn found_grammar_sentence(
        source_id: &str,
        source_page: i32,
        sentence: String,
        grammar_topic: String,
        hint: Option<String>,
        extraction_model: ModelName,
    ) -> Result<Self, &'static str> {
        let sentence = required(sentence, "a grammar card needs a sentence")?;
        let grammar_topic = required(grammar_topic, "a found sentence needs a grammar topic")?;
        Ok(Self {
            source_id: source_id.to_owned(),
            source_page,
            id: sentence_id(&sentence),
            content: CardContent::Grammar {
                sentence,
                hu: None,
                grammar_topic: Some(grammar_topic),
                hint: optional(hint),
                extraction_model: Some(extraction_model),
            },
        })
    }
}

impl CardContent {
    fn card_type(&self) -> CardType {
        match self {
            Self::Simple { .. } => CardType::Simple,
            Self::Vocabulary { .. } => CardType::Vocabulary,
            Self::Speech { .. } => CardType::Speech,
            Self::Grammar { .. } => CardType::Grammar,
        }
    }
}

/// The translations given of a German text.
#[derive(Default)]
pub(crate) struct Translation {
    /// Hungarian.
    pub hu: Option<String>,
    /// English.
    pub en: Option<String>,
    /// Swiss German.
    pub ch: Option<String>,
}

/// What the import dialog sends for each card: its source, its card type, its
/// id and the fields of that card type, and nothing else.
#[derive(Deserialize)]
#[serde(
    tag = "type",
    rename_all = "UPPERCASE",
    rename_all_fields = "camelCase",
    deny_unknown_fields
)]
enum NewCardInput {
    Simple {
        source_id: String,
        id: String,
        front_text: String,
        back_text: String,
        topic: Option<String>,
        category: Option<String>,
    },
    Vocabulary {
        source_id: String,
        id: String,
        word: String,
        hu: Option<String>,
        en: Option<String>,
        ch: Option<String>,
        example: Option<String>,
    },
    Speech {
        source_id: String,
        id: String,
        sentence: String,
        hu: Option<String>,
        en: Option<String>,
        ch: Option<String>,
    },
    Grammar {
        source_id: String,
        id: String,
        sentence: String,
        hu: Option<String>,
        grammar_topic: Option<String>,
        hint: Option<String>,
    },
}

/// The trimmed `text`, or `problem` when nothing is left of it.
fn required(text: String, problem: &'static str) -> Result<String, &'static str> {
    let text = text.trim();
    if text.is_empty() {
        Err(problem)
    } else {
        Ok(text.to_owned())
    }
}

/// The card identifier `id`, unless it is too long to be stored.
fn storable_id(id: String) -> Result<String, &'static str> {
    if id.chars().count() > MAX_ID_LEN {
        return Err("a card id must have at most 255 characters");
    }
    Ok(id)
}

/// The trimmed `text`, or none when nothing is left of it.
fn optional(text: Option<String>) -> Option<String> {
    text.map(|text| text.trim().to_owned())
        .filter(|text| !text.is_empty())
}

impl TryFrom<NewCardInput> for NewCard {
    type Error = &'static str;

    fn try_from(input: NewCardInput) -> Result<Self, Self::Error> {
        let (source_id, id, content) = match input {
            NewCardInput::Simple {
                source_id,
                id,
                front_text,
                back_text,
                topic,
                category,
            } => (
                source_id,
                id,
                CardContent::Simple {
                    front_text: required(front_text, "a card needs a front")?,
                    back_text: required(back_text, "a card needs a back")?,
                    topic: optional(topic),
                    category: optional(category),
                },
            ),
            NewCardInput::Vocabulary {
                source_id,
                id,
                word,
                hu,
                en,
                ch,
                example,
            } => (
                source_id,
                id,
                CardContent::Vocabulary {
                    word: required(word, "a vocabulary card needs a word")?,
                    translation: Translation {
                        hu: optional(hu),
                        en: optional(en),
                        ch: optional(ch),
                    },
                    forms: Vec::new(),
                    examples: optional(example)
                        .into_iter()
                        .map(|german| ExampleSentence {
                            german,
                            hungarian: None,
                        })
                        .collect(),
                    models: None,
                },
            ),
            NewCardInput::Speech {
                source_id,
                id,
                sentence,
                hu,
                en,
                ch,
            } => (
                source_id,
                id,
                CardContent::Speech {
                    sentence: required(sentence, "a speech card needs a sentence")?,
                    translation: Translation {
                        hu: optional(hu),
                        en: optional(en),
                        ch: optional(ch),
                    },
                    extraction_model: None,
                },
            ),
            NewCardInput::Grammar {
                source_id,
                id,
                sentence,
                hu,
                grammar_topic,
                hint,
            } => (
                source_id,
                id,
                CardContent::Grammar {
                    sentence: required(sentence, "a grammar card needs a sentence")?,
                    hu: optional(hu),
                    grammar_topic: optional(grammar_topic),
                    hint: optional(hint),
                    extraction_model: None,
                },
            ),
        };
        if source_id.chars().count() > MAX_ID_LEN {
            return Err("a source id must have at most 255 characters");
        }
        let id = storable_id(required(id, "a card needs an id")?)?;
        Ok(Self {
            source_id,
            source_page: 0,
            id,
            content,
        })
    }
}
