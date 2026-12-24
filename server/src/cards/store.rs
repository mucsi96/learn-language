use diesel::{ExpressionMethods, QueryDsl};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::cards;

/// A card that is still being written and is not offered for study.
const DRAFT: &str = "DRAFT";

/// How many of the source's cards are ready to study, i.e. are not drafts.
pub async fn count_ready(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> diesel::QueryResult<i64> {
    cards::table
        .filter(cards::source_id.eq(source_id))
        .filter(cards::readiness.ne(DRAFT))
        .count()
        .get_result(conn)
        .await
}
