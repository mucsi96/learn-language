use diesel::{
    ExpressionMethods, Insertable, OptionalExtension, QueryDsl, Queryable, Selectable,
    SelectableHelper,
};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::voice_configurations;

/// A voice as it is remembered.
#[derive(Queryable, Selectable)]
#[diesel(table_name = voice_configurations)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct StoredVoice {
    pub id: i32,
    /// Its identifier at its provider.
    pub voice_id: String,
    pub model: String,
    pub language: String,
    pub display_name: Option<String>,
    pub is_enabled: bool,
    pub gender: Option<String>,
}

/// Every voice in the order they were added: identifiers only grow.
pub async fn list(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<StoredVoice>> {
    voice_configurations::table
        .order(voice_configurations::id)
        .select(StoredVoice::as_select())
        .load(conn)
        .await
}

/// The voices that may be used to read cards, in the order they were added:
/// those that are enabled and have a gender.
pub async fn usable(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<StoredVoice>> {
    voice_configurations::table
        .filter(voice_configurations::is_enabled.eq(true))
        .filter(voice_configurations::gender.is_not_null())
        .order(voice_configurations::id)
        .select(StoredVoice::as_select())
        .load(conn)
        .await
}

/// The voice `id`, if there is one.
pub async fn find(
    conn: &mut AsyncPgConnection,
    id: i32,
) -> diesel::QueryResult<Option<StoredVoice>> {
    voice_configurations::table
        .find(id)
        .select(StoredVoice::as_select())
        .first(conn)
        .await
        .optional()
}

/// A voice to remember. Unlike a stored one, it always has a gender.
#[derive(Insertable)]
#[diesel(table_name = voice_configurations)]
pub struct NewVoice<'a> {
    pub voice_id: &'a str,
    pub model: &'a str,
    pub language: &'a str,
    pub display_name: Option<&'a str>,
    pub is_enabled: bool,
    pub gender: &'a str,
}

/// Adds a voice, or returns `None` and changes nothing when it is already there
/// for the same language and model.
pub async fn add(
    conn: &mut AsyncPgConnection,
    voice: NewVoice<'_>,
) -> diesel::QueryResult<Option<StoredVoice>> {
    diesel::insert_into(voice_configurations::table)
        .values(voice)
        .on_conflict_do_nothing()
        .returning(StoredVoice::as_returning())
        .get_result(conn)
        .await
        .optional()
}

/// Enables or disables the voice `id`, if there is one.
pub async fn set_enabled(
    conn: &mut AsyncPgConnection,
    id: i32,
    is_enabled: bool,
) -> diesel::QueryResult<()> {
    diesel::update(voice_configurations::table.find(id))
        .set(voice_configurations::is_enabled.eq(is_enabled))
        .execute(conn)
        .await?;
    Ok(())
}

/// Sets the gender of the voice `id`, if there is one.
pub async fn set_gender(
    conn: &mut AsyncPgConnection,
    id: i32,
    gender: &str,
) -> diesel::QueryResult<()> {
    diesel::update(voice_configurations::table.find(id))
        .set(voice_configurations::gender.eq(gender))
        .execute(conn)
        .await?;
    Ok(())
}

/// Deletes the voice `id`, if there is one.
pub async fn delete(conn: &mut AsyncPgConnection, id: i32) -> diesel::QueryResult<()> {
    diesel::delete(voice_configurations::table.find(id))
        .execute(conn)
        .await?;
    Ok(())
}
