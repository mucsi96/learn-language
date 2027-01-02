use std::collections::HashMap;

use diesel::ExpressionMethods;
use diesel::upsert::excluded;
use diesel_async::{AsyncPgConnection, RunQueryDsl};
use serde_json::json;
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
