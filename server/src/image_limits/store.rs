use std::collections::HashMap;

use diesel::QueryDsl;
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
