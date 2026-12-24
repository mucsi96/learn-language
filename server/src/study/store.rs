use chrono::{DateTime, NaiveDateTime, Utc};
use diesel::{
    ExpressionMethods, Insertable, OptionalExtension, QueryDsl, Queryable, Selectable,
    SelectableHelper,
};
use diesel_async::{AsyncConnection, AsyncPgConnection, RunQueryDsl};
use serde::Deserialize;

use super::schedule::{self, CardState, Rating, Schedule};
use crate::cards::store::not_a_draft;
use crate::schema::learn_language::{cards, review_logs};

/// A simple card's texts as stored in `data`.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SimpleTexts {
    pub front_text: String,
    pub back_text: String,
    pub topic: Option<String>,
    pub category: Option<String>,
}

/// A card to study: its identifier and texts.
pub struct DueCard {
    pub id: String,
    pub texts: SimpleTexts,
}

/// The source's card that is ready to study and due earliest, strictly before
/// `due_before` (UTC); ties go to the smaller identifier. `None` when no card
/// is due by then, also for an unknown source.
pub async fn next_card(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    due_before: NaiveDateTime,
) -> Result<Option<DueCard>, NextCardError> {
    let card: Option<(String, serde_json::Value)> = cards::table
        .filter(cards::source_id.eq(source_id))
        .filter(not_a_draft())
        .filter(cards::due.lt(due_before))
        .order((cards::due.asc(), cards::id.asc()))
        .select((cards::id, cards::data))
        .first(conn)
        .await
        .optional()?;
    card.map(|(id, data)| {
        Ok(DueCard {
            id,
            texts: serde_json::from_value(data)?,
        })
    })
    .transpose()
}

/// Reading the next card failed, or its stored texts are not a simple card's.
#[derive(Debug, thiserror::Error)]
pub enum NextCardError {
    #[error(transparent)]
    Database(#[from] diesel::result::Error),
    #[error("stored card texts are unreadable: {0}")]
    Texts(#[from] serde_json::Error),
}

/// A card's schedule as stored, UTC moments without a time zone.
#[derive(Queryable, Selectable)]
#[diesel(table_name = cards)]
#[diesel(check_for_backend(diesel::pg::Pg))]
struct StoredSchedule {
    state: String,
    due: NaiveDateTime,
    stability: f32,
    difficulty: f32,
    elapsed_days: f32,
    scheduled_days: f32,
    learning_steps: i32,
    reps: i32,
    lapses: i32,
    last_review: Option<NaiveDateTime>,
}

impl TryFrom<StoredSchedule> for Schedule {
    type Error = GradeError;

    fn try_from(stored: StoredSchedule) -> Result<Self, Self::Error> {
        Ok(Self {
            state: CardState::parse(&stored.state).ok_or(GradeError::State(stored.state))?,
            due: stored.due.and_utc(),
            stability: stored.stability,
            difficulty: stored.difficulty,
            // Whole days are stored as reals.
            elapsed_days: stored.elapsed_days as u32,
            scheduled_days: stored.scheduled_days as u32,
            learning_steps: stored.learning_steps,
            reps: stored.reps,
            lapses: stored.lapses,
            last_review: stored.last_review.map(|moment| moment.and_utc()),
        })
    }
}

#[derive(Insertable)]
#[diesel(table_name = review_logs)]
struct NewReviewLog<'a> {
    rating: i32,
    review_duration: Option<i64>,
    review: NaiveDateTime,
    card_id: &'a str,
    state: &'static str,
    due: NaiveDateTime,
    stability: f64,
    difficulty: f64,
    elapsed_days: f64,
    last_elapsed_days: Option<f64>,
    scheduled_days: f64,
    learning_steps: Option<i32>,
    learning_partner_id: Option<i32>,
}

/// Grades the card `card_id` with `rating` at `now`, its answer revealed after
/// `reveal_duration_ms` when that is known: schedules it from its
/// stored schedule and records the grading, both or neither. The card is
/// locked meanwhile, so two gradings never schedule from the same state.
/// Returns whether there was such a card ready to study.
pub async fn grade(
    conn: &mut AsyncPgConnection,
    card_id: &str,
    rating: Rating,
    reveal_duration_ms: Option<u32>,
    now: DateTime<Utc>,
) -> Result<bool, GradeError> {
    conn.transaction(async |conn| {
        let stored: Option<StoredSchedule> = cards::table
            .filter(cards::id.eq(card_id))
            .filter(not_a_draft())
            .select(StoredSchedule::as_select())
            .for_update()
            .first(conn)
            .await
            .optional()?;
        let Some(stored) = stored else {
            return Ok(false);
        };
        let next = schedule::review(&stored.try_into()?, rating, now);
        let last_review = next.last_review.map(|moment| moment.naive_utc());

        diesel::update(cards::table.find(card_id))
            .set((
                cards::state.eq(next.state.as_str()),
                cards::due.eq(next.due.naive_utc()),
                cards::stability.eq(next.stability),
                cards::difficulty.eq(next.difficulty),
                cards::elapsed_days.eq(next.elapsed_days as f32),
                cards::scheduled_days.eq(next.scheduled_days as f32),
                cards::learning_steps.eq(next.learning_steps),
                cards::reps.eq(next.reps),
                cards::lapses.eq(next.lapses),
                cards::last_review.eq(last_review),
            ))
            .execute(conn)
            .await?;
        diesel::insert_into(review_logs::table)
            .values(NewReviewLog {
                rating: rating_number(rating),
                review_duration: reveal_duration_ms.map(i64::from),
                review: now.naive_utc(),
                card_id,
                state: next.state.as_str(),
                due: next.due.naive_utc(),
                stability: next.stability.into(),
                difficulty: next.difficulty.into(),
                elapsed_days: next.elapsed_days.into(),
                last_elapsed_days: None,
                scheduled_days: next.scheduled_days.into(),
                learning_steps: Some(next.learning_steps),
                // Gradings are the learner's own until study partners exist.
                learning_partner_id: None,
            })
            .execute(conn)
            .await?;
        Ok(true)
    })
    .await
}

/// A rating as review logs store it: Again 1, Hard 2, Good 3, Easy 4.
fn rating_number(rating: Rating) -> i32 {
    match rating {
        Rating::Again => 1,
        Rating::Hard => 2,
        Rating::Good => 3,
        Rating::Easy => 4,
    }
}

/// Grading failed, or the card's stored state is none the scheduler knows.
#[derive(Debug, thiserror::Error)]
pub enum GradeError {
    #[error(transparent)]
    Database(#[from] diesel::result::Error),
    #[error("stored card state is unknown: {0}")]
    State(String),
}
