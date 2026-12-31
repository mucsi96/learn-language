//! Studying a source's cards.

use axum::http::{StatusCode, header};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::{CreateDeck, ReadDecks};
use crate::cards::{Gender, WordType};
use crate::chat_model_settings::{self, ChatTask};
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;
use crate::source_groups::SourceGroup;

mod due_counts;
mod history;
mod pdf;
mod schedule;
mod session_cards;
mod spoken;
mod statistics;
mod store;
mod struggled_cards;

pub(crate) use history::History;
pub(crate) use schedule::{CardState, calendar_days};
pub(crate) use store::{VocabularyData, histories};

pub fn routes() -> Router<AppState> {
    // The source identifier travels in the query or the body: an empty one is
    // allowed, and a path segment could not carry it. A session's is a UUID.
    Router::new()
        .route("/study/due-counts", get(due_counts))
        .route(
            "/study/sessions",
            post(start_session).delete(discard_sessions),
        )
        .route("/study/sessions/today", get(today_session))
        .route("/study/sessions/today/cards", post(join_today_session))
        .route(
            "/study/sessions/{session_id}/introduction",
            get(introduction),
        )
        .route("/study/sessions/{session_id}/next-card", get(next_card))
        .route("/study/sessions/{session_id}/grades", post(grade))
        .route("/study/sessions/{session_id}/skips", post(skip))
        .route(
            "/study/sessions/{session_id}/statistics",
            get(session_statistics),
        )
        .route(
            "/study/sessions/{session_id}/struggled-cards-export",
            post(export_struggled_cards),
        )
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct DueCountsQuery {
    /// The start of the learner's day: a session started since is today's.
    day_start: DateTime<Utc>,
    /// The end of the learner's day: only cards due before it are counted.
    day_end: DateTime<Utc>,
}

/// A source with how many of its cards are due today, by learning state.
#[derive(Serialize)]
struct SourceDueCounts {
    id: String,
    name: String,
    /// The source group it belongs to, if any.
    group: Option<SourceGroup>,
    due: due_counts::DueCounts,
}

/// Every source, in ascending order of identifier, with its cards ready to
/// study and due before the end of the learner's day counted by state.
async fn due_counts(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Query(DueCountsQuery { day_start, day_end }): extract::Query<DueCountsQuery>,
) -> Result<Json<Vec<SourceDueCounts>>, AppError> {
    let sources = store::due_counts(&mut conn, day_start.naive_utc(), day_end.naive_utc())
        .await
        .map_err(AppError::internal)?;
    Ok(Json(
        sources
            .into_iter()
            .map(|source| SourceDueCounts {
                id: source.id,
                name: source.name.unwrap_or_default(),
                group: source.group,
                due: source.due,
            })
            .collect(),
    ))
}

/// A study session of one source and one learner day.
#[derive(Serialize)]
struct Session {
    id: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct TodaySessionQuery {
    /// The source's identifier, which may be empty.
    source_id: String,
    /// The start of the learner's day in their time zone.
    day_start: DateTime<Utc>,
}

/// The source's study session of the learner's day, or `null` when none was
/// started that day.
async fn today_session(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Query(TodaySessionQuery {
        source_id,
        day_start,
    }): extract::Query<TodaySessionQuery>,
) -> Result<Json<Option<Session>>, AppError> {
    let id = store::today_session(&mut conn, &source_id, day_start.naive_utc()).await?;
    Ok(Json(id.map(|id| Session { id })))
}

/// The learner's day in their time zone, from one midnight to the next.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct SessionStart {
    source_id: String,
    day_start: DateTime<Utc>,
    day_end: DateTime<Utc>,
}

/// Starts the source's study session of the learner's day, or gives the one
/// already started that day.
async fn start_session(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Json(SessionStart {
        source_id,
        day_start,
        day_end,
    }): extract::Json<SessionStart>,
) -> Result<Json<Session>, AppError> {
    let id = store::start_session(
        &mut conn,
        &source_id,
        day_start.naive_utc(),
        day_end.naive_utc(),
        Utc::now(),
    )
    .await
    .map_err(AppError::internal)?
    .ok_or(AppError::NotFound)?;
    Ok(Json(Session { id }))
}

/// Cards that are to join their source's study session of the learner's day.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct JoiningCards {
    source_id: String,
    /// The start of the learner's day in their time zone.
    day_start: DateTime<Utc>,
    card_ids: Vec<String>,
}

