use chrono::NaiveDateTime;
use diesel::{AsChangeset, OptionalExtension, QueryDsl, QueryResult};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::{cards, learning_partners, review_logs};

/// The card's source and stored data; `None` when there is no such card.
pub async fn find(
    conn: &mut AsyncPgConnection,
    card_id: &str,
) -> QueryResult<Option<(String, serde_json::Value)>> {
    cards::table
        .find(card_id)
        .select((cards::source_id, cards::data))
        .first(conn)
        .await
        .optional()
}

/// The columns a card update writes; `None` leaves a column as it is.
#[derive(Debug, AsChangeset)]
#[diesel(table_name = cards)]
pub struct CardChanges {
    pub data: serde_json::Value,
    pub due: Option<NaiveDateTime>,
    pub stability: Option<f32>,
    pub difficulty: Option<f32>,
    pub elapsed_days: Option<f32>,
    pub scheduled_days: Option<f32>,
    pub learning_steps: Option<i32>,
    pub reps: Option<i32>,
    pub lapses: Option<i32>,
    pub state: Option<String>,
    pub last_review: Option<NaiveDateTime>,
}

pub async fn update(
    conn: &mut AsyncPgConnection,
    card_id: &str,
    changes: &CardChanges,
) -> QueryResult<usize> {
    diesel::update(cards::table.find(card_id))
        .set(changes)
        .execute(conn)
        .await
}

/// Whether the learning partner exists.
pub async fn partner_exists(conn: &mut AsyncPgConnection, partner_id: i32) -> QueryResult<bool> {
    learning_partners::table
        .find(partner_id)
        .select(learning_partners::id)
        .first::<i32>(conn)
        .await
        .optional()
        .map(|found| found.is_some())
}

/// A `review_logs` row; `last_elapsed_days` is never written.
#[derive(Debug, diesel::Insertable)]
#[diesel(table_name = review_logs)]
pub struct NewReviewLog<'a> {
    pub card_id: &'a str,
    pub learning_partner_id: Option<i32>,
    pub rating: i32,
    pub state: &'a str,
    pub due: NaiveDateTime,
    pub stability: f64,
    pub difficulty: f64,
    pub elapsed_days: f64,
    pub scheduled_days: f64,
    pub learning_steps: Option<i32>,
    pub review: NaiveDateTime,
    pub review_duration: Option<i64>,
}

pub async fn insert_review_log(
    conn: &mut AsyncPgConnection,
    log: &NewReviewLog<'_>,
) -> QueryResult<usize> {
    diesel::insert_into(review_logs::table)
        .values(log)
        .execute(conn)
        .await
}
