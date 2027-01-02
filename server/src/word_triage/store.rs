use chrono::{NaiveDateTime, TimeDelta};
use diesel::dsl::count_star;
use diesel::{
    ExpressionMethods, OptionalExtension, QueryDsl, Queryable, TextExpressionMethods,
    WindowExpressionMethods,
};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::db::GERMAN_ORDER;
use crate::schema::learn_language::word_import_candidates;

/// How long a word waits from when it was uploaded.
const WAITING_TIME: TimeDelta = TimeDelta::days(14);

/// The status of a word the learner has not decided on yet.
const PENDING: &str = "PENDING";

/// The word that is next at a source.
#[derive(Queryable)]
pub struct NextWaiting {
    pub lemma: String,
    /// Its example sentences, a JSON array of texts.
    pub examples: serde_json::Value,
    /// How many words wait at the source, with this one.
    pub waiting: i64,
}

/// The word that is next at the source `source_id`, if any waits: the most frequent one,
/// and among equally frequent ones the first in alphabetical order.
pub async fn next_waiting(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    now: NaiveDateTime,
) -> diesel::QueryResult<Option<NextWaiting>> {
    word_import_candidates::table
        .filter(word_import_candidates::source_id.eq(source_id))
        .filter(word_import_candidates::status.eq(PENDING))
        .filter(word_import_candidates::created_at.gt(now - WAITING_TIME))
        .order((
            word_import_candidates::occurrence_count.desc(),
            word_import_candidates::lemma.collate(GERMAN_ORDER),
        ))
        // Counted in the same query, so that the word and the number always match.
        .select((
            word_import_candidates::lemma,
            word_import_candidates::examples,
            count_star().over(),
        ))
        .first(conn)
        .await
        .optional()
}

/// Deletes every word that no longer waits because of its age. Returns how many it deleted.
pub async fn delete_expired(
    conn: &mut AsyncPgConnection,
    now: NaiveDateTime,
) -> diesel::QueryResult<usize> {
    diesel::delete(
        word_import_candidates::table
            .filter(word_import_candidates::created_at.le(now - WAITING_TIME)),
    )
    .execute(conn)
    .await
}
