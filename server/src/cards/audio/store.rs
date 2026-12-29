use std::collections::HashMap;

use diesel::collation::C;
use diesel::{ExpressionMethods, QueryDsl, TextExpressionMethods};
use diesel_async::{AsyncPgConnection, RunQueryDsl};
use serde_json::Value;

use crate::cards::Readiness;
use crate::schema::learn_language::{card_audio, cards};
use crate::sources::CardType;

/// A card whose texts need audio, with what its existing audio reads.
pub struct Candidate {
    pub id: String,
    pub source_id: String,
    /// Its content as stored.
    pub data: Value,
    /// The text of each of its audios, in no particular order.
    pub audio_texts: Vec<String>,
}

/// Every reviewed or ready vocabulary card, whatever its source: the earliest
/// due first, then by identifier by code point. The sound itself is not read,
/// since it is large.
pub async fn candidates(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<Candidate>> {
    let cards: Vec<(String, String, Value)> = cards::table
        .filter(cards::type_.eq(CardType::Vocabulary.as_str()))
        .filter(cards::readiness.eq_any([Readiness::Reviewed.as_str(), Readiness::Ready.as_str()]))
        .order((cards::due, cards::id.collate(C)))
        .select((cards::id, cards::source_id, cards::data))
        .load(conn)
        .await?;
    let audio: Vec<(String, String)> = card_audio::table
        .filter(card_audio::card_id.eq_any(cards.iter().map(|(id, ..)| id)))
        .select((card_audio::card_id, card_audio::text))
        .load(conn)
        .await?;
    let mut texts_by_card: HashMap<String, Vec<String>> = HashMap::new();
    for (card_id, text) in audio {
        texts_by_card.entry(card_id).or_default().push(text);
    }
    Ok(cards
        .into_iter()
        .map(|(id, source_id, data)| Candidate {
            audio_texts: texts_by_card.remove(&id).unwrap_or_default(),
            id,
            source_id,
            data,
        })
        .collect())
}
