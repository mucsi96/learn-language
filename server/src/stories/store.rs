use std::collections::HashMap;

use diesel::upsert::excluded;
use diesel::{AnyJsonExpressionMethods, ExpressionMethods, OptionalExtension, QueryDsl, Queryable};
use diesel_async::{AsyncPgConnection, RunQueryDsl};
use serde_json::{Value, json};
use uuid::Uuid;

use super::storage::Story;
use crate::schema::learn_language::content_items;
use crate::sources::CollectionPath;

/// Remembers the `stories` of a collection, which are ordered by folder, with their titles.
/// One that was remembered before keeps everything else. The identifier and the status of
/// each, by its folder.
pub async fn remember(
    conn: &mut AsyncPgConnection,
    collection: &CollectionPath,
    stories: &[Story],
) -> diesel::QueryResult<HashMap<String, (Uuid, String)>> {
    if stories.is_empty() {
        return Ok(HashMap::new());
    }
    // In the order of their folders, so that two requests at once never wait for each other.
    let rows: Vec<_> = stories
        .iter()
        .map(|story| {
            (
                content_items::id.eq(Uuid::new_v4()),
                content_items::collection_path.eq(collection.as_str()),
                content_items::external_id.eq(&story.folder),
                content_items::descriptor.eq(json!({ "title": story.title })),
            )
        })
        .collect();
    let remembered: Vec<(String, Uuid, String)> = diesel::insert_into(content_items::table)
        .values(rows)
        .on_conflict((content_items::collection_path, content_items::external_id))
        .do_update()
        .set(content_items::descriptor.eq(excluded(content_items::descriptor)))
        .returning((
            content_items::external_id,
            content_items::id,
            content_items::status,
        ))
        .get_results(conn)
        .await?;
    Ok(remembered
        .into_iter()
        .map(|(folder, id, status)| (folder, (id, status)))
        .collect())
}

/// What is remembered of one story.
#[derive(Queryable)]
pub struct RememberedStory {
    /// As it was last listed.
    pub title: String,
    pub status: String,
    /// What was prepared; none until then.
    pub preparation: Option<Value>,
}

/// The story `id`, if there is one in the folder of `collection`.
pub async fn find(
    conn: &mut AsyncPgConnection,
    collection: &CollectionPath,
    id: Uuid,
) -> diesel::QueryResult<Option<RememberedStory>> {
    content_items::table
        .find(id)
        .filter(content_items::collection_path.eq(collection.as_str()))
        .select((
            content_items::descriptor.retrieve_as_text("title"),
            content_items::status,
            content_items::preparation,
        ))
        .first(conn)
        .await
        .optional()
}