/// Has the source's ready cards among those given join its study session of the
/// learner's day, as far as its limits leave room. That none joins, as without
/// a session of that day, is no error.
async fn join_today_session(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(JoiningCards {
        source_id,
        day_start,
        card_ids,
    }): extract::Json<JoiningCards>,
) -> Result<StatusCode, AppError> {
    store::join_today_session(
        &mut conn,
        &source_id,
        day_start.naive_utc(),
        &card_ids,
        Utc::now(),
    )
    .await
    .map_err(AppError::internal)?;
    Ok(StatusCode::NO_CONTENT)
}

/// Discards every study session, of every source and day, whoever started it.
/// Cards, their schedules and the gradings are kept.
async fn discard_sessions(_: CreateDeck, DbConn(mut conn): DbConn) -> Result<StatusCode, AppError> {
    store::discard_sessions(&mut conn).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Which of a session's cards are still to be studied.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CardsLeftQuery {
    /// The end of the learner's day: only cards due before it are studied.
    due_before: DateTime<Utc>,
}

/// A new card as the preview shows it, by its type: both sides, and nothing
/// the preview leaves out.
#[derive(Serialize)]
#[serde(
    tag = "type",
    rename_all = "UPPERCASE",
    rename_all_fields = "camelCase"
)]
enum IntroducedCard {
    Simple {
        id: String,
        front_text: String,
        back_text: String,
    },
    Vocabulary {
        id: String,
        /// The German word.
        word: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        hungarian: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        english: Option<String>,
        /// Every example, chosen or not.
        examples: Vec<IntroducedExample>,
    },
    Speech {
        id: String,
        /// Every sentence, chosen or not.
        examples: Vec<IntroducedExample>,
    },
    Grammar {
        id: String,
        /// Every sentence, chosen or not, its gaps in square brackets.
        examples: Vec<IntroducedExample>,
    },
}

/// A sentence of a previewed card with its translations.
#[derive(Serialize)]
struct IntroducedExample {
    german: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    hungarian: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    english: Option<String>,
}

impl From<store::StoredExample> for IntroducedExample {
    fn from(example: store::StoredExample) -> Self {
        Self {
            german: example.de,
            hungarian: example.translation.hu,
            english: example.translation.en,
        }
    }
}

/// Every sentence of a card, in its order.
fn introduced_examples(examples: Vec<store::StoredExample>) -> Vec<IntroducedExample> {
    examples.into_iter().map(IntroducedExample::from).collect()
}

impl From<store::NewCard> for IntroducedCard {
    fn from(store::NewCard { id, content }: store::NewCard) -> Self {
        match content {
            store::CardContent::Simple(texts) => Self::Simple {
                id,
                front_text: texts.front_text,
                back_text: texts.back_text,
            },
            store::CardContent::Vocabulary(data) => Self::Vocabulary {
                id,
                word: data.word,
                hungarian: data.translation.hu,
                english: data.translation.en,
                examples: introduced_examples(data.examples),
            },
            store::CardContent::Speech(data) => Self::Speech {
                id,
                examples: introduced_examples(data.examples),
            },
            store::CardContent::Grammar(data) => Self::Grammar {
                id,
                examples: introduced_examples(data.examples),
            },
        }
    }
}

