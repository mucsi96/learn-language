use diesel::{QueryDsl, Queryable, Selectable, SelectableHelper};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::sources;

#[derive(Queryable, Selectable)]
#[diesel(table_name = sources)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct Source {
    pub id: String,
    pub name: Option<String>,
    pub language_level: Option<String>,
}

/// Every source, in no particular order.
pub async fn list(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<Source>> {
    sources::table.select(Source::as_select()).load(conn).await
}
