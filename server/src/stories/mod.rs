//! The stories of audio collections. Which ones there are is only known to the storage; the
//! product remembers what makes a story the same one again, and how far it is.

use axum::extract::State;
use axum::routing::{get, post};
use axum::{Json, Router};
use diesel_async::AsyncPgConnection;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::AppState;
use crate::ai::AiClient;
use crate::auth::{CreateDeck, ReadDecks};
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::provider_billing::BillingProvider;
use crate::sources::CollectionPath;
use crate::{extract, sources};

mod preparation;
mod question;
mod storage;
mod store;
mod vocabulary;

pub use preparation::{CHECK_PAUSE, finish_interrupted, renew_outdated};
use storage::StorageError;
pub use storage::{StorageSettings, StoryStorage, TIMEOUT};

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/stories", get(list))
        .route("/stories/{id}", get(read))
        .route("/stories/{id}/preparation", post(prepare))
}

impl From<StorageError> for AppError {
    fn from(error: StorageError) -> Self {
        match error {
            StorageError::Incomplete(_) => Self::Conflict(error.to_string().into()),
            StorageError::Failed(_) | StorageError::TimedOut(_) => Self::BadGateway {
                message: "The stories could not be read",
                source: error.into(),
            },
        }
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct StoriesQuery {
    /// The identifier of the audio collection.
    source_id: String,
}

/// A story as the Stories page lists it.
#[derive(Serialize)]
struct ListedStory {
    id: Uuid,
    number: u16,
    title: String,
    status: String,
}

/// What was prepared for a story, as its page shows it.
#[derive(Deserialize, Serialize)]
struct Preparation {
    /// The story's text without its title.
    transcript: String,
    /// The words found, in no particular order.
    words: Vec<Word>,
}

#[derive(Deserialize, Serialize)]
struct Word {
    lemma: String,
    /// Those of the story it was found in.
    sentences: Vec<String>,
}

/// A story as its page shows it.
#[derive(Serialize)]
struct Story {
    id: Uuid,
    title: String,
    status: String,
    /// None until the story is prepared.
    #[serde(flatten)]
    preparation: Option<Preparation>,
    #[serde(flatten)]
    failure: Option<PreparationFailure>,
}

/// Why a story could not be prepared.
#[derive(Serialize)]
struct PreparationFailure {
    reason: String,
    /// Whether the model's provider refused for billing reasons.
    billing: bool,
}

/// The stories that are in the collection's folder now, in no particular order.
async fn list(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
    State(pool): State<DbPool>,
    State(storage): State<StoryStorage>,
    extract::Query(StoriesQuery { source_id }): extract::Query<StoriesQuery>,
) -> Result<Json<Vec<ListedStory>>, AppError> {
    let collection = sources::collection_path(&mut conn, &source_id).await?;
    // The storage may take long, and others need the connection meanwhile.
    drop(conn);
    let stories = storage.stories(&collection).await?;
    let mut conn = pool.get().await?;
    let mut remembered = store::remember(&mut conn, &collection, &stories).await?;
    let listed = stories
        .into_iter()
        // None is left out: each has just been remembered.
        .filter_map(|story| {
            let (id, status) = remembered.remove(&story.folder)?;
            Some(ListedStory {
                id,
                number: story.number,
                title: story.title,
                status,
            })
        })
        .collect();
    Ok(Json(listed))
}

/// A story of the collection as it is remembered, which doesn't need the storage.
async fn read(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Path(id): extract::Path<Uuid>,
    extract::Query(StoriesQuery { source_id }): extract::Query<StoriesQuery>,
) -> Result<Json<Story>, AppError> {
    let collection = sources::collection_path(&mut conn, &source_id).await?;
    Ok(Json(story(&mut conn, &collection, id).await?))
}

/// Starts preparing a story of the collection, unless it is prepared or being prepared.
/// Answers the story as it then is, without waiting for the preparation.
async fn prepare(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    State(pool): State<DbPool>,
    State(ai): State<AiClient>,
    State(storage): State<StoryStorage>,
    extract::Path(id): extract::Path<Uuid>,
    extract::Query(StoriesQuery { source_id }): extract::Query<StoriesQuery>,
) -> Result<Json<Story>, AppError> {
    let collection = sources::collection_path(&mut conn, &source_id).await?;
    // `start` takes its connection itself, and none is kept while waiting for another.
    drop(conn);
    preparation::start(ai, pool.clone(), storage, collection.clone(), id).await?;
    let mut conn = pool.get().await?;
    Ok(Json(story(&mut conn, &collection, id).await?))
}

/// The story `id` of the `collection` as its page shows it.
async fn story(
    conn: &mut AsyncPgConnection,
    collection: &CollectionPath,
    id: Uuid,
) -> Result<Story, AppError> {
    let story = store::find(conn, collection, id)
        .await?
        .ok_or(AppError::NotFound)?;
    let preparation = story
        .preparation
        .map(serde_json::from_value)
        .transpose()
        .map_err(AppError::internal)?;
    Ok(Story {
        id,
        title: story.title,
        status: story.status,
        preparation,
        failure: story.error.map(|reason| PreparationFailure {
            billing: BillingProvider::is_reason(&reason),
            reason,
        }),
    })
}
