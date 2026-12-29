//! Billing trouble at the AI providers: which of them refused work because of
//! credits, payment or a spending limit, remembered until the learner says
//! that it is resolved.

use axum::routing::get;
use axum::{Json, Router};
use chrono::{DateTime, Utc};
use serde::Serialize;
use uuid::Uuid;

use crate::AppState;
use crate::auth::DeckAccess;
use crate::db::DbConn;
use crate::error::AppError;

mod store;

pub fn routes() -> Router<AppState> {
    Router::new().route("/provider-billing-issues", get(list))
}

/// An AI provider whose billing refusals are told to the learner.
#[derive(Clone, Copy)]
enum BillingProvider {
    OpenAi,
    Anthropic,
    ElevenLabs,
}

impl BillingProvider {
    const ALL: [Self; 3] = [Self::OpenAi, Self::Anthropic, Self::ElevenLabs];

    /// The value it is stored as.
    fn as_str(self) -> &'static str {
        match self {
            Self::OpenAi => "OPENAI",
            Self::Anthropic => "ANTHROPIC",
            Self::ElevenLabs => "ELEVENLABS",
        }
    }

    /// The provider a stored value names.
    fn parse(stored: &str) -> Option<Self> {
        Self::ALL
            .into_iter()
            .find(|provider| provider.as_str() == stored)
    }

    /// What the learner knows it as.
    fn name(self) -> &'static str {
        match self {
            Self::OpenAi => "OpenAI",
            Self::Anthropic => "Anthropic",
            Self::ElevenLabs => "ElevenLabs",
        }
    }

    /// Its page for credits, payment and limits.
    fn billing_url(self) -> &'static str {
        match self {
            Self::OpenAi => "https://platform.openai.com/settings/organization/billing/",
            Self::Anthropic => "https://platform.claude.com/settings/billing",
            Self::ElevenLabs => "https://elevenlabs.io/app/subscription",
        }
    }

    /// Why its work failed and what to do about it, as the learner reads it.
    fn reason(self) -> String {
        format!(
            "{} reported an API credit or billing problem. Review credits, payment settings and \
             spending limits, then retry the failed operation.",
            self.name()
        )
    }
}

/// What every page shows about billing.
#[derive(Serialize)]
struct BillingStatus {
    /// At most one for each provider, in the order in which the trouble began.
    issues: Vec<BillingIssue>,
}

/// Billing trouble at one provider, as its alert shows it.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct BillingIssue {
    /// Names the provider's latest billing refusal.
    occurrence_id: Uuid,
    provider: &'static str,
    reason: String,
    billing_url: &'static str,
    last_detected_at: DateTime<Utc>,
}

impl TryFrom<store::Issue> for BillingIssue {
    type Error = AppError;

    fn try_from(issue: store::Issue) -> Result<Self, Self::Error> {
        let provider = BillingProvider::parse(&issue.provider).ok_or_else(|| {
            AppError::internal(format!("unknown billing provider {}", issue.provider))
        })?;
        Ok(Self {
            occurrence_id: issue.occurrence_id,
            provider: provider.name(),
            reason: provider.reason(),
            billing_url: provider.billing_url(),
            last_detected_at: issue.last_detected_at,
        })
    }
}

/// The billing trouble the product remembers.
async fn list(_: DeckAccess, DbConn(mut conn): DbConn) -> Result<Json<BillingStatus>, AppError> {
    let issues = store::list(&mut conn)
        .await?
        .into_iter()
        .map(BillingIssue::try_from)
        .collect::<Result<_, _>>()?;
    Ok(Json(BillingStatus { issues }))
}
