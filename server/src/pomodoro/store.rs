use diesel::dsl::AssumeNotNull;
use diesel::{
    ExpressionMethods, NullableExpressionMethods, OptionalExtension, QueryDsl, Queryable,
    Selectable, SelectableHelper,
};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::pomodoro_timers;

/// The version of a learner's first Pomodoro; every change adds 1.
pub const FIRST_VERSION: i64 = 1;

#[derive(Queryable, Selectable)]
#[diesel(table_name = pomodoro_timers)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct Pomodoro {
    /// Set in every row, since only a paused Pomodoro has no end and none is paused.
    #[diesel(select_expression = pomodoro_timers::ends_at.assume_not_null())]
    #[diesel(select_expression_type = AssumeNotNull<pomodoro_timers::ends_at>)]
    pub ends_at: i64,
    pub version: i64,
}

/// The Pomodoro of the learner `user_id`, if they ever started one.
pub async fn find(
    conn: &mut AsyncPgConnection,
    user_id: &str,
) -> diesel::QueryResult<Option<Pomodoro>> {
    pomodoro_timers::table
        .find(user_id)
        .select(Pomodoro::as_select())
        .first(conn)
        .await
        .optional()
}

/// Remembers the first Pomodoro of the learner `user_id`; `None` when they
/// already have one. A single statement, so of several at once only one wins.
pub async fn add_first(
    conn: &mut AsyncPgConnection,
    user_id: &str,
    ends_at: i64,
) -> diesel::QueryResult<Option<Pomodoro>> {
    diesel::insert_into(pomodoro_timers::table)
        .values((
            pomodoro_timers::user_id.eq(user_id),
            pomodoro_timers::ends_at.eq(ends_at),
            pomodoro_timers::version.eq(FIRST_VERSION),
        ))
        .on_conflict_do_nothing()
        .returning(Pomodoro::as_returning())
        .get_result(conn)
        .await
        .optional()
}

/// Replaces the Pomodoro of the learner `user_id` that has `version`; `None`
/// when that is not the remembered one. A single statement, so of several at
/// once only one wins.
pub async fn replace(
    conn: &mut AsyncPgConnection,
    user_id: &str,
    version: i64,
    ends_at: i64,
) -> diesel::QueryResult<Option<Pomodoro>> {
    diesel::update(pomodoro_timers::table.find(user_id))
        .filter(pomodoro_timers::version.eq(version))
        .set((
            pomodoro_timers::ends_at.eq(ends_at),
            pomodoro_timers::version.eq(pomodoro_timers::version + 1),
        ))
        .returning(Pomodoro::as_returning())
        .get_result(conn)
        .await
        .optional()
}
