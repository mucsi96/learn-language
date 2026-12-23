//! The due card counts of the home page (legacy `GET /api/sources/due-cards-count`,
//! `CardService.getDueCardCountsBySource`): a source with a study session
//! today counts its session's due cards, every other source the legacy query's
//! rows, capped by the source's card limits.

use std::collections::{BTreeMap, HashSet};

use axum::Json;
use chrono::NaiveDateTime;
use serde::Serialize;

use super::parse;
use super::store::{self, DueCountRow, SessionCardRow};
use crate::auth::ReadDecks;
use crate::cards::model::CardData;
use crate::cards::{Readiness, StoredCardError};
use crate::db::DbConn;
use crate::error::AppError;
use crate::timezone::CallerDay;

/// Legacy `SourceDueCardCountResponse`.
#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DueCardCount {
    source_id: String,
    state: String,
    count: i64,
}

pub async fn due_cards_count(
    _: ReadDecks,
    day: CallerDay,
    DbConn(mut conn): DbConn,
) -> Result<Json<Vec<DueCardCount>>, AppError> {
    let sessions = store::sessions_since(&mut conn, day.start).await?;
    let mut session_entries = Vec::new();
    for (session_id, source_id) in &sessions {
        let cards = store::session_cards(&mut conn, session_id)
            .await?
            .into_iter()
            .map(SessionCard::try_from)
            .collect::<Result<Vec<_>, _>>()
            .map_err(AppError::internal)?;
        session_entries.extend(session_counts(source_id, &cards, day.next_start));
    }
    let others = store::due_counts(&mut conn, day.next_start).await?;
    let session_sources: HashSet<&str> =
        sessions.iter().map(|(_, source)| source.as_str()).collect();
    Ok(Json(merge(&session_sources, session_entries, others)))
}

/// A session card loaded as legacy loads it: an unknown readiness or a data
/// key outside the card model fails.
struct SessionCard {
    state: String,
    readiness: Readiness,
    due: NaiveDateTime,
}

impl TryFrom<SessionCardRow> for SessionCard {
    type Error = StoredCardError;

    fn try_from(row: SessionCardRow) -> Result<Self, StoredCardError> {
        CardData::from_stored(row.data)?;
        Ok(Self {
            readiness: parse("cards.readiness", &row.readiness)?,
            state: row.state,
            due: row.due,
        })
    }
}

/// The iteration order of legacy's `HashMap` of the four states.
fn hash_map_rank(state: &str) -> usize {
    match state {
        "NEW" => 0,
        "RELEARNING" => 1,
        "LEARNING" => 2,
        "REVIEW" => 3,
        _ => 4,
    }
}

/// The session's `READY` cards due before `next_start`, counted per state in
/// legacy's `HashMap` order (NEW, RELEARNING, LEARNING, REVIEW, then any other
/// stored state). States without such cards have no entry.
fn session_counts(
    source_id: &str,
    cards: &[SessionCard],
    next_start: NaiveDateTime,
) -> Vec<DueCardCount> {
    let mut counts: BTreeMap<(usize, &str), i64> = BTreeMap::new();
    for card in cards
        .iter()
        .filter(|card| card.readiness == Readiness::Ready && card.due < next_start)
    {
        *counts
            .entry((hash_map_rank(&card.state), card.state.as_str()))
            .or_default() += 1;
    }
    counts
        .into_iter()
        .map(|((_, state), count)| DueCardCount {
            source_id: source_id.to_owned(),
            state: state.to_owned(),
            count,
        })
        .collect()
}