/// The new cards to preview before studying the session, in its order: none
/// when its source starts studying immediately or no new card is left.
async fn introduction(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Path(session_id): extract::Path<String>,
    extract::Query(CardsLeftQuery { due_before }): extract::Query<CardsLeftQuery>,
) -> Result<Json<Vec<IntroducedCard>>, AppError> {
    if !store::session_exists(&mut conn, &session_id).await? {
        return Err(AppError::NotFound);
    }
    let new_cards = store::introduction(&mut conn, &session_id, due_before.naive_utc())
        .await
        .map_err(AppError::internal)?;
    Ok(Json(
        new_cards.into_iter().map(IntroducedCard::from).collect(),
    ))
}

/// A card as the study page shows it, by its type.
#[derive(Serialize)]
#[serde(
    tag = "type",
    rename_all = "UPPERCASE",
    rename_all_fields = "camelCase"
)]
enum StudyCard {
    Simple {
        id: String,
        /// Whether the learner marked it for a closer look.
        flagged: bool,
        front_text: String,
        back_text: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        topic: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        category: Option<String>,
        /// Whether the learner practises typing the answer.
        typing_practice: bool,
        /// Whether there is a model to check a typed answer with.
        answer_check_available: bool,
    },
    Vocabulary {
        id: String,
        /// Whether the learner marked it for a closer look.
        flagged: bool,
        /// The German word.
        word: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        hungarian: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        word_type: Option<WordType>,
        #[serde(skip_serializing_if = "Option::is_none")]
        gender: Option<Gender>,
        forms: Vec<String>,
        /// The chosen example, if the card has one.
        #[serde(skip_serializing_if = "Option::is_none")]
        example: Option<StudyExample>,
    },
    Speech {
        id: String,
        /// Whether the learner marked it for a closer look.
        flagged: bool,
        /// The chosen sentence, if the card has one.
        #[serde(skip_serializing_if = "Option::is_none")]
        example: Option<StudyExample>,
    },
    Grammar {
        id: String,
        /// Whether the learner marked it for a closer look.
        flagged: bool,
        /// The chosen sentence, if the card has one, its gaps in square
        /// brackets.
        #[serde(skip_serializing_if = "Option::is_none")]
        example: Option<StudyExample>,
        #[serde(skip_serializing_if = "Option::is_none")]
        grammar_topic: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        hint: Option<String>,
    },
}

/// The sentence a vocabulary, sentence or grammar card shows.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct StudyExample {
    german: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    hungarian: Option<String>,
    /// The example's favourite pictures.
    picture_ids: Vec<String>,
}

/// The sentence a card shows: its first chosen one, with only its favourite
/// pictures. The other sentences never leave the server.
fn chosen_example(examples: Vec<store::StoredExample>) -> Option<StudyExample> {
    examples
        .into_iter()
        .find(|example| example.is_selected)
        .map(|example| StudyExample {
            german: example.de,
            hungarian: example.translation.hu,
            picture_ids: example
                .images
                .into_iter()
                .filter(|image| image.is_favorite)
                .map(|image| image.id)
                .collect(),
        })
}

/// The card to study next, with whose turn it is and the cards left.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct NextCard {
    #[serde(flatten)]
    card: StudyCard,
    /// What is read aloud of its sides.
    audio: spoken::SpokenSides,
    /// Whether it has a text that can be read aloud, also without audio.
    has_spoken_text: bool,
    /// `null` in a session studied alone.
    turn: Option<WireTurn>,
    /// Every card left in the session in its order, this one first.
    queue: Vec<QueuedCard>,
}

/// A card left in the session, with its learning state.
#[derive(Serialize)]
struct QueuedCard {
    id: String,
    state: schedule::CardState,
}

impl From<store::QueuedCard> for QueuedCard {
    fn from(store::QueuedCard { id, state }: store::QueuedCard) -> Self {
        Self { id, state }
    }
}

/// A person of a session studied together: whose turn a card is, or whose
/// results its figures are.
#[derive(Serialize)]
#[serde(tag = "person", rename_all = "UPPERCASE")]
enum WireTurn {
    Learner,
    Partner { id: i32, name: String },
}

