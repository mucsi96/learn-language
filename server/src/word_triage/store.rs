use chrono::{NaiveDateTime, TimeDelta};
use diesel::dsl::count_star;
use diesel::{
    ExpressionMethods, Insertable, OptionalExtension, QueryDsl, Queryable, TextExpressionMethods,
    WindowExpressionMethods,
};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use super::Word;
use crate::db::GERMAN_ORDER;
use crate::schema::learn_language::word_import_candidates;

/// How long a word waits from when it was uploaded.
const WAITING_TIME: TimeDelta = TimeDelta::days(14);

/// The status of a word the learner has not decided on yet.
const PENDING: &str = "PENDING";

/// Words per insert statement: each binds eight parameters, and PostgreSQL accepts at
/// most 65,535 of them in one statement.
const INSERT_CHUNK: usize = 5_000;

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

/// Deletes the words of the source `source_id` that no longer wait because of their age.
pub async fn delete_expired_at(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    now: NaiveDateTime,
) -> diesel::QueryResult<()> {
    diesel::delete(
        word_import_candidates::table
            .filter(word_import_candidates::source_id.eq(source_id))
            .filter(word_import_candidates::created_at.le(now - WAITING_TIME)),
    )
    .execute(conn)
    .await?;
    Ok(())
}

/// The words the learner has not decided on yet at the source `source_id`, in no
/// particular order. Expired ones are among them until they are deleted.
pub async fn waiting_lemmas(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> diesel::QueryResult<Vec<String>> {
    word_import_candidates::table
        .filter(word_import_candidates::source_id.eq(source_id))
        .filter(word_import_candidates::status.eq(PENDING))
        .select(word_import_candidates::lemma)
        .load(conn)
        .await
}

#[derive(Insertable)]
#[diesel(table_name = word_import_candidates)]
struct WaitingRow<'a> {
    source_id: &'a str,
    lemma: &'a str,
    word_type: Option<&'a str>,
    article: Option<&'a str>,
    occurrence_count: i32,
    examples: serde_json::Value,
    status: &'a str,
    created_at: NaiveDateTime,
}

/// Has the `words` wait at the source `source_id` from `now` on; call it inside a
/// transaction. None of them may wait there already.
pub async fn add(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    words: &[Word],
    now: NaiveDateTime,
) -> diesel::QueryResult<()> {
    for chunk in words.chunks(INSERT_CHUNK) {
        let rows: Vec<_> = chunk
            .iter()
            .map(|word| WaitingRow {
                source_id,
                lemma: &word.lemma,
                word_type: word.word_type.as_deref(),
                article: word.article.as_deref(),
                occurrence_count: word.count,
                examples: word.sentences.as_slice().into(),
                status: PENDING,
                created_at: now,
            })
            .collect();
        diesel::insert_into(word_import_candidates::table)
            .values(rows)
            .execute(conn)
            .await?;
    }
    Ok(())
}
