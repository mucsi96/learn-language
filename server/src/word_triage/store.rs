use chrono::{NaiveDateTime, TimeDelta};
use diesel::dsl::count;
use diesel::{
    AnyJsonExpressionMethods, BoolExpressionMethods, ExpressionMethods, Insertable,
    NullableExpressionMethods, OptionalExtension, QueryDsl, Queryable, TextExpressionMethods,
};
use diesel_async::{AsyncPgConnection, RunQueryDsl};
use serde::Serialize;

use super::Word;
use super::decisions::Decision;
use crate::db::GERMAN_ORDER;
use crate::schema::learn_language::word_import_candidates;

/// How long a word, and the decision on it, is remembered from when it was uploaded.
const KEEPING_TIME: TimeDelta = TimeDelta::days(14);

/// The status of a word the learner has not decided on yet.
const PENDING: &str = "PENDING";

/// Words per insert statement: each binds eight parameters, and PostgreSQL accepts at
/// most 65,535 of them in one statement.
const INSERT_CHUNK: usize = 5_000;

/// A word that waits for the learner to decide on it, as the app shows it.
#[derive(Queryable, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WaitingWord {
    id: i32,
    lemma: String,
    article: Option<String>,
    word_type: Option<String>,
    /// How often the text has the word.
    count: i32,
    /// The first of its example sentences, if it has any.
    sentence: Option<String>,
}

/// The triage of a source: the words that wait there, and how many were decided.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Queue {
    /// The next one first.
    waiting: Vec<WaitingWord>,
    /// How many words the learner knows already.
    known: usize,
    /// How many words the learner wants a card of.
    new_cards: usize,
}

/// Words that have not expired, whether they wait or are decided.
#[diesel::dsl::auto_type]
fn is_remembered(now: NaiveDateTime) -> _ {
    let expired: NaiveDateTime = now - KEEPING_TIME;
    word_import_candidates::created_at.gt(expired)
}

/// Words that wait, at whichever source, and have not expired.
#[diesel::dsl::auto_type]
fn still_waits(now: NaiveDateTime) -> _ {
    let pending: &'static str = PENDING;
    let remembered: is_remembered = is_remembered(now);
    word_import_candidates::status.eq(pending).and(remembered)
}

/// Words that wait at the source `source_id` and have not expired.
#[diesel::dsl::auto_type]
fn waits_at<'a>(source_id: &'a str, now: NaiveDateTime) -> _ {
    let waits: still_waits = still_waits(now);
    word_import_candidates::source_id.eq(source_id).and(waits)
}

/// How many words wait at every source that has any, by the source's identifier, in no
/// particular order.
pub async fn count_by_source(
    conn: &mut AsyncPgConnection,
    now: NaiveDateTime,
) -> diesel::QueryResult<Vec<(String, i64)>> {
    word_import_candidates::table
        .filter(still_waits(now))
        .group_by(word_import_candidates::source_id)
        .select((
            word_import_candidates::source_id,
            count(word_import_candidates::id),
        ))
        .load(conn)
        .await
}

/// The triage of the source `source_id`. The next word is the most frequent one, and among
/// equally frequent ones the first in alphabetical order.
pub async fn queue(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    now: NaiveDateTime,
) -> diesel::QueryResult<Queue> {
    // All in one statement, so that a word decided meanwhile is not counted twice.
    let words: Vec<(String, WaitingWord)> = word_import_candidates::table
        .filter(word_import_candidates::source_id.eq(source_id))
        .filter(is_remembered(now))
        .order((
            word_import_candidates::occurrence_count.desc(),
            word_import_candidates::lemma.collate(GERMAN_ORDER),
        ))
        .select((
            word_import_candidates::status,
            (
                word_import_candidates::id,
                word_import_candidates::lemma,
                word_import_candidates::article,
                word_import_candidates::word_type,
                word_import_candidates::occurrence_count,
                word_import_candidates::examples
                    .retrieve_as_text(0)
                    .nullable(),
            ),
        ))
        .load(conn)
        .await?;
    let count_as = |decision: Decision| {
        words
            .iter()
            .filter(|(status, _)| status == decision.as_str())
            .count()
    };
    Ok(Queue {
        known: count_as(Decision::Known),
        new_cards: count_as(Decision::Learn),
        waiting: words
            .into_iter()
            .filter(|(status, _)| status == PENDING)
            .map(|(_, word)| word)
            .collect(),
    })
}

