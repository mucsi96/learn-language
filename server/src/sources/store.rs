use diesel::upsert::excluded;
use diesel::{
    ExpressionMethods, Insertable, OptionalExtension, QueryDsl, Queryable, Selectable,
    SelectableHelper,
};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use super::{NewSource, SourceChanges, stored_card_types};
use crate::schema::learn_language::sources;

#[derive(Queryable, Selectable)]
#[diesel(table_name = sources)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct Source {
    pub id: String,
    pub name: Option<String>,
    pub language_level: Option<String>,
    /// The card types, comma-separated.
    pub card_types: String,
    pub source_type: Option<String>,
    pub ai_language: String,
    pub typing_practice: bool,
}

/// Every source, in no particular order.
pub async fn list(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<Source>> {
    sources::table.select(Source::as_select()).load(conn).await
}

/// The source with the identifier `id`, if there is one.
pub async fn find(conn: &mut AsyncPgConnection, id: &str) -> diesel::QueryResult<Option<Source>> {
    sources::table
        .find(id)
        .select(Source::as_select())
        .first(conn)
        .await
        .optional()
}

#[derive(Insertable)]
#[diesel(table_name = sources)]
struct SourceRow<'a> {
    id: &'a str,
    name: &'a str,
    source_type: &'a str,
    card_types: String,
    language_level: &'a str,
    typing_practice: bool,
    card_limit: i32,
    new_card_limit: i32,
    new_card_introduction: &'a str,
    ai_language: &'a str,
}

/// Saves `source` under its identifier. A source that already has the
/// identifier gets the new values; its other columns and its cards are kept.
pub async fn save(conn: &mut AsyncPgConnection, source: &NewSource) -> diesel::QueryResult<Source> {
    let row = SourceRow {
        id: &source.id,
        name: &source.name,
        source_type: source.source_type.as_str(),
        card_types: stored_card_types(&source.card_types),
        language_level: source.language_level.as_str(),
        typing_practice: source.typing_practice,
        card_limit: source.card_limit,
        new_card_limit: source.new_card_limit,
        new_card_introduction: source.new_card_introduction.as_str(),
        ai_language: source.ai_language.as_str(),
    };
    diesel::insert_into(sources::table)
        .values(&row)
        .on_conflict(sources::id)
        .do_update()
        .set((
            sources::name.eq(excluded(sources::name)),
            sources::source_type.eq(excluded(sources::source_type)),
            sources::card_types.eq(excluded(sources::card_types)),
            sources::language_level.eq(excluded(sources::language_level)),
            sources::typing_practice.eq(excluded(sources::typing_practice)),
            sources::card_limit.eq(excluded(sources::card_limit)),
            sources::new_card_limit.eq(excluded(sources::new_card_limit)),
            sources::new_card_introduction.eq(excluded(sources::new_card_introduction)),
            sources::ai_language.eq(excluded(sources::ai_language)),
        ))
        .returning(Source::as_returning())
        .get_result(conn)
        .await
}

/// Writes `changes` to the source `id`, leaving its other columns as they are.
/// Whether there was such a source.
pub async fn update(
    conn: &mut AsyncPgConnection,
    id: &str,
    changes: &SourceChanges,
) -> diesel::QueryResult<bool> {
    let updated = diesel::update(sources::table.find(id))
        .set((
            sources::name.eq(&changes.name),
            sources::card_types.eq(stored_card_types(&changes.card_types)),
            sources::language_level.eq(changes.language_level.as_str()),
            sources::ai_language.eq(changes.ai_language.as_str()),
            sources::typing_practice.eq(changes.typing_practice),
        ))
        .execute(conn)
        .await?;
    Ok(updated > 0)
}
