//! Completes a draft card and tells the learner how it went as an event stream
//! that lasts as long as the work.

use axum::extract::State;
use axum::response::Sse;
use axum::response::sse::{Event, KeepAlive};
use futures_util::{Stream, stream};
use serde::{Deserialize, Serialize};
use tokio::sync::mpsc;
use tokio::task::JoinSet;

use super::store;
use crate::auth::CreateDeck;
use crate::db::DbPool;
use crate::error::AppError;
use crate::extract;
use crate::sources::CardType;

/// The draft a learner asks to complete.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct CardToComplete {
    id: String,
}

/// What the learner is told about a card's completion. Every stream ends with
/// `Completed` or `Failed`.
#[derive(Serialize)]
#[serde(tag = "type", rename_all = "camelCase")]
enum CompletionEvent {
    Completed {
        /// What the learner knows the card by: a simple card's front.
        text: String,
    },
    Failed {
        /// Why the card stays an unchanged draft, as shown to the learner.
        reason: String,
    },
}

/// Completes a draft. Whatever keeps it from being completed is told as an
/// event, too. When the learner leaves, the stream is dropped and the work
/// with it, so the card stays a draft.
pub async fn complete(
    _: CreateDeck,
    State(pool): State<DbPool>,
    extract::Json(CardToComplete { id }): extract::Json<CardToComplete>,
) -> Sse<impl Stream<Item = Result<Event, axum::Error>>> {
    let (sender, events) = mpsc::channel(1);
    let mut work = JoinSet::new();
    work.spawn(async move {
        let outcome = match complete_draft(&pool, &id).await {
            Ok(text) => CompletionEvent::Completed { text },
            Err(error) => CompletionEvent::Failed {
                reason: error.report().1.to_owned(),
            },
        };
        // Fails only when nobody listens any more.
        let _ = sender.send(outcome).await;
    });
    // The stream owns `work`: dropping a `JoinSet` aborts its tasks.
    let stream = stream::unfold((events, work), |(mut events, work)| async move {
        let event = events.recv().await?;
        Some((Event::default().json_data(event), (events, work)))
    });
    Sse::new(stream).keep_alive(KeepAlive::default())
}

/// Makes the simple draft `id` ready to study, leaving its texts and schedule
/// as they are. Returns what the learner knows the card by.
async fn complete_draft(pool: &DbPool, id: &str) -> Result<String, AppError> {
    let mut conn = pool.get().await?;
    let draft = store::find_draft(&mut conn, id).await?;
    if draft.card_type != CardType::Simple.as_str() {
        return Err(AppError::Conflict(
            "This card cannot be completed yet".into(),
        ));
    }
    store::complete(&mut conn, id, &draft.data).await?;
    let front = draft.data["frontText"].as_str();
    Ok(front
        .filter(|front| !front.trim().is_empty())
        .unwrap_or(id)
        .to_owned())
}
