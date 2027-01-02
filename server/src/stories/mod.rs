//! The stories of audio collections. Which ones there are is only known to the storage; the
//! product remembers what makes a story the same one again, and how far it is.

use axum::extract::State;
use axum::routing::get;
use axum::{Json, Router};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::AppState;
use crate::auth::ReadDecks;
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::{extract, sources};

mod storage;
mod store;

use storage::StorageError;
pub use storage::{StorageSettings, StoryStorage, TIMEOUT};

pub fn routes() -> Router<AppState> {
    Router::new().route("/stories", get(list))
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
