use diesel::collation::Custom;
use diesel::{
    ExpressionMethods, OptionalExtension, QueryDsl, SelectableHelper, TextExpressionMethods,
};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use super::SourceGroup;
use crate::schema::learn_language::source_groups;

/// PostgreSQL's built-in German order: case does not separate names, and "Ü"
/// stands next to "U". Quoted, because the name goes into the SQL as it is.
const GERMAN_ORDER: Custom = Custom(r#""de-x-icu""#);

/// Every group, by name.
pub async fn list(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<SourceGroup>> {
    source_groups::table
        .select(SourceGroup::as_select())
        .order(source_groups::name.collate(GERMAN_ORDER))
        .load(conn)
        .await
}

/// Adds a group, or returns `None` and changes nothing when its identifier or
/// name is taken.
pub async fn add(
    conn: &mut AsyncPgConnection,
    id: &str,
    name: &str,
) -> diesel::QueryResult<Option<SourceGroup>> {
    diesel::insert_into(source_groups::table)
        .values((source_groups::id.eq(id), source_groups::name.eq(name)))
        .on_conflict_do_nothing()
        .returning(SourceGroup::as_returning())
        .get_result(conn)
        .await
        .optional()
}

/// Deletes the group `id`, if there is one.
pub async fn delete(conn: &mut AsyncPgConnection, id: &str) -> diesel::QueryResult<()> {
    diesel::delete(source_groups::table.find(id))
        .execute(conn)
        .await?;
    Ok(())
}
