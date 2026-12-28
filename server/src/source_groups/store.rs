use diesel::{
    ExpressionMethods, OptionalExtension, QueryDsl, Queryable, Selectable, SelectableHelper,
};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::source_groups;

#[derive(Queryable, Selectable)]
#[diesel(table_name = source_groups)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct Group {
    pub id: String,
    pub name: String,
}

/// Every group, in no particular order.
pub async fn list(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<Group>> {
    source_groups::table
        .select(Group::as_select())
        .load(conn)
        .await
}

/// Adds a group, or returns `None` and changes nothing when its identifier or
/// name is taken.
pub async fn add(
    conn: &mut AsyncPgConnection,
    id: &str,
    name: &str,
) -> diesel::QueryResult<Option<Group>> {
    diesel::insert_into(source_groups::table)
        .values((source_groups::id.eq(id), source_groups::name.eq(name)))
        .on_conflict_do_nothing()
        .returning(Group::as_returning())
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
