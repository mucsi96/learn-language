use diesel::{ExpressionMethods, QueryDsl, Queryable, Selectable, SelectableHelper};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::learning_partners;

#[derive(Queryable, Selectable)]
#[diesel(table_name = learning_partners)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct Partner {
    pub id: i32,
    pub name: String,
}

/// Every partner in the order they were added: identifiers only grow.
pub async fn list(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<Partner>> {
    learning_partners::table
        .order(learning_partners::id)
        .select(Partner::as_select())
        .load(conn)
        .await
}

/// Adds a partner named `name`.
pub async fn add(conn: &mut AsyncPgConnection, name: &str) -> diesel::QueryResult<Partner> {
    diesel::insert_into(learning_partners::table)
        .values(learning_partners::name.eq(name))
        .returning(Partner::as_returning())
        .get_result(conn)
        .await
}

/// Deletes the partner `id`, telling whether there was one.
pub async fn delete(conn: &mut AsyncPgConnection, id: i32) -> diesel::QueryResult<bool> {
    let deleted = diesel::delete(learning_partners::table.find(id))
        .execute(conn)
        .await?;
    Ok(deleted > 0)
}