/// The word `word_id` and its example sentences as stored, if it waits at the source
/// `source_id`.
pub async fn find(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    word_id: i32,
    now: NaiveDateTime,
) -> diesel::QueryResult<Option<(String, serde_json::Value)>> {
    word_import_candidates::table
        .find(word_id)
        .filter(waits_at(source_id, now))
        .select((
            word_import_candidates::lemma,
            word_import_candidates::examples,
        ))
        .first(conn)
        .await
        .optional()
}

/// Remembers the `decision` on the word `word_id` with what it added: for a known word whether
/// it is new among the known words, and for one to learn the card, if there was none yet.
pub async fn decide(
    conn: &mut AsyncPgConnection,
    word_id: i32,
    decision: Decision,
    known_word_created: Option<bool>,
    card_id: Option<&str>,
) -> diesel::QueryResult<()> {
    diesel::update(word_import_candidates::table.find(word_id))
        .set((
            word_import_candidates::status.eq(decision.as_str()),
            word_import_candidates::known_word_created.eq(known_word_created),
            word_import_candidates::card_id.eq(card_id),
        ))
        .execute(conn)
        .await?;
    Ok(())
}

/// The word `word_id`, whether the decision on it added it to the known words, and the card
/// the decision added, if the word waits at the source `source_id` or was decided there.
pub async fn find_remembered(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    word_id: i32,
    now: NaiveDateTime,
) -> diesel::QueryResult<Option<(String, Option<bool>, Option<String>)>> {
    word_import_candidates::table
        .find(word_id)
        .filter(word_import_candidates::source_id.eq(source_id))
        .filter(is_remembered(now))
        .select((
            word_import_candidates::lemma,
            word_import_candidates::known_word_created,
            word_import_candidates::card_id,
        ))
        .first(conn)
        .await
        .optional()
}

/// Has the word `word_id` wait again, without a decision.
pub async fn forget_decision(
    conn: &mut AsyncPgConnection,
    word_id: i32,
) -> diesel::QueryResult<()> {
    diesel::update(word_import_candidates::table.find(word_id))
        .set((
            word_import_candidates::status.eq(PENDING),
            word_import_candidates::known_word_created.eq(None::<bool>),
            word_import_candidates::card_id.eq(None::<&str>),
        ))
        .execute(conn)
        .await?;
    Ok(())
}

/// Deletes the words of the source `source_id` that the learner has decided on.
pub async fn delete_decided(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> diesel::QueryResult<()> {
    diesel::delete(
        word_import_candidates::table
            .filter(word_import_candidates::source_id.eq(source_id))
            .filter(word_import_candidates::status.ne(PENDING)),
    )
    .execute(conn)
    .await?;
    Ok(())
}

/// Deletes every word that has expired, decided or not. Returns how many it deleted.
pub async fn delete_expired(
    conn: &mut AsyncPgConnection,
    now: NaiveDateTime,
) -> diesel::QueryResult<usize> {
    diesel::delete(
        word_import_candidates::table
            .filter(word_import_candidates::created_at.le(now - KEEPING_TIME)),
    )
    .execute(conn)
    .await
}

/// Deletes the words of the source `source_id` that have expired, decided or not.
pub async fn delete_expired_at(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    now: NaiveDateTime,
) -> diesel::QueryResult<()> {
    diesel::delete(
        word_import_candidates::table
            .filter(word_import_candidates::source_id.eq(source_id))
            .filter(word_import_candidates::created_at.le(now - KEEPING_TIME)),
    )
    .execute(conn)
    .await?;
    Ok(())
}

/// The words of the triage at the source `source_id`, waiting or decided, in no particular
/// order. Expired ones are among them until they are deleted.
pub async fn lemmas(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> diesel::QueryResult<Vec<String>> {
    word_import_candidates::table
        .filter(word_import_candidates::source_id.eq(source_id))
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
/// transaction. None of them may wait or be decided there already.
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