/// The session entries first, then the query rows of every source without a
/// session today.
fn merge(
    session_sources: &HashSet<&str>,
    session_entries: Vec<DueCardCount>,
    others: Vec<DueCountRow>,
) -> Vec<DueCardCount> {
    let others = others
        .into_iter()
        .filter(|row| !session_sources.contains(row.source_id.as_str()))
        .map(|row| DueCardCount {
            source_id: row.source_id,
            state: row.state,
            count: row.count,
        });
    session_entries.into_iter().chain(others).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn at(value: &str) -> NaiveDateTime {
        value.parse().unwrap()
    }

    const NEXT_START: &str = "2026-12-24T00:00:00";

    fn card(state: &str, readiness: Readiness, due: &str) -> SessionCard {
        SessionCard {
            state: state.to_owned(),
            readiness,
            due: at(due),
        }
    }

    fn ready(state: &str) -> SessionCard {
        card(state, Readiness::Ready, "2026-12-22T10:00:00")
    }

    fn entry(source_id: &str, state: &str, count: i64) -> DueCardCount {
        DueCardCount {
            source_id: source_id.to_owned(),
            state: state.to_owned(),
            count,
        }
    }

    fn row(source_id: &str, state: &str, count: i64) -> DueCountRow {
        DueCountRow {
            source_id: source_id.to_owned(),
            state: state.to_owned(),
            count,
        }
    }

    #[test]
    fn counts_only_ready_cards() {
        let cards = [
            ready("NEW"),
            card("NEW", Readiness::Draft, "2026-12-22T10:00:00"),
            card("NEW", Readiness::InReview, "2026-12-22T10:00:00"),
            card("NEW", Readiness::Reviewed, "2026-12-22T10:00:00"),
            card("NEW", Readiness::Known, "2026-12-22T10:00:00"),
        ];
        assert_eq!(
            session_counts("goethe-a1", &cards, at(NEXT_START)),
            [entry("goethe-a1", "NEW", 1)]
        );
    }

    #[test]
    fn counts_cards_due_before_the_next_day() {
        let cards = [
            card("NEW", Readiness::Ready, "2026-12-23T23:59:59.999999"),
            card("REVIEW", Readiness::Ready, "2026-12-24T00:00:00"),
            card("REVIEW", Readiness::Ready, "2026-12-24T00:01:00"),
        ];
        assert_eq!(
            session_counts("goethe-a1", &cards, at(NEXT_START)),
            [entry("goethe-a1", "NEW", 1)]
        );
    }

    #[test]
    fn states_come_in_the_legacy_hash_map_order() {
        let cards = [
            ready("REVIEW"),
            ready("LEARNING"),
            ready("OTHER"),
            ready("RELEARNING"),
            ready("NEW"),
            ready("REVIEW"),
        ];
        assert_eq!(
            session_counts("goethe-a1", &cards, at(NEXT_START)),
            [
                entry("goethe-a1", "NEW", 1),
                entry("goethe-a1", "RELEARNING", 1),
                entry("goethe-a1", "LEARNING", 1),
                entry("goethe-a1", "REVIEW", 2),
                entry("goethe-a1", "OTHER", 1),
            ]
        );
    }

    #[test]
    fn no_due_cards_no_entries() {
        assert_eq!(session_counts("goethe-a1", &[], at(NEXT_START)), []);
    }

    #[test]
    fn session_entries_come_first_and_replace_the_query_rows_of_their_source() {
        let session_sources = HashSet::from(["goethe-a2", "goethe-b1"]);
        let merged = merge(
            &session_sources,
            vec![entry("goethe-a2", "NEW", 3)],
            vec![
                row("goethe-a1", "LEARNING", 1),
                row("goethe-a1", "NEW", 2),
                row("goethe-a2", "NEW", 5),
                row("goethe-b1", "REVIEW", 4),
                row("speech-a1", "NEW", 1),
            ],
        );
        assert_eq!(
            merged,
            [
                entry("goethe-a2", "NEW", 3),
                entry("goethe-a1", "LEARNING", 1),
                entry("goethe-a1", "NEW", 2),
                entry("speech-a1", "NEW", 1),
            ]
        );
    }

    #[test]
    fn written_in_the_legacy_format() {
        assert_eq!(
            serde_json::to_string(&entry("goethe-a1", "NEW", 2)).unwrap(),
            r#"{"sourceId":"goethe-a1","state":"NEW","count":2}"#
        );
    }
}
