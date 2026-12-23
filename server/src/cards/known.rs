//! The ids of a source's cards and marking cards as known (legacy
//! `CardController.getFilteredCardIds` with the `suggestedKnown` filter and
//! `CardController.markCardsAsKnown`).

use axum::routing::{get, put};
use axum::{Json, Router};
use diesel::{ExpressionMethods, QueryDsl, QueryResult};
use diesel_async::{AsyncPgConnection, RunQueryDsl};
use serde::{Deserialize, Serialize};

use super::view;
use crate::AppState;
use crate::auth::{CreateDeck, ReadDecks};
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract::{Json as JsonBody, Path, Query};
use crate::schema::learn_language::cards;
use crate::timezone::CallerDay;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/source/{source_id}/card-ids", get(card_ids))
        .route("/cards/mark-known", put(mark_known))
}

/// Only `suggestedKnown` so far; the cards table's other filters come with
/// it. Unknown parameters are ignored, as Spring does.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct CardIdsQuery {
    suggested_known: Option<bool>,
}

/// The time zone is required, as legacy's, though no filter here reads it.
async fn card_ids(
    _: ReadDecks,
    _: CallerDay,
    Path(source_id): Path<String>,
    Query(query): Query<CardIdsQuery>,
    DbConn(mut conn): DbConn,
) -> Result<Json<Vec<String>>, AppError> {
    let suggested_known = query.suggested_known.unwrap_or(false);
    Ok(Json(
        view::ids(&mut conn, &source_id, suggested_known).await?,
    ))
}

#[derive(Debug, Serialize)]
struct MarkKnownResponse {
    detail: String,
}

/// Counts the ids sent, not the cards updated, and leaves `card_view` to the
/// next read's refresh, as legacy does.
async fn mark_known(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    JsonBody(card_ids): JsonBody<Vec<String>>,
) -> Result<Json<MarkKnownResponse>, AppError> {
    mark_cards_known(&mut conn, &card_ids).await?;
    Ok(Json(MarkKnownResponse {
        detail: format!("{} card(s) marked as known", card_ids.len()),
    }))
}

/// Legacy `updateReadinessByIds(ids, KNOWN)`.
async fn mark_cards_known(conn: &mut AsyncPgConnection, card_ids: &[String]) -> QueryResult<usize> {
    diesel::update(cards::table.filter(cards::id.eq_any(card_ids)))
        .set(cards::readiness.eq("KNOWN"))
        .execute(conn)
        .await
}
