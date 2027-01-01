use diesel::{
    ExpressionMethods, OptionalExtension, QueryDsl, SelectableHelper, TextExpressionMethods,
};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use super::GrammarTopic;
use crate::db::GERMAN_ORDER;
use crate::schema::learn_language::grammar_topics;

/// Every topic, by name.
pub async fn list(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<GrammarTopic>> {
    grammar_topics::table
        .select(GrammarTopic::as_select())
        .order(grammar_topics::name.collate(GERMAN_ORDER))
        .load(conn)
        .await
}

/// Adds a topic. A taken name is a unique violation.
pub async fn add(conn: &mut AsyncPgConnection, name: &str) -> diesel::QueryResult<GrammarTopic> {
    diesel::insert_into(grammar_topics::table)
        .values(grammar_topics::name.eq(name))
        .returning(GrammarTopic::as_returning())
        .get_result(conn)
        .await
}

/// Renames the topic `id`, or returns `None` when there is none. A taken name is
/// a unique violation.
pub async fn rename(
    conn: &mut AsyncPgConnection,
    id: i32,
    name: &str,
) -> diesel::QueryResult<Option<GrammarTopic>> {
    diesel::update(grammar_topics::table.find(id))
        .set(grammar_topics::name.eq(name))
        .returning(GrammarTopic::as_returning())
        .get_result(conn)
        .await
        .optional()
}

/// Deletes the topic `id`, if there is one.
pub async fn delete(conn: &mut AsyncPgConnection, id: i32) -> diesel::QueryResult<()> {
    diesel::delete(grammar_topics::table.find(id))
        .execute(conn)
        .await?;
    Ok(())
}
