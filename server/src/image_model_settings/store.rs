use std::collections::HashMap;

use diesel::{ExpressionMethods, QueryDsl};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::image_model_settings;

/// Every remembered image count by the name of its model. Models that are not
/// offered are included.
pub async fn counts(conn: &mut AsyncPgConnection) -> diesel::QueryResult<HashMap<String, i32>> {
    let counts = image_model_settings::table
        .select((
            image_model_settings::model_name,
            image_model_settings::image_count,
        ))
        .load(conn)
        .await?;
    Ok(counts.into_iter().collect())
}

/// Remembers `count` as the image count of `model`, in place of any earlier one.
pub async fn set_count(
    conn: &mut AsyncPgConnection,
    model: &str,
    count: i32,
) -> diesel::QueryResult<()> {
    let count = image_model_settings::image_count.eq(count);
    diesel::insert_into(image_model_settings::table)
        .values((image_model_settings::model_name.eq(model), count))
        .on_conflict(image_model_settings::model_name)
        .do_update()
        .set(count)
        .execute(conn)
        .await?;
    Ok(())
}
