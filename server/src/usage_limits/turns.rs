//! Decides whether a picture may be asked for now.

use std::sync::Arc;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::{Duration, Instant};

use tokio::sync::Mutex;

use super::{Kind, Limits, is_reached};
use crate::db::DbPool;
use crate::error::AppError;

/// How long a picture counts towards the limit per minute, from its turn on. A
/// second more than the limit says: a request reaches its provider a little
/// later than its turn, and not always equally late, so two could otherwise
/// arrive less than 60 seconds apart.
const MINUTE: Duration = Duration::from_secs(61);

/// Gives every picture of the product its turn. Clones share what they count,
/// which is kept in memory only, like the work itself.
#[derive(Clone, Default)]
pub struct ImageTurns {
    /// When the pictures of the last minute got their turns.
    granted: Arc<Mutex<Vec<Instant>>>,
    being_made: Arc<AtomicUsize>,
}

/// What a picture that wants to be asked for has to do.
pub enum Next {
    Granted(Turn),
    /// Try again later: the limits leave no room now.
    Wait,
    /// Not today: the daily limit is reached. Has the reason shown to the learner.
    Refused(String),
}

/// The permission to ask for one picture, which counts as being made until this
/// is dropped.
pub struct Turn {
    being_made: Arc<AtomicUsize>,
}

impl Turn {
    fn begin(being_made: &Arc<AtomicUsize>) -> Self {
        being_made.fetch_add(1, Ordering::SeqCst);
        Self {
            being_made: Arc::clone(being_made),
        }
    }
}

impl Drop for Turn {
    fn drop(&mut self) {
        self.being_made.fetch_sub(1, Ordering::SeqCst);
    }
}

impl ImageTurns {
    /// Lets the caller ask for one picture if the limits, as they are set now,
    /// have room for it. Callers must not hold a database connection: those that
    /// wait here could then keep the pool from having one left for this.
    pub async fn try_next(&self, pool: &DbPool) -> Result<Next, AppError> {
        // Kept to the end, so that no two callers take the same room.
        let mut granted = self.granted.lock().await;
        let mut conn = pool.get().await?;
        let limits = Limits::load(&mut conn, Kind::Images).await?;
        granted.retain(|at| at.elapsed() < MINUTE);
        // Before today's calls: a picture is logged before its turn ends, so one that
        // finishes in between is counted twice, which only means waiting, and never missed.
        let being_made = self.being_made.load(Ordering::SeqCst);
        let today = limits.today(&mut conn).await?;
        // Not while pictures being made fill the limit: one that fails makes room.
        if today.is_reached() {
            return Ok(Next::Refused(today.reason()));
        }
        if is_reached(limits.per_minute, granted.len())
            || is_reached(limits.max_concurrent, being_made)
            || today.is_reached_with(being_made)
        {
            return Ok(Next::Wait);
        }
        granted.push(Instant::now());
        Ok(Next::Granted(Turn::begin(&self.being_made)))
    }
}
