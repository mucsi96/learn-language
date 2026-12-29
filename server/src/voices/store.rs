use diesel::{QueryDsl, Queryable, Selectable, SelectableHelper};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::voice_configurations;

/// A voice as it is remembered.
#[derive(Queryable, Selectable)]
#[diesel(table_name = voice_configurations)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct StoredVoice {
    pub id: i32,
    /// Its identifier at ElevenLabs.
    pub voice_id: String,
    pub model: String,
    pub language: String,
    pub display_name: Option<String>,
    pub is_enabled: bool,
    pub gender: Option<String>,
}

/// Every voice in the order they were added: identifiers only grow.
pub async fn list(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<StoredVoice>> {
    voice_configurations::table
        .order(voice_configurations::id)
        .select(StoredVoice::as_select())
        .load(conn)
        .await
}
