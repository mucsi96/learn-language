use diesel::{ExpressionMethods, QueryDsl, SelectableHelper, TextExpressionMethods};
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