impl From<store::Turn> for WireTurn {
    fn from(turn: store::Turn) -> Self {
        match turn {
            store::Turn::Learner => Self::Learner,
            store::Turn::Partner { id, name } => Self::Partner { id, name },
        }
    }
}

impl NextCard {
    fn new(
        store::DueCard {
            id,
            flagged,
            typing_practice,
            content,
            audio,
            has_spoken_text,
            turn,
            queue,
        }: store::DueCard,
        answer_check_available: bool,
    ) -> Self {
        Self {
            card: StudyCard::new(
                id,
                flagged,
                typing_practice,
                answer_check_available,
                content,
            ),
            audio,
            has_spoken_text,
            turn: turn.map(WireTurn::from),
            queue: queue.into_iter().map(QueuedCard::from).collect(),
        }
    }
}

impl StudyCard {
    fn new(
        id: String,
        flagged: bool,
        typing_practice: bool,
        answer_check_available: bool,
        content: store::CardContent,
    ) -> Self {
        match content {
            store::CardContent::Simple(texts) => Self::Simple {
                id,
                flagged,
                front_text: texts.front_text,
                back_text: texts.back_text,
                topic: texts.topic,
                category: texts.category,
                typing_practice,
                answer_check_available,
            },
            store::CardContent::Vocabulary(data) => Self::Vocabulary {
                id,
                flagged,
                word: data.word,
                hungarian: data.translation.hu,
                word_type: data.word_type,
                gender: data.gender,
                forms: data.forms,
                example: chosen_example(data.examples),
            },
            store::CardContent::Speech(data) => Self::Speech {
                id,
                flagged,
                example: chosen_example(data.examples),
            },
            store::CardContent::Grammar(data) => Self::Grammar {
                id,
                flagged,
                example: chosen_example(data.examples),
                grammar_topic: data.grammar_topic,
                hint: data.hint,
            },
        }
    }
}

/// The card to study next: the first in the session's order that is ready and
/// due before the end of the learner's day, with whose turn it is and all the
/// cards left, or `null` when none is left.
async fn next_card(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Path(session_id): extract::Path<String>,
    extract::Query(CardsLeftQuery { due_before }): extract::Query<CardsLeftQuery>,
) -> Result<Json<Option<NextCard>>, AppError> {
    if !store::session_exists(&mut conn, &session_id).await? {
        return Err(AppError::NotFound);
    }
    let Some(card) = store::next_card(&mut conn, &session_id, due_before.naive_utc())
        .await
        .map_err(AppError::internal)?
    else {
        return Ok(Json(None));
    };
    // Only the answers to simple cards are typed.
    let answer_check_available = matches!(card.content, store::CardContent::Simple(_))
        && chat_model_settings::primary_model(&mut conn, ChatTask::AnswerCheck)
            .await?
            .is_some();
    Ok(Json(Some(NextCard::new(card, answer_check_available))))
}

/// How the learner says they remembered a card.
#[derive(Clone, Copy, Deserialize)]
#[serde(rename_all = "UPPERCASE")]
enum Grade {
    /// They did not know it.
    Incorrect,
    /// They knew it.
    Correct,
}

impl From<Grade> for schedule::Rating {
    fn from(grade: Grade) -> Self {
        match grade {
            Grade::Incorrect => Self::Again,
            Grade::Correct => Self::Good,
        }
    }
}

/// A grading of a card the learner studied.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Grading {
    card_id: String,
    grade: Grade,
    /// Milliseconds from the card being shown to its answer last revealed.
    reveal_duration_ms: Option<u32>,
    /// The partner whose turn was shown, if it was one's. Only used when the
    /// session no longer exists; otherwise the session knows whose turn it is.
    learning_partner_id: Option<i32>,
}

