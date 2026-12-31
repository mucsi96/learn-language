use std::time::Duration;

use serde::Serialize;
use tokio::sync::watch;
use tokio::time::Instant;

use crate::ai::AiClient;

/// How long after a check has ended the next one begins.
const PAUSE: Duration = Duration::from_secs(15);

/// How long the complete list may take in a check, all its pages together.
/// Learners who load the voices are given longer.
const TIMEOUT: Duration = Duration::from_secs(3);

/// How long after its end a check still counts, unless a newer one has ended.
const MAX_AGE: Duration = Duration::from_secs(45);

/// The regular checks that the voices of the ElevenLabs account can be loaded.
/// They run on their own, so asking for their result never triggers one.
#[derive(Clone)]
pub struct VoiceChecks {
    latest: watch::Receiver<Option<Check>>,
}

/// A check that has ended.
#[derive(Clone, Copy)]
struct Check {
    ended: Instant,
    succeeded: bool,
}

/// What the latest finished check says about the voices now.
#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum VoicesStatus {
    Working,
    Failed,
    /// No check has ended yet.
    Unchecked,
    /// The latest check ended too long ago to count, whatever it found.
    Outdated,
}

impl VoiceChecks {
    /// Begins the first check without waiting for it. The checks go on until
    /// the server stops.
    pub fn start(ai: AiClient) -> Self {
        let (result, latest) = watch::channel(None);
        tokio::spawn(async move {
            loop {
                let succeeded = voices_load(&ai).await;
                let ended = Instant::now();
                result.send_replace(Some(Check { ended, succeeded }));
                tokio::time::sleep(PAUSE).await;
            }
        });
        Self { latest }
    }

    pub(super) fn status(&self) -> VoicesStatus {
        status(*self.latest.borrow(), Instant::now())
    }
}

fn status(latest: Option<Check>, now: Instant) -> VoicesStatus {
    match latest {
        None => VoicesStatus::Unchecked,
        Some(check) if now.duration_since(check.ended) > MAX_AGE => VoicesStatus::Outdated,
        Some(check) if check.succeeded => VoicesStatus::Working,
        Some(_) => VoicesStatus::Failed,
    }
}

/// An account without voices is as good as any: only loading them counts.
async fn voices_load(ai: &AiClient) -> bool {
    match tokio::time::timeout(TIMEOUT, ai.voices()).await {
        Ok(Ok(_)) => true,
        Ok(Err(error)) => {
            tracing::warn!(%error, "the voices cannot be loaded");
            false
        }
        Err(_) => {
            tracing::warn!("the voices do not load in time");
            false
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_check_counts_for_at_most_45_seconds() {
        let ended = Instant::now();
        let check = |succeeded| Some(Check { ended, succeeded });
        let cases = [
            (None, 0, VoicesStatus::Unchecked),
            (None, 45_001, VoicesStatus::Unchecked),
            (check(true), 0, VoicesStatus::Working),
            (check(true), 45_000, VoicesStatus::Working),
            (check(true), 45_001, VoicesStatus::Outdated),
            (check(false), 0, VoicesStatus::Failed),
            (check(false), 45_000, VoicesStatus::Failed),
            (check(false), 45_001, VoicesStatus::Outdated),
        ];
        for (latest, age, expected) in cases {
            let now = ended + Duration::from_millis(age);
            let succeeded = latest.map(|check| check.succeeded);
            assert_eq!(
                status(latest, now),
                expected,
                "succeeded: {succeeded:?}, {age} ms ago"
            );
        }
    }
}
