//! The materialized view `card_view` (legacy `CardView`,
//! `CardViewRepository`): the cards with their derived flags. Legacy refreshes
//! it before every read and never on writes, so every read here refreshes it
//! first. Diesel's schema has no views, so the reads are SQL.

use std::collections::HashMap;

use diesel::sql_types::{BigInt, Bool, Text};
use diesel::{QueryResult, QueryableByName};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

/// Legacy `CardViewRepository.refreshCardView`.
async fn refresh(conn: &mut AsyncPgConnection) -> QueryResult<()> {
    diesel::sql_query("REFRESH MATERIALIZED VIEW CONCURRENTLY learn_language.card_view")
        .execute(conn)
        .await
        .map(drop)
}

#[derive(QueryableByName)]
struct Id {
    #[diesel(sql_type = Text)]
    id: String,
}

/// The ids of the source's cards, only the suggested-known ones when asked
/// (legacy `getFilteredCardIds` with `suggestedKnown`). No order, as legacy.
pub async fn ids(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    suggested_known: bool,
) -> QueryResult<Vec<String>> {
    refresh(conn).await?;
    let rows: Vec<Id> = diesel::sql_query(
        "SELECT id FROM learn_language.card_view
         WHERE source_id = $1 AND ($2 = false OR is_suggested_known)",
    )
    .bind::<Text, _>(source_id)
    .bind::<Bool, _>(suggested_known)
    .load(conn)
    .await?;
    Ok(rows.into_iter().map(|row| row.id).collect())
}

#[derive(QueryableByName)]
struct SuggestedKnownCount {
    #[diesel(sql_type = Text)]
    source_id: String,
    #[diesel(sql_type = BigInt)]
    count: i64,
}

/// The number of suggested-known cards per source that has cards (legacy
/// `getSourceStats`' `suggestedKnownCount` over `getSourceCardStats`).
pub async fn suggested_known_counts(
    conn: &mut AsyncPgConnection,
) -> QueryResult<HashMap<String, i64>> {
    refresh(conn).await?;
    let rows: Vec<SuggestedKnownCount> = diesel::sql_query(
        "SELECT c.source_id,
                SUM(CASE WHEN COALESCE(cv.is_suggested_known, false) THEN 1 ELSE 0 END) AS count
         FROM learn_language.cards c
         LEFT JOIN learn_language.card_view cv ON c.id = cv.id
         GROUP BY c.source_id",
    )
    .load(conn)
    .await?;
    Ok(rows
        .into_iter()
        .map(|row| (row.source_id, row.count))
        .collect())
}
