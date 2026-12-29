use bigdecimal::BigDecimal;
use chrono::NaiveDateTime;
use diesel::dsl::{count, count_star, sum};
use diesel::{ExpressionMethods, QueryDsl, Queryable, Selectable, SelectableHelper};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use super::CallFilter;
use crate::schema::learn_language::model_usage_logs;

#[derive(Queryable, Selectable)]
#[diesel(table_name = model_usage_logs)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct StoredCall {
    pub id: i32,
    pub model_name: String,
    pub model_type: String,
    pub operation_type: String,
    pub input_tokens: Option<i64>,
    pub output_tokens: Option<i64>,
    pub input_characters: Option<i64>,
    pub image_count: Option<i32>,
    pub cost_usd: Option<BigDecimal>,
    pub processing_time_ms: Option<i64>,
    pub response_content: Option<String>,
    /// UTC.
    pub created_at: NaiveDateTime,
}

/// The calls that match `filter`, newest first. Of calls made at the same
/// moment, the one remembered last comes first.
pub(super) async fn list(
    conn: &mut AsyncPgConnection,
    filter: &CallFilter,
) -> diesel::QueryResult<Vec<StoredCall>> {
    let mut calls = model_usage_logs::table
        .select(StoredCall::as_select())
        .order((
            model_usage_logs::created_at.desc(),
            model_usage_logs::id.desc(),
        ))
        .into_boxed();
    if let Some(day) = filter.day {
        calls = calls
            .filter(model_usage_logs::created_at.ge(day.start.naive_utc()))
            .filter(model_usage_logs::created_at.lt(day.end.naive_utc()));
    }
    if let Some(call_type) = filter.call_type {
        calls = calls.filter(model_usage_logs::model_type.eq(call_type.as_str()));
    }
    if let Some(task) = filter.task {
        calls = calls.filter(model_usage_logs::operation_type.eq(task.as_str()));
    }
    calls.load(conn).await
}

/// What the calls of one model for one task add up to.
#[derive(Queryable)]
pub struct StoredSummary {
    pub task: String,
    pub model: String,
    pub total_calls: i64,
    pub rated_calls: i64,
    /// None without rated calls.
    pub rating_sum: Option<i64>,
    /// None when no call's cost is known.
    pub total_cost_usd: Option<BigDecimal>,
}

/// The sums of every model for every task it was called for, in no particular order.
pub async fn summary(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<StoredSummary>> {
    model_usage_logs::table
        .group_by((
            model_usage_logs::operation_type,
            model_usage_logs::model_name,
        ))
        .select((
            model_usage_logs::operation_type,
            model_usage_logs::model_name,
            count_star(),
            count(model_usage_logs::rating),
            sum(model_usage_logs::rating),
            sum(model_usage_logs::cost_usd),
        ))
        .load(conn)
        .await
}
