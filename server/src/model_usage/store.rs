use bigdecimal::BigDecimal;
use chrono::{DateTime, NaiveDateTime, Utc};
use diesel::dsl::{count, count_star, sum};
use diesel::pg::Pg;
use diesel::sql_types::Bool;
use diesel::{
    BoolExpressionMethods, BoxableExpression, ExpressionMethods, Insertable, IntoSql,
    OptionalExtension, PgExpressionMethods, QueryDsl, Queryable, Selectable, SelectableHelper,
};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use super::{CallFilter, CallType, Day, Task};
use crate::error::AppError;
use crate::schema::learn_language::model_usage_logs;

#[derive(Queryable, Selectable)]
#[diesel(table_name = model_usage_logs)]
#[diesel(check_for_backend(Pg))]
pub struct StoredCall {
    pub id: i32,
    pub model_name: String,
    pub model_type: String,
    pub operation_type: String,
    /// The request a chat call answered; none when it is not known.
    pub operation_id: Option<String>,
    pub input_tokens: Option<i64>,
    pub output_tokens: Option<i64>,
    pub input_characters: Option<i64>,
    pub image_count: Option<i32>,
    pub cost_usd: Option<BigDecimal>,
    pub processing_time_ms: Option<i64>,
    pub response_content: Option<String>,
    pub rating: Option<i32>,
    /// UTC.
    pub created_at: NaiveDateTime,
}

/// A call to remember. What does not apply to its type or is not known is `None`.
#[derive(Insertable)]
#[diesel(table_name = model_usage_logs)]
#[diesel(check_for_backend(Pg))]
pub struct NewCall<'a> {
    pub model_name: &'a str,
    pub model_type: &'a str,
    pub operation_type: &'a str,
    /// The request a chat call answered.
    pub operation_id: Option<String>,
    pub input_tokens: Option<i64>,
    pub output_tokens: Option<i64>,
    pub input_characters: Option<i64>,
    pub image_count: Option<i32>,
    pub cost_usd: Option<BigDecimal>,
    pub processing_time_ms: i64,
    pub response_content: Option<&'a str>,
    /// UTC.
    pub created_at: NaiveDateTime,
}

pub async fn add(conn: &mut AsyncPgConnection, call: NewCall<'_>) -> diesel::QueryResult<()> {
    diesel::insert_into(model_usage_logs::table)
        .values(call)
        .execute(conn)
        .await?;
    Ok(())
}

/// How many of the remembered calls of `call_type` were made at `start` or later.
pub async fn calls_since(
    conn: &mut AsyncPgConnection,
    call_type: CallType,
    start: DateTime<Utc>,
) -> diesel::QueryResult<i64> {
    model_usage_logs::table
        .filter(model_usage_logs::model_type.eq(call_type.as_str()))
        .filter(model_usage_logs::created_at.ge(start.naive_utc()))
        .count()
        .get_result(conn)
        .await
}

/// The condition a call meets when it matches everything given, both to be
/// listed and to be cleared.
fn matches(
    day: Option<Day>,
    call_type: Option<CallType>,
    task: Option<Task>,
) -> Box<dyn BoxableExpression<model_usage_logs::table, Pg, SqlType = Bool>> {
    let mut condition: Box<dyn BoxableExpression<_, _, SqlType = _>> =
        Box::new(true.into_sql::<Bool>());
    if let Some(day) = day {
        condition = Box::new(
            condition
                .and(model_usage_logs::created_at.ge(day.start.naive_utc()))
                .and(model_usage_logs::created_at.lt(day.end.naive_utc())),
        );
    }
    if let Some(call_type) = call_type {
        condition = Box::new(condition.and(model_usage_logs::model_type.eq(call_type.as_str())));
    }
    if let Some(task) = task {
        condition = Box::new(condition.and(model_usage_logs::operation_type.eq(task.as_str())));
    }
    condition
}

/// The calls that match `filter`, newest first. Of calls made at the same
/// moment, the one remembered last comes first.
pub(super) async fn list(
    conn: &mut AsyncPgConnection,
    filter: &CallFilter,
) -> diesel::QueryResult<Vec<StoredCall>> {
    model_usage_logs::table
        .filter(matches(filter.day, filter.call_type, filter.task))
        .select(StoredCall::as_select())
        .order((
            model_usage_logs::created_at.desc(),
            model_usage_logs::id.desc(),
        ))
        .load(conn)
        .await
}

/// Forgets the calls of `day` that match the type and task given. The day is
/// required, so that the whole log is never cleared at once.
pub(super) async fn clear(
    conn: &mut AsyncPgConnection,
    day: Day,
    call_type: Option<CallType>,
    task: Option<Task>,
) -> diesel::QueryResult<()> {
    diesel::delete(model_usage_logs::table)
        .filter(matches(Some(day), call_type, task))
        .execute(conn)
        .await?;
    Ok(())
}

/// Rates the chat call `id`, or clears its rating, together with every chat call
/// that gave exactly the same response to the same request.
pub(super) async fn rate(
    conn: &mut AsyncPgConnection,
    id: i32,
    rating: Option<i32>,
) -> Result<(), AppError> {
    let (call_type, request, response) = model_usage_logs::table
        .find(id)
        .select((
            model_usage_logs::model_type,
            model_usage_logs::operation_id,
            model_usage_logs::response_content,
        ))
        .first::<(String, Option<String>, Option<String>)>(conn)
        .await
        .optional()?
        .ok_or(AppError::NotFound)?;
    if CallType::parse(&call_type) != Some(CallType::Chat) {
        return Err(AppError::BadRequest);
    }

    // A request that is not known (NULL) equals no other, which leaves the call alone.
    let same_answer = model_usage_logs::model_type
        .eq(CallType::Chat.as_str())
        .and(model_usage_logs::operation_id.eq(request))
        .and(model_usage_logs::response_content.is_not_distinct_from(response));
    let rated = diesel::update(model_usage_logs::table)
        .filter(model_usage_logs::id.eq(id).or(same_answer))
        .set(model_usage_logs::rating.eq(rating))
        .execute(conn)
        .await?;
    // The call may have been cleared since it was read.
    if rated == 0 {
        return Err(AppError::NotFound);
    }
    Ok(())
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
