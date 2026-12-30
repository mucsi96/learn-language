//! How many pictures image models may be asked for, counting all pages, cards
//! and models together.

use diesel_async::AsyncPgConnection;

mod store;
mod turns;

pub use turns::{ImageTurns, Next, Turn};

/// The limits the learner set. 0 is no limit.
struct Limits {
    /// How many pictures may be asked for in any 60 seconds.
    per_minute: usize,
    /// How many pictures may be made at the same time.
    max_concurrent: usize,
}

impl Limits {
    /// The remembered limits, and for those never set what they are then.
    async fn load(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Self> {
        let values = store::values(conn).await?;
        let limit = |key: &str, never_set: usize| {
            values.get(key).map_or(never_set, |&value| {
                // A negative limit cannot be set.
                usize::try_from(value).unwrap_or(0)
            })
        };
        Ok(Self {
            per_minute: limit("image-per-minute", 6),
            max_concurrent: limit("image-max-concurrent", 0),
        })
    }
}
