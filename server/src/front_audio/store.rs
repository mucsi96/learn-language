use diesel::{ExpressionMethods, OptionalExtension, QueryDsl};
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

/// Remembers whether front audio is on, in place of any earlier choice.
pub async fn set_enabled(
    conn: &mut AsyncPgConnection,
    is_enabled: bool,
) -> diesel::QueryResult<()> {
    let disabled = audio_settings::value.eq(i32::from(!is_enabled));
    diesel::insert_into(audio_settings::table)
        .values((audio_settings::key.eq(FRONT_DISABLED), disabled))
        .on_conflict(audio_settings::key)
        .do_update()
        .set(disabled)
        .execute(conn)
        .await?;
    Ok(())
}
