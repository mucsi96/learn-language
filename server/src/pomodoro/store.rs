use diesel::pg::Pg;
use diesel::sql_types::{BigInt, Nullable};
use diesel::{ExpressionMethods, OptionalExtension, QueryDsl, Queryable, SelectableHelper};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use super::{Pomodoro, Timer};
use crate::schema::learn_language::pomodoro_timers;

/// The version of a learner's first Pomodoro; every change adds 1.
pub const FIRST_VERSION: i64 = 1;

/// The columns `ends_at` and `remaining_ms`, exactly one of which is set.
type TimerColumns = (Option<i64>, Option<i64>);

impl From<Timer> for TimerColumns {
    fn from(timer: Timer) -> Self {
        match timer {
            Timer::Running { ends_at } => (Some(ends_at), None),
            Timer::Paused { remaining_ms } => (None, Some(remaining_ms)),
        }
    }
}

impl Queryable<(Nullable<BigInt>, Nullable<BigInt>), Pg> for Timer {
    type Row = TimerColumns;

    fn build(columns: TimerColumns) -> diesel::deserialize::Result<Self> {
        match columns {
            (Some(ends_at), None) => Ok(Self::Running { ends_at }),
            (None, Some(remaining_ms)) => Ok(Self::Paused { remaining_ms }),
            _ => Err("a Pomodoro has either an end or a time left".into()),
        }
    }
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
    timer: Timer,
) -> diesel::QueryResult<Option<Pomodoro>> {
    let (ends_at, remaining_ms) = timer.into();
    diesel::insert_into(pomodoro_timers::table)
        .values((
            pomodoro_timers::user_id.eq(user_id),
            pomodoro_timers::ends_at.eq(ends_at),
            pomodoro_timers::remaining_ms.eq(remaining_ms),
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
    timer: Timer,
) -> diesel::QueryResult<Option<Pomodoro>> {
    let (ends_at, remaining_ms) = timer.into();
    diesel::update(pomodoro_timers::table.find(user_id))
        .filter(pomodoro_timers::version.eq(version))
        .set((
            pomodoro_timers::ends_at.eq(ends_at),
            pomodoro_timers::remaining_ms.eq(remaining_ms),
            pomodoro_timers::version.eq(pomodoro_timers::version + 1),
        ))
        .returning(Pomodoro::as_returning())
        .get_result(conn)
        .await
        .optional()
}
