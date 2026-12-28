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

/// What decides whether a request's token is accepted, and for what.
#[derive(Queryable, Selectable)]
#[diesel(table_name = api_tokens)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct Credential {
    pub scope: String,
    pub encrypted_token: String,
}

/// Every token in the order they were generated: identifiers only grow.
pub async fn list(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<TokenListing>> {
    api_tokens::table
        .order(api_tokens::id)
        .select(TokenListing::as_select())
        .load(conn)
        .await
}

/// The credential of every token, in no particular order. The same token is
/// encrypted differently each time, so it cannot be looked up by its value.
pub async fn credentials(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<Credential>> {
    api_tokens::table
        .select(Credential::as_select())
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
