use diesel::{QueryDsl, Queryable, Selectable, SelectableHelper};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::sources;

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

/// Every source, by id (legacy `findAllByOrderByIdAsc`).
pub async fn all(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<SourceRow>> {
    sources::table
        .order(sources::id)
        .select(SourceRow::as_select())
        .load(conn)
        .await
}
