use diesel::{OptionalExtension, QueryDsl};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::audio_settings;

/// The name the choice is remembered under. It is stored negated: 1 is off.
const FRONT_DISABLED: &str = "front-disabled";

/// Whether front audio is on, which it is until the learner turns it off.
pub async fn is_enabled(conn: &mut AsyncPgConnection) -> diesel::QueryResult<bool> {
    let disabled: Option<i32> = audio_settings::table
        .find(FRONT_DISABLED)
        .select(audio_settings::value)
        .first(conn)
        .await
        .optional()?;
    Ok(disabled != Some(1))
}
