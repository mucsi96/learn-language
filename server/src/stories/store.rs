use std::collections::HashMap;
use std::time::Duration;

use chrono::{DateTime, Utc};
use diesel::upsert::excluded;
use diesel::{
    AnyJsonExpressionMethods, BoolExpressionMethods, ExpressionMethods, OptionalExtension, QueryDsl,
};
use diesel_async::{AsyncPgConnection, RunQueryDsl};
use serde_json::{Value, json};
use uuid::Uuid;

use super::storage::Story;
use crate::schema::learn_language::content_items;
use crate::sources::CollectionPath;

// How far a story is, as it is stored and as the API has it.
const UNPREPARED: &str = "unprepared";
const PREPARING: &str = "preparing";
const PREPARED: &str = "prepared";
const FAILED: &str = "failed";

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
    let remembered: Vec<(String, Uuid, String, Option<DateTime<Utc>>)> =
        diesel::insert_into(content_items::table)
            .values(rows)
            .on_conflict((content_items::collection_path, content_items::external_id))
            .do_update()
            .set(content_items::descriptor.eq(excluded(content_items::descriptor)))
            .returning((
                content_items::external_id,
                content_items::id,
                content_items::status,
                content_items::lease_until,
            ))
            .get_results(conn)
            .await?;
    let now = Utc::now();
    Ok(remembered
        .into_iter()
        .map(|(folder, id, status, lease_until)| {
            (folder, (id, current_status(status, lease_until, now)))
        })
        .collect())
}

/// How far a story with the stored `status` is at the time `now`. One whose preparation was
/// interrupted, as by a restart, was not prepared: nobody works on it any more.
fn current_status(
    status: String,
    lease_until: Option<DateTime<Utc>>,
    now: DateTime<Utc>,
) -> String {
    let is_interrupted = status == PREPARING && lease_until.is_some_and(|until| until <= now);
    if is_interrupted {
        UNPREPARED.to_owned()
    } else {
        status
    }
}

/// What is remembered of one story.
pub struct RememberedStory {
    /// As it was last listed.
    pub title: String,
    pub status: String,
    /// What was prepared; none until then.
    pub preparation: Option<Value>,
    /// Why preparing it failed, if it did.
    pub error: Option<String>,
}

/// The story `id`, if there is one in the folder of `collection`.
pub async fn find(
    conn: &mut AsyncPgConnection,
    collection: &CollectionPath,
    id: Uuid,
) -> diesel::QueryResult<Option<RememberedStory>> {
    type Row = (
        String,
        String,
        Option<DateTime<Utc>>,
        Option<Value>,
        Option<String>,
    );
    let found: Option<Row> = content_items::table
        .find(id)
        .filter(content_items::collection_path.eq(collection.as_str()))
        .select((
            content_items::descriptor.retrieve_as_text("title"),
            content_items::status,
            content_items::lease_until,
            content_items::preparation,
            content_items::error,
        ))
        .first(conn)
        .await
        .optional()?;
    Ok(found.map(
        |(title, status, lease_until, preparation, error)| RememberedStory {
            title,
            status: current_status(status, lease_until, Utc::now()),
            preparation,
            error,
        },
    ))
}

/// A story that only the holder of the `token` prepares.
pub struct Claim {
    pub id: Uuid,
    token: Uuid,
    /// The name of the story's own folder.
    pub folder: String,
    /// As it was last listed.
    pub title: String,
}

/// Claims the story `id` in the folder of `collection` for preparing it within `lease`. None
/// when there is no such story, or when it is prepared or somebody is preparing it.
pub async fn claim(
    conn: &mut AsyncPgConnection,
    collection: &CollectionPath,
    id: Uuid,
    lease: Duration,
) -> diesel::QueryResult<Option<Claim>> {
    let now = Utc::now();
    let token = Uuid::new_v4();
    let is_interrupted = content_items::status
        .eq(PREPARING)
        .and(content_items::lease_until.le(now));
    let claimed: Option<(String, String)> = diesel::update(content_items::table.find(id))
        .filter(content_items::collection_path.eq(collection.as_str()))
        .filter(
            content_items::status
                .eq_any([UNPREPARED, FAILED])
                .or(is_interrupted),
        )
        .set((
            content_items::status.eq(PREPARING),
            content_items::lease_token.eq(token),
            content_items::lease_until.eq(now + lease),
            content_items::error.eq(None::<String>),
        ))
        .returning((
            content_items::external_id,
            content_items::descriptor.retrieve_as_text("title"),
        ))
        .get_result(conn)
        .await
        .optional()?;
    Ok(claimed.map(|(folder, title)| Claim {
        id,
        token,
        folder,
        title,
    }))
}

/// Remembers how preparing the claimed story ended: with what was prepared, or with the
/// reason why it failed. Nothing changes when somebody else has claimed it since.
pub async fn finish(
    conn: &mut AsyncPgConnection,
    claim: &Claim,
    outcome: Result<Value, String>,
) -> diesel::QueryResult<()> {
    let (status, preparation, error) = match outcome {
        Ok(preparation) => (PREPARED, Some(preparation), None),
        Err(reason) => (FAILED, None, Some(reason)),
    };
    diesel::update(content_items::table.find(claim.id))
        .filter(content_items::lease_token.eq(claim.token))
        .set((
            content_items::status.eq(status),
            content_items::preparation.eq(preparation),
            content_items::error.eq(error),
            content_items::lease_token.eq(None::<Uuid>),
            content_items::lease_until.eq(None::<DateTime<Utc>>),
        ))
        .execute(conn)
        .await?;
    Ok(())
}
