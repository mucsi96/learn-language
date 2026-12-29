use std::collections::HashMap;

use diesel::upsert::excluded;
use diesel::{BoolExpressionMethods, ExpressionMethods, OptionalExtension, QueryDsl};
use diesel_async::{AsyncConnection, AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::chat_model_settings;

/// Every remembered pair of an enabled model and its task, with whether the
/// model is the task's primary one. Models and tasks that are no longer
/// offered are included.
pub async fn enabled(
    conn: &mut AsyncPgConnection,
) -> diesel::QueryResult<HashMap<(String, String), bool>> {
    let choices = chat_model_settings::table
        .filter(chat_model_settings::is_enabled.eq(true))
        .select((
            (
                chat_model_settings::model_name,
                chat_model_settings::operation_type,
            ),
            chat_model_settings::is_primary,
        ))
        .load(conn)
        .await?;
    Ok(choices.into_iter().collect())
}

/// The name of the enabled primary model of `task`, if there is one. It may no
/// longer be offered.
pub async fn primary(
    conn: &mut AsyncPgConnection,
    task: &str,
) -> diesel::QueryResult<Option<String>> {
    chat_model_settings::table
        .filter(chat_model_settings::operation_type.eq(task))
        .filter(chat_model_settings::is_enabled.eq(true))
        .filter(chat_model_settings::is_primary.eq(true))
        .select(chat_model_settings::model_name)
        .first(conn)
        .await
        .optional()
}

/// Remembers for all `models`, which must be distinct, whether they are
/// enabled for `task`: in one statement, so for all of them or for none.
/// A primary model stays primary only while it stays enabled.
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
        .set((
            chat_model_settings::is_enabled.eq(excluded(chat_model_settings::is_enabled)),
            chat_model_settings::is_primary.eq(chat_model_settings::is_primary
                .and(chat_model_settings::is_enabled)
                .and(excluded(chat_model_settings::is_enabled))),
        ))
        .execute(conn)
        .await?;
    Ok(())
}

/// Makes `model` the only primary model of `task`, enabling it if it is not.
pub async fn set_primary(
    conn: &mut AsyncPgConnection,
    model: &str,
    task: &str,
) -> diesel::QueryResult<()> {
    conn.transaction(async |conn| {
        // Two choices made at the same moment would not see each other's
        // primary model and leave the task with both. Reads are not blocked.
        diesel::sql_query(
            "LOCK TABLE learn_language.chat_model_settings IN SHARE ROW EXCLUSIVE MODE",
        )
        .execute(conn)
        .await?;
        diesel::update(
            chat_model_settings::table.filter(chat_model_settings::operation_type.eq(task)),
        )
        .set(chat_model_settings::is_primary.eq(false))
        .execute(conn)
        .await?;
        let primary = (
            chat_model_settings::is_enabled.eq(true),
            chat_model_settings::is_primary.eq(true),
        );
        diesel::insert_into(chat_model_settings::table)
            .values((
                chat_model_settings::model_name.eq(model),
                chat_model_settings::operation_type.eq(task),
                primary,
            ))
            .on_conflict((
                chat_model_settings::model_name,
                chat_model_settings::operation_type,
            ))
            .do_update()
            .set(primary)
            .execute(conn)
            .await?;
        Ok(())
    })
    .await
}
