use chrono::NaiveDateTime;
use diesel::{
    BoolExpressionMethods, ExpressionMethods, OptionalExtension, PgExpressionMethods, QueryDsl,
    QueryResult, SelectableHelper,
};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::cards::CardRow;
use crate::schema::learn_language::{cards, sources, study_session_cards, study_sessions};
use crate::sources::store::SourceRow;

/// Locks the source row until the transaction ends (legacy
/// `findByIdWithLock`, `PESSIMISTIC_WRITE`) and returns its `card_limit`.
/// `None` when there is no such source.
pub async fn lock_source(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> QueryResult<Option<Option<i32>>> {
    sources::table
        .find(source_id)
        .select(sources::card_limit)
        .for_update()
        .first::<Option<i32>>(conn)
        .await
        .optional()
}

/// Deletes the sessions of every source created before `start`, with their
/// cards (`ON DELETE CASCADE`).
pub async fn delete_sessions_before(
    conn: &mut AsyncPgConnection,
    start: NaiveDateTime,
) -> QueryResult<usize> {
    diesel::delete(study_sessions::table.filter(study_sessions::created_at.lt(start)))
        .execute(conn)
        .await
}

pub struct Session {
    pub id: String,
    pub study_mode: String,
}

/// The source's sessions created since `start`; at most two, enough to tell
/// whether there is more than one.
pub async fn sessions_since(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    start: NaiveDateTime,
) -> QueryResult<Vec<Session>> {
    let rows = study_sessions::table
        .filter(
            study_sessions::source_id
                .eq(source_id)
                .and(study_sessions::created_at.ge(start)),
        )
        .select((study_sessions::id, study_sessions::study_mode))
        .limit(2)
        .load::<(String, String)>(conn)
        .await?;
    Ok(rows
        .into_iter()
        .map(|(id, study_mode)| Session { id, study_mode })
        .collect())
}

/// The source's `READY` cards due before `before`, by due time (legacy
/// `isDueForSource`, `Sort.by("due")`), at most `limit` of them when given,
/// with their stored data.
pub async fn due_cards(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    before: NaiveDateTime,
    limit: Option<i64>,
) -> QueryResult<Vec<(String, serde_json::Value)>> {
    let mut query = cards::table
        .filter(
            cards::readiness
                .eq("READY")
                .and(cards::due.lt(before))
                .and(cards::source_id.eq(source_id)),
        )
        .order(cards::due)
        .select((cards::id, cards::data))
        .into_boxed();
    if let Some(limit) = limit {
        query = query.limit(limit);
    }
    query.load(conn).await
}

/// Stores a solo session with its cards at positions 0.., version 0.
pub async fn insert_session(
    conn: &mut AsyncPgConnection,
    id: &str,
    source_id: &str,
    created_at: NaiveDateTime,
    card_ids: &[String],
) -> QueryResult<()> {
    diesel::insert_into(study_sessions::table)
        .values((
            study_sessions::id.eq(id),
            study_sessions::source_id.eq(source_id),
            study_sessions::created_at.eq(created_at),
            study_sessions::study_mode.eq("SOLO"),
        ))
        .execute(conn)
        .await?;
    let rows: Vec<_> = card_ids
        .iter()
        .zip(0..)
        .map(|(card_id, position): (&String, i32)| {
            (
                study_session_cards::session_id.eq(id),
                study_session_cards::card_id.eq(card_id),
                study_session_cards::position.eq(position),
                study_session_cards::learning_partner_id.eq(None::<i32>),
                study_session_cards::version.eq(0),
                study_session_cards::swap_applies.eq(false),
            )
        })
        .collect();
    if !rows.is_empty() {
        diesel::insert_into(study_session_cards::table)
            .values(rows)
            .execute(conn)
            .await?;
    }
    Ok(())
}

pub struct SessionCardRow {
    pub position: i32,
    pub learning_partner_id: Option<i32>,
    pub card: CardRow,
    pub source: SourceRow,
}

/// Every card of the session with its source, by position.
pub async fn session_cards(
    conn: &mut AsyncPgConnection,
    session_id: &str,
) -> QueryResult<Vec<SessionCardRow>> {
    let rows = study_session_cards::table
        .inner_join(cards::table.inner_join(sources::table))
        .filter(study_session_cards::session_id.eq(session_id))
        .order((study_session_cards::position, study_session_cards::id))
        .select((
            study_session_cards::position,
            study_session_cards::learning_partner_id,
            CardRow::as_select(),
            SourceRow::as_select(),
        ))
        .load::<(i32, Option<i32>, CardRow, SourceRow)>(conn)
        .await?;
    Ok(rows
        .into_iter()
        .map(
            |(position, learning_partner_id, card, source)| SessionCardRow {
                position,
                learning_partner_id,
                card,
                source,
            },
        )
        .collect())
}

/// Moves the session's first entry of the card (by position) behind the
/// session's highest position and bumps its version. As legacy's `@Version`
/// does, the update only matches the version it read: `false` when a
/// concurrent update got there first, so the caller fails and rolls back.
/// `true` when moved or when the session has no entry for the card.
pub async fn move_to_back(
    conn: &mut AsyncPgConnection,
    session_id: &str,
    card_id: &str,
) -> QueryResult<bool> {
    let entry = study_session_cards::table
        .filter(
            study_session_cards::session_id
                .eq(session_id)
                .and(study_session_cards::card_id.eq(card_id)),
        )
        .order((study_session_cards::position, study_session_cards::id))
        .select((study_session_cards::id, study_session_cards::version))
        .first::<(i32, Option<i32>)>(conn)
        .await
        .optional()?;
    let Some((entry, version)) = entry else {
        return Ok(true);
    };
    let max_position = study_session_cards::table
        .filter(study_session_cards::session_id.eq(session_id))
        .select(diesel::dsl::max(study_session_cards::position))
        .first::<Option<i32>>(conn)
        .await?
        .unwrap_or(0);
    let updated = diesel::update(
        study_session_cards::table
            .find(entry)
            .filter(study_session_cards::version.is_not_distinct_from(version)),
    )
    .set((
        study_session_cards::position.eq(max_position + 1),
        study_session_cards::version.eq(version.unwrap_or(0) + 1),
    ))
    .execute(conn)
    .await?;
    Ok(updated == 1)
}
