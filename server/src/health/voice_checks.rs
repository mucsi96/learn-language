use std::time::Duration;

use serde::Serialize;
use tokio::sync::watch;

use crate::ai::AiClient;

/// How long after a check has ended the next one begins.
const PAUSE: Duration = Duration::from_secs(15);

/// How long the complete list may take in a check, all its pages together.
/// Learners who load the voices are given longer.
const TIMEOUT: Duration = Duration::from_secs(3);

/// The regular checks that the voices of the ElevenLabs account can be loaded.
/// They run on their own, so asking for their result never triggers one.
#[derive(Clone)]
pub struct VoiceChecks {
    latest: watch::Receiver<VoicesStatus>,
}

/// What the latest finished check found.
#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum VoicesStatus {
    Working,
    Failed,
    /// No check has ended yet.
    Unchecked,
}

impl VoiceChecks {
    /// Begins the first check without waiting for it. The checks go on until
    /// the server stops.
    pub fn start(ai: AiClient) -> Self {
        let (result, latest) = watch::channel(VoicesStatus::Unchecked);
        tokio::spawn(async move {
            loop {
                result.send_replace(check(&ai).await);
                tokio::time::sleep(PAUSE).await;
            }
        });
        Self { latest }
    }

    pub(super) fn status(&self) -> VoicesStatus {
        *self.latest.borrow()
    }
}

/// An account without voices is as good as any: only loading them counts.
async fn check(ai: &AiClient) -> VoicesStatus {
    match tokio::time::timeout(TIMEOUT, ai.voices()).await {
        Ok(Ok(_)) => VoicesStatus::Working,
        Ok(Err(error)) => {
            tracing::warn!(%error, "the voices cannot be loaded");
            VoicesStatus::Failed
        }
        Err(_) => {
            tracing::warn!("the voices do not load in time");
            VoicesStatus::Failed
        }
    }
}
