use chrono::NaiveDateTime;
use diesel::sql_types::{BigInt, Text, Timestamp};
use diesel::{
    AsChangeset, ExpressionMethods, Insertable, QueryDsl, QueryResult, Queryable, QueryableByName,
    Selectable, SelectableHelper,
};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::{
    cards, documents, sources, study_session_cards, study_sessions,
};

/// A `sources` row as stored: enum columns hold the legacy constant names.
#[derive(Queryable, Selectable)]
#[diesel(table_name = sources)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct SourceRow {
    pub id: String,
    pub name: Option<String>,
    pub source_type: Option<String>,
    pub collection_path: Option<String>,
    pub card_types: String,
    pub start_page: Option<i32>,
    pub bookmarked_page: Option<i32>,
    pub language_level: Option<String>,
    pub format_type: Option<String>,
    pub card_limit: Option<i32>,
    pub new_card_limit: Option<i32>,
    pub new_card_introduction: String,
    pub typing_practice: bool,
    pub ai_language: String,
    pub learning_partner_id: Option<i32>,
    pub group_id: Option<String>,
}

/// Every column of a `sources` row, as legacy JPA writes a whole entity:
/// `None` is written as `NULL`, never left to a column default.
#[derive(Debug, PartialEq, Insertable, AsChangeset)]
#[diesel(table_name = sources)]
#[diesel(treat_none_as_default_value = false, treat_none_as_null = true)]
pub struct NewSource {
    pub id: String,
    pub name: Option<String>,
    pub source_type: Option<&'static str>,
    pub collection_path: Option<String>,
    pub start_page: Option<i32>,
    pub bookmarked_page: Option<i32>,
    pub bookmarked_document_id: Option<i32>,
    pub language_level: Option<&'static str>,
    pub card_types: String,
    pub format_type: Option<&'static str>,
    pub card_limit: Option<i32>,
    pub new_card_limit: Option<i32>,
    pub new_card_introduction: &'static str,
    pub typing_practice: bool,
    pub ai_language: &'static str,
    pub learning_partner_id: Option<i32>,
    pub group_id: Option<String>,
}

/// Legacy `sourceRepository.save` with an assigned id (JPA `merge`): inserts
/// the source, or overwrites every column of the stored one.
pub async fn upsert(conn: &mut AsyncPgConnection, source: &NewSource) -> QueryResult<()> {
    diesel::insert_into(sources::table)
        .values(source)
        .on_conflict(sources::id)
        .do_update()
        .set(source)
        .execute(conn)
        .await
        .map(drop)
}

/// A PDF document of the source (`page_number` `NULL`).
pub async fn insert_pdf_document(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    file_name: &str,
) -> QueryResult<()> {
    diesel::insert_into(documents::table)
        .values((
            documents::source_id.eq(source_id),
            documents::file_name.eq(file_name),
            documents::page_number.eq(None::<i32>),
        ))
        .execute(conn)
        .await
        .map(drop)
}

/// Every source, by id (legacy `findAllByOrderByIdAsc`).
pub async fn all(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<SourceRow>> {
    sources::table
        .order(sources::id)
        .select(SourceRow::as_select())
        .load(conn)
        .await
}

/// `(id, source_id)` of every source's study session created since `start`
/// (legacy `createdOnOrAfter`), oldest first.
pub async fn sessions_since(
    conn: &mut AsyncPgConnection,
    start: NaiveDateTime,
) -> QueryResult<Vec<(String, String)>> {
    study_sessions::table
        .filter(study_sessions::created_at.ge(start))
        .order((study_sessions::created_at, study_sessions::id))
        .select((study_sessions::id, study_sessions::source_id))
        .load(conn)
        .await
}

/// A card of a study session as the due count reads it.
pub struct SessionCardRow {
    pub state: String,
    pub readiness: String,
    pub due: NaiveDateTime,
    pub data: serde_json::Value,
}

/// Every card of the session.
pub async fn session_cards(
    conn: &mut AsyncPgConnection,
    session_id: &str,
) -> QueryResult<Vec<SessionCardRow>> {
    let rows = study_session_cards::table
        .inner_join(cards::table)
        .filter(study_session_cards::session_id.eq(session_id))
        .order((study_session_cards::position, study_session_cards::id))
        .select((cards::state, cards::readiness, cards::due, cards::data))
        .load::<(String, String, NaiveDateTime, serde_json::Value)>(conn)
        .await?;
    Ok(rows
        .into_iter()
        .map(|(state, readiness, due, data)| SessionCardRow {
            state,
            readiness,
            due,
            data,
        })
        .collect())
}

/// A row of the legacy due count query.
#[derive(Debug, QueryableByName)]
pub struct DueCountRow {
    #[diesel(sql_type = Text)]
    pub source_id: String,
    #[diesel(sql_type = Text)]
    pub state: String,
    #[diesel(sql_type = BigInt)]
    pub count: i64,
}

/// Legacy `findDueCardCountsGroupedByStateAndSource`, verbatim: per source,
/// the `READY` cards due before `next_start` within the source's card limit
/// (earliest due first), of which only the new card limit's earliest new
/// cards, counted per state. Window functions are outside Diesel's DSL. The
/// `ORDER BY` makes the order legacy's plan produces explicit.
pub async fn due_counts(
    conn: &mut AsyncPgConnection,
    next_start: NaiveDateTime,
) -> QueryResult<Vec<DueCountRow>> {
    diesel::sql_query(
        "WITH ranked_cards AS (
            SELECT c.source_id, c.state, c.due,
                   ROW_NUMBER() OVER (PARTITION BY c.source_id ORDER BY c.due ASC) AS due_row_num,
                   s.card_limit,
                   s.new_card_limit
            FROM learn_language.cards c
            JOIN learn_language.sources s ON c.source_id = s.id
            WHERE c.readiness = 'READY' AND c.due < $1
        ),
        within_card_limit AS (
            SELECT source_id, state, due, new_card_limit
            FROM ranked_cards
            WHERE card_limit IS NULL OR due_row_num <= card_limit
        ),
        state_ranked AS (
            SELECT source_id, state, new_card_limit,
                   ROW_NUMBER() OVER (PARTITION BY source_id, state ORDER BY due ASC) AS state_row_num
            FROM within_card_limit
        )
        SELECT source_id, state, COUNT(*) AS count
        FROM state_ranked
        WHERE new_card_limit IS NULL
           OR state <> 'NEW'
           OR state_row_num <= new_card_limit
        GROUP BY source_id, state
        ORDER BY source_id, state",
    )
    .bind::<Timestamp, _>(next_start)
    .load(conn)
    .await
}
