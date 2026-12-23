//! The study session of the day (legacy `StudySessionController` and
//! `StudySessionService`): creating it, reading its current card and skipping
//! a card, and its statistics.

mod stats;
mod store;

use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use chrono::{NaiveDateTime, Utc};
use diesel_async::{AsyncConnection, AsyncPgConnection};
use serde::Serialize;
use uuid::Uuid;

use crate::AppState;
use crate::auth::ReadDecks;
use crate::cards::model::CardData;
use crate::cards::{CardResponse, Readiness, StoredCardError};
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract::Path;
use crate::timezone::CallerDay;
use store::{Session, SessionCardRow};

pub fn routes() -> Router<AppState> {
    Router::new()
        .route(
            "/source/{source_id}/study-session",
            get(existing).post(create),
        )
        .route(
            "/source/{source_id}/study-session/current-card",
            get(current_card),
        )
        .route(
            "/source/{source_id}/study-session/skip-card/{card_id}",
            post(skip),
        )
        .route("/source/{source_id}/study-session/stats", get(stats::stats))
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct SessionResponse {
    session_id: String,
}

/// Legacy `StudySessionCardResponse`, without `turnName` (learning partners
/// come later).
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct CurrentCardResponse {
    card: CardResponse,
    learning_partner_id: Option<i32>,
    study_mode: String,
    queue: Vec<QueueCard>,
}

#[derive(Debug, PartialEq, Serialize)]
struct QueueCard {
    id: String,
    state: String,
}

async fn create(
    _: ReadDecks,
    day: CallerDay,
    Path(source_id): Path<String>,
    DbConn(mut conn): DbConn,
) -> Result<Json<SessionResponse>, AppError> {
    let session_id = conn
        .transaction(async |conn| create_session(conn, &source_id, day).await)
        .await?;
    Ok(Json(SessionResponse { session_id }))
}

/// Legacy `getExistingSession`: the source's session of the caller's day, or
/// `204`. Read-only: no source lookup and no deletion of older sessions.
async fn existing(
    _: ReadDecks,
    day: CallerDay,
    Path(source_id): Path<String>,
    DbConn(mut conn): DbConn,
) -> Result<Response, AppError> {
    Ok(match session_of_day(&mut conn, &source_id, day).await? {
        Some(session) => Json(SessionResponse {
            session_id: session.id,
        })
        .into_response(),
        None => StatusCode::NO_CONTENT.into_response(),
    })
}

/// Legacy `skipCard`: the card goes to the back of the session without
/// grading; always `204`, also without a session or entry.
async fn skip(
    _: ReadDecks,
    day: CallerDay,
    Path((source_id, card_id)): Path<(String, String)>,
    DbConn(mut conn): DbConn,
) -> Result<StatusCode, AppError> {
    move_card_to_back(&mut conn, &card_id, &source_id, day).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Legacy `createSession`: today's session when there is one, otherwise a new
/// solo session with the due cards, at most the source's card limit. Older
/// sessions of all sources go first.
async fn create_session(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    day: CallerDay,
) -> Result<String, AppError> {
    let Some(card_limit) = store::lock_source(conn, source_id).await? else {
        return Err(AppError::NotFound);
    };
    store::delete_sessions_before(conn, day.start).await?;
    if let Some(session) = session_of_day(conn, source_id, day).await? {
        return Ok(session.id);
    }
    // Legacy's `PageRequest.of(0, cardLimit)` throws for a limit below one:
    // `500`, and the transaction (with the deletion above) rolls back.
    if card_limit.is_some_and(|limit| limit < 1) {
        return Err(AppError::internal("card limit must not be less than one"));
    }
    let card_ids = store::due_cards(conn, source_id, day.next_start, card_limit.map(i64::from))
        .await?
        .into_iter()
        // Legacy loads each card entity, which fails on data outside the model.
        .map(|(id, data)| CardData::from_stored(data).map(|_| id))
        .collect::<Result<Vec<_>, _>>()
        .map_err(AppError::internal)?;
    let id = Uuid::new_v4().to_string();
    store::insert_session(conn, &id, source_id, Utc::now().naive_utc(), &card_ids).await?;
    Ok(id)
}

/// Legacy `moveCardToBack`: the card's entry in its source's session of the
/// caller's day goes behind every other (`position = max + 1`) and its
/// version grows by one. Nothing happens without such a session or entry.
pub async fn move_card_to_back(
    conn: &mut AsyncPgConnection,
    card_id: &str,
    source_id: &str,
    day: CallerDay,
) -> Result<(), AppError> {
    if let Some(session) = session_of_day(conn, source_id, day).await?
        && !store::move_to_back(conn, &session.id, card_id).await?
    {
        return Err(AppError::internal(
            "study session card was updated concurrently",
        ));
    }
    Ok(())
}

/// The source's session created since the start of the caller's day. More
/// than one fails, as legacy's single-result lookup does.
async fn session_of_day(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    day: CallerDay,
) -> Result<Option<Session>, AppError> {
    let mut sessions = store::sessions_since(conn, source_id, day.start).await?;
    if sessions.len() > 1 {
        return Err(AppError::internal("more than one study session today"));
    }
    Ok(sessions.pop())
}

async fn current_card(
    _: ReadDecks,
    day: CallerDay,
    Path(source_id): Path<String>,
    DbConn(mut conn): DbConn,
) -> Result<Response, AppError> {
    let Some(session) = session_of_day(&mut conn, &source_id, day).await? else {
        return Ok(StatusCode::NO_CONTENT.into_response());
    };
    let cards = store::session_cards(&mut conn, &session.id)
        .await?
        .into_iter()
        .map(SessionCard::try_from)
        .collect::<Result<Vec<_>, _>>()
        .map_err(AppError::internal)?;
    Ok(match next_card(session.study_mode, cards, day.next_start) {
        Some(response) => Json(response).into_response(),
        None => StatusCode::NO_CONTENT.into_response(),
    })
}

/// A session card with its card loaded as legacy loads it: every card of the
/// session must be readable.
struct SessionCard {
    position: i32,
    learning_partner_id: Option<i32>,
    card: CardResponse,
}

impl TryFrom<SessionCardRow> for SessionCard {
    type Error = StoredCardError;

    fn try_from(row: SessionCardRow) -> Result<Self, StoredCardError> {
        Ok(Self {
            position: row.position,
            learning_partner_id: row.learning_partner_id,
            card: CardResponse::from_rows(row.card, row.source)?,
        })
    }
}

/// Legacy `findNextCard`: the session's cards still `READY` and due before
/// the next day, by position; the first is the current card.
fn next_card(
    study_mode: String,
    mut cards: Vec<SessionCard>,
    next_start: NaiveDateTime,
) -> Option<CurrentCardResponse> {
    cards.retain(|entry| entry.card.readiness == Readiness::Ready && entry.card.due < next_start);
    cards.sort_by_key(|entry| entry.position);
    let queue = cards
        .iter()
        .map(|entry| QueueCard {
            id: entry.card.id.clone(),
            state: entry.card.state.clone(),
        })
        .collect();
    let first = cards.into_iter().next()?;
    Some(CurrentCardResponse {
        card: first.card,
        learning_partner_id: first.learning_partner_id,
        study_mode,
        queue,
    })
}
