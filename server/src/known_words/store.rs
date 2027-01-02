use diesel::{ExpressionMethods, QueryDsl, SelectableHelper};
use diesel_async::{AsyncConnection, AsyncPgConnection, RunQueryDsl};

use super::{KnownWord, NewWord};
use crate::schema::learn_language::known_words;

/// Words per insert statement: each binds two parameters, and PostgreSQL
/// accepts at most 65,535 of them in one statement.
const INSERT_CHUNK: usize = 10_000;

/// Every known word, in no particular order.
pub(super) async fn list(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<KnownWord>> {
    known_words::table
        .select(KnownWord::as_select())
        .load(conn)
        .await
}

/// The German word of every known word, in no particular order.
pub async fn words(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<String>> {
    known_words::table
        .select(known_words::word)
        .load(conn)
        .await
}

/// Adds the words that are not known yet, all or none of them, and returns how
/// many that were. A word already known keeps its translation.
pub(super) async fn add(
    conn: &mut AsyncPgConnection,
    words: &[NewWord],
) -> diesel::QueryResult<usize> {
    conn.transaction(async |conn| {
        let mut added = 0;
        for chunk in words.chunks(INSERT_CHUNK) {
            added += diesel::insert_into(known_words::table)
                .values(chunk)
                .on_conflict_do_nothing()
                .execute(conn)
                .await?;
        }
        Ok(added)
    })
    .await
}

/// Deletes the word `id`, if there is one.
pub async fn delete(conn: &mut AsyncPgConnection, id: i32) -> diesel::QueryResult<()> {
    diesel::delete(known_words::table.find(id))
        .execute(conn)
        .await?;
    Ok(())
}

/// Deletes the German word `word` as it is stored, if it is known.
pub(super) async fn delete_word(
    conn: &mut AsyncPgConnection,
    word: &str,
) -> diesel::QueryResult<()> {
    diesel::delete(known_words::table.filter(known_words::word.eq(word)))
        .execute(conn)
        .await?;
    Ok(())
}

/// Deletes every word.
pub async fn clear(conn: &mut AsyncPgConnection) -> diesel::QueryResult<()> {
    diesel::delete(known_words::table).execute(conn).await?;
    Ok(())
}
