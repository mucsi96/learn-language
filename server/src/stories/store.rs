use std::collections::HashMap;
use std::time::Duration;

use chrono::{DateTime, Utc};
use diesel::upsert::excluded;
use diesel::{
    AnyJsonExpressionMethods, AsChangeset, ExpressionMethods, NullableExpressionMethods,
    OptionalExtension, PgJsonbExpressionMethods, QueryDsl, Queryable, Selectable, SelectableHelper,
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
    let remembered: Vec<(String, (Uuid, String))> = diesel::insert_into(content_items::table)
        .values(rows)
        .on_conflict((content_items::collection_path, content_items::external_id))
        .do_update()
        .set(content_items::descriptor.eq(excluded(content_items::descriptor)))
        .returning((
            content_items::external_id,
            (content_items::id, content_items::status),
        ))
        .get_results(conn)
        .await?;
    Ok(remembered.into_iter().collect())
}

/// What is remembered of one story.
pub struct RememberedStory {
    /// As it was last listed.
    pub title: String,
    pub status: String,
    /// What was prepared; none until the story is, even if its text is already kept.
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
    type Row = (String, String, Option<Value>, Option<String>);
    let found: Option<Row> = content_items::table
        .find(id)
        .filter(content_items::collection_path.eq(collection.as_str()))
        .select((
            content_items::descriptor.retrieve_as_text("title"),
            content_items::status,
            content_items::preparation,
            content_items::error,
        ))
        .first(conn)
        .await
        .optional()?;
    Ok(
        found.map(|(title, status, preparation, error)| RememberedStory {
            title,
            preparation: preparation.filter(|_| status == PREPARED),
            status,
            error,
        }),
    )
}

/// A story that only the holder of the `token` prepares.
#[derive(Clone, Queryable, Selectable)]
#[diesel(table_name = content_items)]
pub struct Claim {
    pub id: Uuid,
    #[diesel(select_expression = content_items::lease_token.assume_not_null())]
    token: Uuid,
    #[diesel(column_name = collection_path, deserialize_as = String)]
    pub collection: CollectionPath,
    /// The name of the story's own folder.
    #[diesel(column_name = external_id)]
    pub folder: String,
    /// As it was last listed.
    #[diesel(select_expression = content_items::descriptor.retrieve_as_text("title"))]
    pub title: String,
    /// Its text without the title, if it was read before.
    #[diesel(select_expression = content_items::preparation.retrieve_as_text("transcript").nullable())]
    pub transcript: Option<String>,
}

/// What claiming changes of a story.
#[derive(AsChangeset)]
#[diesel(table_name = content_items, treat_none_as_null = true)]
struct Claiming {
    status: &'static str,
    lease_token: Option<Uuid>,
    lease_until: Option<DateTime<Utc>>,
    error: Option<String>,
}

impl Claiming {
    /// For one new holder, from `now` on for as long as `lease`.
    fn new(now: DateTime<Utc>, lease: Duration) -> Self {
        Self {
            status: PREPARING,
            lease_token: Some(Uuid::new_v4()),
            lease_until: Some(now + lease),
            error: None,
        }
    }
}

/// Claims the story `id` in the folder of `collection` for preparing it within `lease`. None
/// when there is no such story, or when it is prepared or being prepared. One whose
/// preparation was interrupted is left to `claim_interrupted`.
pub async fn claim(
    conn: &mut AsyncPgConnection,
    collection: &CollectionPath,
    id: Uuid,
    lease: Duration,
) -> diesel::QueryResult<Option<Claim>> {
    diesel::update(content_items::table.find(id))
        .filter(content_items::collection_path.eq(collection.as_str()))
        .filter(content_items::status.eq_any([UNPREPARED, FAILED]))
        .set(Claiming::new(Utc::now(), lease))
        .returning(Claim::as_returning())
        .get_result(conn)
        .await
        .optional()
}

/// Claims every story whose preparation was interrupted, as by a restart, for preparing it
/// within `lease`: nobody finished it before the lease ended.
pub async fn claim_interrupted(
    conn: &mut AsyncPgConnection,
    lease: Duration,
) -> diesel::QueryResult<Vec<Claim>> {
    let now = Utc::now();
    diesel::update(content_items::table)
        .filter(content_items::status.eq(PREPARING))
        .filter(content_items::lease_until.le(now))
        .set(Claiming::new(now, lease))
        .returning(Claim::as_returning())
        .get_results(conn)
        .await
}

/// Claims the first story, by the folders, whose words were picked by rules of a lower version
/// than `rules_version`, for preparing it again within `lease`. Its words are removed, and its
/// text stays. None when there is no such story.
pub async fn claim_outdated(
    conn: &mut AsyncPgConnection,
    rules_version: i32,
    lease: Duration,
) -> diesel::QueryResult<Option<Claim>> {
    let outdated = diesel::alias!(content_items as outdated);
    // One that another server is claiming right now is skipped.
    let first = outdated
        .filter(outdated.field(content_items::status).eq(PREPARED))
        .filter(
            outdated
                .field(content_items::rules_version)
                .lt(rules_version),
        )
        .order(outdated.fields((content_items::collection_path, content_items::external_id)))
        .select(outdated.field(content_items::id))
        .limit(1)
        .for_update()
        .skip_locked();
    diesel::update(content_items::table)
        .filter(content_items::id.nullable().eq(first.single_value()))
        .set((
            Claiming::new(Utc::now(), lease),
            content_items::preparation.eq(content_items::preparation.remove("words")),
        ))
        .returning(Claim::as_returning())
        .get_result(conn)
        .await
        .optional()
}

/// Keeps the text of the claimed story, without its title, for every later preparation.
/// Nothing changes when somebody else has claimed the story since.
pub async fn keep_text(
    conn: &mut AsyncPgConnection,
    claim: &Claim,
    transcript: &str,
) -> diesel::QueryResult<()> {
    diesel::update(content_items::table.find(claim.id))
        .filter(content_items::lease_token.eq(claim.token))
        .set(content_items::preparation.eq(json!({ "transcript": transcript })))
        .execute(conn)
        .await?;
    Ok(())
}

/// Remembers how preparing the claimed story ended: with what was prepared, by the rules of
/// `rules_version`, or with the reason why it failed, which leaves the text that is kept.
/// Nothing changes when somebody else has claimed it since.
pub async fn finish(
    conn: &mut AsyncPgConnection,
    claim: &Claim,
    rules_version: i32,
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
            // None changes nothing.
            preparation.map(|preparation| {
                (
                    content_items::preparation.eq(preparation),
                    content_items::rules_version.eq(rules_version),
                )
            }),
            content_items::error.eq(error),
            content_items::lease_token.eq(None::<Uuid>),
            content_items::lease_until.eq(None::<DateTime<Utc>>),
        ))
        .execute(conn)
        .await?;
    Ok(())
}
