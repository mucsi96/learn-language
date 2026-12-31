//! Billing trouble at the AI providers: which of them refused work because of
//! credits, payment or a spending limit, remembered until the learner says
//! that it is resolved.

use axum::routing::{delete, get};
use axum::{Json, Router};
use chrono::{DateTime, Utc};
use diesel_async::AsyncPgConnection;
use serde::Serialize;
use uuid::Uuid;

use crate::AppState;
use crate::auth::{CreateDeck, DeckAccess};
use crate::chat_model_settings::Provider;
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::extract;

mod store;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/provider-billing-issues", get(list))
        .route("/provider-billing-issues/{occurrence_id}", delete(resolve))
}

/// An AI provider whose billing refusals are told to the learner.
#[derive(Clone, Copy, Debug)]
pub enum BillingProvider {
    OpenAi,
    Anthropic,
    Xai,
    /// For chat answers and audio alike.
    Google,
    ElevenLabs,
}

impl From<Provider> for BillingProvider {
    fn from(provider: Provider) -> Self {
        match provider {
            Provider::OpenAi => Self::OpenAi,
            Provider::Anthropic => Self::Anthropic,
            Provider::Xai => Self::Xai,
            Provider::Google => Self::Google,
        }
    }
}

impl BillingProvider {
    const ALL: [Self; 5] = [
        Self::OpenAi,
        Self::Anthropic,
        Self::Xai,
        Self::Google,
        Self::ElevenLabs,
    ];

    /// The value it is stored as.
    fn as_str(self) -> &'static str {
        match self {
            Self::OpenAi => "OPENAI",
            Self::Anthropic => "ANTHROPIC",
            Self::Xai => "XAI",
            Self::Google => "GOOGLE",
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
    pub fn name(self) -> &'static str {
        match self {
            Self::OpenAi => "OpenAI",
            Self::Anthropic => "Anthropic",
            Self::Xai => "xAI",
            Self::Google => "Google Gemini",
            Self::ElevenLabs => "ElevenLabs",
        }
    }

    /// Its page for credits, payment and limits.
    fn billing_url(self) -> &'static str {
        match self {
            Self::OpenAi => "https://platform.openai.com/settings/organization/billing/",
            Self::Anthropic => "https://platform.claude.com/settings/billing",
            Self::Xai => "https://console.x.ai/team/default/billing",
            Self::Google => "https://aistudio.google.com/usage?tab=billing",
            Self::ElevenLabs => "https://elevenlabs.io/app/subscription",
        }
    }

    /// Why its work failed and what to do about it, as the learner reads it.
    pub fn reason(self) -> String {
        format!(
            "{} reported an API credit or billing problem. Review credits, payment settings and \
             spending limits, then retry the failed operation.",
            self.name()
        )
    }

    /// Whether `text` is the `reason` of one of them.
    pub fn is_reason(text: &str) -> bool {
        Self::ALL
            .into_iter()
            .any(|provider| provider.reason() == text)
    }
}

/// Remembers that `provider` has just refused work for billing reasons. A
/// failure to do so is only logged: the work has failed either way.
pub async fn remember(pool: &DbPool, provider: BillingProvider) {
    let remembered: Result<(), AppError> = async {
        let mut conn = pool.get().await?;
        store::remember(&mut conn, provider.as_str(), Uuid::new_v4(), Utc::now()).await?;
        Ok(())
    }
    .await;
    if let Err(error) = remembered {
        tracing::error!(%error, provider = provider.name(), "remembering billing trouble failed");
    }
}

/// What every page shows about billing.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct BillingStatus {
    /// Whether the learner may mark trouble as resolved.
    can_resolve: bool,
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
async fn list(
    access: DeckAccess,
    DbConn(mut conn): DbConn,
) -> Result<Json<BillingStatus>, AppError> {
    status(&mut conn, access.may_create).await.map(Json)
}

/// Ends the trouble of one refusal and answers what is left. That may be a
/// newer refusal of the same provider. Trouble that is already gone is no failure.
async fn resolve(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Path(occurrence_id): extract::Path<Uuid>,
) -> Result<Json<BillingStatus>, AppError> {
    store::resolve(&mut conn, occurrence_id).await?;
    status(&mut conn, true).await.map(Json)
}

async fn status(
    conn: &mut AsyncPgConnection,
    can_resolve: bool,
) -> Result<BillingStatus, AppError> {
    let issues = store::list(conn)
        .await?
        .into_iter()
        .map(BillingIssue::try_from)
        .collect::<Result<_, _>>()?;
    Ok(BillingStatus {
        can_resolve,
        issues,
    })
}
