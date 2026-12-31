//! Decides whether a picture may be asked for or a text read aloud now.

use std::sync::Arc;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::{Duration, Instant};

use tokio::sync::{Mutex, Notify};
use tokio::time::timeout;

use super::{Kind, Limits, is_reached};
use crate::db::DbPool;
use crate::error::AppError;

/// How long work counts towards the limit per minute, from its turn on. A
/// second more than the limit says: a request reaches its provider a little
/// later than its turn, and not always equally late, so two could otherwise
/// arrive less than 60 seconds apart.
pub const MINUTE: Duration = Duration::from_secs(61);

/// How soon waiting work tries again when no other work has ended: a minute can
/// pass, and the learner can change the limits.
const RETRY_INTERVAL: Duration = Duration::from_secs(1);

/// What a turn is for.
#[derive(Clone, Copy)]
pub enum Work {
    /// A picture of an example.
    Picture,
    /// A text of a card that gets its audio.
    CardText,
    /// A text the learner wants to hear at once, to compare voices.
    Listening,
}

impl Work {
    /// Whose limits it keeps to.
    fn kind(self) -> Kind {
        match self {
            Self::Picture => Kind::Images,
            Self::CardText | Self::Listening => Kind::Audio,
        }
    }

    /// Whether it keeps to the limits per minute and of concurrent requests, and
    /// counts for them. The daily limit holds for all work.
    fn is_paced(self) -> bool {
        match self {
            Self::Picture | Self::CardText => true,
            Self::Listening => false,
        }
    }
}

/// Gives every picture and every text of the product its turn. Clones share what
/// they count, which is kept in memory only, like the work itself.
#[derive(Clone)]
pub struct Turns {
    /// How long work counts towards the limit per minute: `MINUTE`, except in the test pod.
    minute: Duration,
    images: Arc<Tally>,
    audio: Arc<Tally>,
}

/// What is counted of one kind.
#[derive(Default)]
struct Tally {
    /// When the paced work of the last minute got its turns.
    granted: Mutex<Vec<Instant>>,
    /// All work being made.
    being_made: AtomicUsize,
    /// The paced work among it.
    paced_being_made: AtomicUsize,
    /// Notified whenever a turn ends.
    ended: Notify,
}

/// What work that wants to begin has to do.
pub enum Next {
    Granted(Turn),
    /// Try again later: the limits leave no room now.
    Wait,
    /// Not today: the daily limit is reached. Has the reason shown to the learner.
    Refused(String),
}

/// The permission to ask for one picture or text, which counts as being made
/// until this is dropped.
pub struct Turn {
    tally: Arc<Tally>,
    is_paced: bool,
}

impl Turn {
    fn begin(tally: &Arc<Tally>, is_paced: bool) -> Self {
        tally.being_made.fetch_add(1, Ordering::SeqCst);
        if is_paced {
            tally.paced_being_made.fetch_add(1, Ordering::SeqCst);
        }
        Self {
            tally: Arc::clone(tally),
            is_paced,
        }
    }
}

impl Drop for Turn {
    fn drop(&mut self) {
        self.tally.being_made.fetch_sub(1, Ordering::SeqCst);
        if self.is_paced {
            self.tally.paced_being_made.fetch_sub(1, Ordering::SeqCst);
        }
        self.tally.ended.notify_waiters();
    }
}

impl Turns {
    pub fn new(minute: Duration) -> Self {
        Self {
            minute,
            images: Arc::default(),
            audio: Arc::default(),
        }
    }

    fn tally(&self, kind: Kind) -> &Arc<Tally> {
        match kind {
            Kind::Images => &self.images,
            Kind::Audio => &self.audio,
        }
    }

    /// Waits until the limits have room for `work`, however long that takes. Fails
    /// only with the reason shown to the learner when the daily limit is reached.
    /// Callers must not hold a database connection, as for `try_next`.
    pub async fn wait_for(&self, work: Work, pool: &DbPool) -> Result<Turn, String> {
        loop {
            // Before trying, so that a turn which ends meanwhile is not missed.
            let ended = self.tally(work.kind()).ended.notified();
            match self.try_next(work, pool).await {
                Next::Granted(turn) => return Ok(turn),
                Next::Refused(reason) => return Err(reason),
                // Tries again either way.
                Next::Wait => _ = timeout(RETRY_INTERVAL, ended).await,
            }
        }
    }

    /// Lets the caller begin `work` if the limits, as they are set now, have room
    /// for it. It has to wait, too, when that cannot be told now, because waiting
    /// never makes work fail. Callers must not hold a database connection: those
    /// that wait here could then keep the pool from having one left for this.
    pub async fn try_next(&self, work: Work, pool: &DbPool) -> Next {
        self.check(work, pool).await.unwrap_or_else(|error| {
            tracing::error!(%error, "checking the limits failed");
            Next::Wait
        })
    }

    async fn check(&self, work: Work, pool: &DbPool) -> Result<Next, AppError> {
        let tally = self.tally(work.kind());
        // Kept to the end, so that no two callers take the same room.
        let mut granted = tally.granted.lock().await;
        let mut conn = pool.get().await?;
        let limits = Limits::load(&mut conn, work.kind()).await?;
        granted.retain(|at| at.elapsed() < self.minute);
        // Before today's calls: a call is logged before its turn ends, so one that
        // finishes in between is counted twice, which only means waiting, and never missed.
        let being_made = tally.being_made.load(Ordering::SeqCst);
        let paced_being_made = tally.paced_being_made.load(Ordering::SeqCst);
        let today = limits.today(&mut conn).await?;
        // Not while work being made fills the limit: what fails makes room.
        if today.is_reached() {
            return Ok(Next::Refused(today.reason()));
        }
        let is_held_back = work.is_paced()
            && (is_reached(limits.per_minute, granted.len())
                || is_reached(limits.max_concurrent, paced_being_made));
        if is_held_back || today.is_reached_with(being_made) {
            return Ok(Next::Wait);
        }
        if work.is_paced() {
            granted.push(Instant::now());
        }
        Ok(Next::Granted(Turn::begin(tally, work.is_paced())))
    }
}
