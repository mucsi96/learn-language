use std::collections::HashSet;

use diesel::upsert::excluded;
use diesel::{ExpressionMethods, QueryDsl};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::chat_model_settings;

/// Every remembered pair of an enabled model and its task, including models
/// and tasks that are no longer offered.
pub async fn enabled(
    conn: &mut AsyncPgConnection,
) -> diesel::QueryResult<HashSet<(String, String)>> {
    let pairs = chat_model_settings::table
        .filter(chat_model_settings::is_enabled.eq(true))
        .select((
            chat_model_settings::model_name,
            chat_model_settings::operation_type,
        ))
        .load(conn)
        .await?;
    Ok(pairs.into_iter().collect())
}

/// Remembers for all `models`, which must be distinct, whether they are
/// enabled for `task`: in one statement, so for all of them or for none.
pub async fn set_enabled(
    conn: &mut AsyncPgConnection,
    models: impl IntoIterator<Item = &str>,
    task: &str,
    enabled: bool,
) -> diesel::QueryResult<()> {
    let choices: Vec<_> = models
        .into_iter()
        .map(|model| {
            (
                chat_model_settings::model_name.eq(model),
                chat_model_settings::operation_type.eq(task),
                chat_model_settings::is_enabled.eq(enabled),
            )
        })
        .collect();
    diesel::insert_into(chat_model_settings::table)
        .values(choices)
        .on_conflict((
            chat_model_settings::model_name,
            chat_model_settings::operation_type,
        ))
        .do_update()
        .set(chat_model_settings::is_enabled.eq(excluded(chat_model_settings::is_enabled)))
        .execute(conn)
        .await?;
    Ok(())
}
