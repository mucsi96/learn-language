use chrono::NaiveDateTime;
use diesel::{ExpressionMethods, OptionalExtension, QueryDsl};
use diesel_async::{AsyncPgConnection, RunQueryDsl};
use serde::Deserialize;

use crate::cards::store::not_a_draft;
use crate::schema::learn_language::cards;

/// A simple card's texts as stored in `data`.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SimpleTexts {
    pub front_text: String,
    pub back_text: String,
    pub topic: Option<String>,
    pub category: Option<String>,
}

/// A card to study: its identifier and texts.
pub struct DueCard {
    pub id: String,
    pub texts: SimpleTexts,
}

/// The source's card that is ready to study and due earliest, strictly before
/// `due_before` (UTC); ties go to the smaller identifier. `None` when no card
/// is due by then, also for an unknown source.
pub async fn next_card(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    due_before: NaiveDateTime,
) -> Result<Option<DueCard>, NextCardError> {
    let card: Option<(String, serde_json::Value)> = cards::table
        .filter(cards::source_id.eq(source_id))
        .filter(not_a_draft())
        .filter(cards::due.lt(due_before))
        .order((cards::due.asc(), cards::id.asc()))
        .select((cards::id, cards::data))
        .first(conn)
        .await
        .optional()?;
    card.map(|(id, data)| {
        Ok(DueCard {
            id,
            texts: serde_json::from_value(data)?,
        })
    })
    .transpose()
}

/// Reading the next card failed, or its stored texts are not a simple card's.
#[derive(Debug, thiserror::Error)]
pub enum NextCardError {
    #[error(transparent)]
    Database(#[from] diesel::result::Error),
    #[error("stored card texts are unreadable: {0}")]
    Texts(#[from] serde_json::Error),
}