/// Schedules the card from how the learner remembered it, records the grading
/// and moves the card to the back of the session. Only the session's cards
/// ready to study can be graded. A card shown before its session was discarded
/// can still be graded afterwards.
async fn grade(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Path(session_id): extract::Path<String>,
    extract::Json(Grading {
        card_id,
        grade,
        reveal_duration_ms,
        learning_partner_id,
    }): extract::Json<Grading>,
) -> Result<StatusCode, AppError> {
    let now = Utc::now();
    let graded = store::grade(
        &mut conn,
        &session_id,
        &card_id,
        grade.into(),
        reveal_duration_ms,
        learning_partner_id,
        now,
    )
    .await
    .map_err(AppError::internal)?;
    if !graded {
        return Err(AppError::NotFound);
    }
    Ok(StatusCode::NO_CONTENT)
}

/// A card the learner puts off for now.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Skip {
    card_id: String,
}

/// Moves the card behind the session's other cards without grading it.
async fn skip(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Path(session_id): extract::Path<String>,
    extract::Json(Skip { card_id }): extract::Json<Skip>,
) -> Result<StatusCode, AppError> {
    if !store::skip(&mut conn, &session_id, &card_id).await? {
        return Err(AppError::NotFound);
    }
    Ok(StatusCode::NO_CONTENT)
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct StatisticsQuery {
    /// The start of the learner's day: only gradings since then count.
    day_start: DateTime<Utc>,
}

/// How long the cards took and how many went well, in one block of figures.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SessionFigures {
    /// Whose results these are; `null` for the whole session.
    who: Option<WireTurn>,
    total_time_ms: i64,
    average_time_ms: i64,
    good: usize,
    struggled: usize,
    /// The share of good results, in whole percents.
    accuracy: usize,
}

impl From<store::SessionFigures> for SessionFigures {
    fn from(store::SessionFigures { who, figures }: store::SessionFigures) -> Self {
        Self {
            who: who.map(WireTurn::from),
            total_time_ms: figures.total_time_ms,
            average_time_ms: figures.average_time_ms,
            good: figures.good,
            struggled: figures.struggled,
            accuracy: figures.accuracy,
        }
    }
}

/// How the session went on the learner's day: one entry per block of figures,
/// in the order they are shown, for each person who graded a card in a session
/// studied together, else for the whole session.
async fn session_statistics(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Path(session_id): extract::Path<String>,
    extract::Query(StatisticsQuery { day_start }): extract::Query<StatisticsQuery>,
) -> Result<Json<Vec<SessionFigures>>, AppError> {
    let statistics = store::session_statistics(&mut conn, &session_id, day_start.naive_utc())
        .await
        .map_err(AppError::internal)?
        .ok_or(AppError::NotFound)?;
    Ok(Json(
        statistics.into_iter().map(SessionFigures::from).collect(),
    ))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct StruggledCardsExport {
    /// The start of the learner's day: only gradings since then count.
    day_start: DateTime<Utc>,
    /// What the learner's own pages are headed after studying together.
    learner_name: String,
}

/// A PDF of the session's cards struggled with on the learner's day, made from
/// the cards as they are now, or no content when there is none. After studying
/// together each person has pages of their own. It only reads.
async fn export_struggled_cards(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Path(session_id): extract::Path<String>,
    extract::Json(StruggledCardsExport {
        day_start,
        learner_name,
    }): extract::Json<StruggledCardsExport>,
) -> Result<Response, AppError> {
    let struggled = store::struggled_cards(&mut conn, &session_id, day_start.naive_utc())
        .await
        .map_err(AppError::internal)?
        .ok_or(AppError::NotFound)?;
    let sheets = struggled_cards::sheets(struggled, day_start.date_naive(), &learner_name);
    if sheets.is_empty() {
        return Ok(StatusCode::NO_CONTENT.into_response());
    }
    let pdf = pdf::render(&sheets).map_err(AppError::internal)?;
    Ok(([(header::CONTENT_TYPE, "application/pdf")], pdf).into_response())
}
