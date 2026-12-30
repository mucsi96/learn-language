use std::collections::HashMap;

use diesel::{ExpressionMethods, QueryDsl};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::rate_limit_settings;

/// Every remembered limit by its key.
pub async fn values(conn: &mut AsyncPgConnection) -> diesel::QueryResult<HashMap<String, i32>> {
    let values = rate_limit_settings::table
        .select((rate_limit_settings::key, rate_limit_settings::value))
        .load(conn)
        .await?;
    Ok(values.into_iter().collect())
}

/// Remembers `value` as the limit `key`, in place of any earlier one.
pub async fn set_value(
    conn: &mut AsyncPgConnection,
    key: &str,
    value: i32,
) -> diesel::QueryResult<()> {
    let value = rate_limit_settings::value.eq(value);
    diesel::insert_into(rate_limit_settings::table)
        .values((rate_limit_settings::key.eq(key), value))
        .on_conflict(rate_limit_settings::key)
        .do_update()
        .set(value)
        .execute(conn)
        .await?;
    Ok(())
}
