use chrono::NaiveDateTime;
use diesel::{Insertable, QueryDsl, Queryable, Selectable, SelectableHelper};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::api_tokens;

/// What is listed of a token: everything but the encrypted token itself.
#[derive(Queryable, Selectable)]
#[diesel(table_name = api_tokens)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct TokenListing {
    pub id: i32,
    pub name: String,
    pub scope: String,
    /// UTC.
    pub created_at: NaiveDateTime,
}

#[derive(Insertable)]
#[diesel(table_name = api_tokens)]
pub struct NewToken<'a> {
    pub name: &'a str,
    pub scope: &'a str,
    pub encrypted_token: &'a str,
    /// UTC.
    pub created_at: NaiveDateTime,
}

/// Every token in the order they were generated: identifiers only grow.
pub async fn list(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<TokenListing>> {
    api_tokens::table
        .order(api_tokens::id)
        .select(TokenListing::as_select())
        .load(conn)
        .await
}

pub async fn add(conn: &mut AsyncPgConnection, token: NewToken<'_>) -> diesel::QueryResult<()> {
    diesel::insert_into(api_tokens::table)
        .values(token)
        .execute(conn)
        .await?;
    Ok(())
}

/// Deletes the token `id`, if there is one.
pub async fn delete(conn: &mut AsyncPgConnection, id: i32) -> diesel::QueryResult<()> {
    diesel::delete(api_tokens::table.find(id))
        .execute(conn)
        .await?;
    Ok(())
}
