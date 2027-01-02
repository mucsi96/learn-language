use std::borrow::Cow;

use axum::Json;
use axum::extract::rejection::{JsonRejection, PathRejection};
use axum::http::{StatusCode, header};
use axum::response::{IntoResponse, Response};
use axum_extra::extract::QueryRejection;
use diesel_async::pooled_connection::bb8::RunError;
use serde::Serialize;
use tokio::task::JoinError;

use crate::ai::{self, AiError};
use crate::chat_answers::AllFailed;
use crate::provider_billing::BillingProvider;

type Source = Box<dyn std::error::Error + Send + Sync>;

/// Every failure a request can end in. The response never carries the source.
#[derive(Debug, thiserror::Error)]
pub enum AppError {
    #[error("bad request")]
    BadRequest,
    /// A request the route understood but refuses, with a message for the caller.
    #[error("invalid request: {0}")]
    Invalid(Cow<'static, str>),
    #[error("missing or invalid access token")]
    Unauthorized,
    #[error("access token lacks the required scope or role")]
    Forbidden,
    #[error("not found")]
    NotFound,
    /// What the request is about does not exist, with a message for the caller.
    #[error("missing: {0}")]
    Missing(&'static str),
    /// A request the current state does not allow, with a message for the caller.
    #[error("conflict: {0}")]
    Conflict(Cow<'static, str>),
    /// A request body over the route's limit, with a message for the caller.
    #[error("too large: {0}")]
    PayloadTooLarge(&'static str),
    /// An AI provider refused the work for billing reasons, which the caller is told.
    #[error("{} refused the work for billing reasons", .0.name())]
    ProviderBilling(BillingProvider),
    /// Another service did not do its part, with a message for the caller.
    #[error("{message}: {source}")]
    BadGateway {
        message: &'static str,
        source: Source,
    },
    /// Something the work needs is missing for now, with a message for the caller.
    #[error("not ready: {0}")]
    NotReady(Cow<'static, str>),
    #[error("a dependency is unavailable: {0}")]
    Unavailable(Source),
    #[error("internal error: {0}")]
    Internal(Source),
}

impl AppError {
    /// For a route that has no message of its own.
    pub const BODY_TOO_LARGE: Self = Self::PayloadTooLarge("Request body too large");

    pub fn unavailable(source: impl Into<Source>) -> Self {
        Self::Unavailable(source.into())
    }

    pub fn internal(source: impl Into<Source>) -> Self {
        Self::Internal(source.into())
    }

    /// Work that an AI provider did not do because of `source`. The caller is told
    /// `message`, or the reason when it was refused for billing reasons.
    pub fn failed_ai_work(message: &'static str, source: Source) -> Self {
        match ai::billing_refusal(source.as_ref()) {
            Some(provider) => Self::ProviderBilling(provider),
            None => Self::BadGateway { message, source },
        }
    }

    /// Logs a failure that is not the caller's and returns the status and the
    /// message for the caller.
    pub fn report(&self) -> (StatusCode, Cow<'_, str>) {
        let (status, message) = match self {
            Self::BadRequest => (StatusCode::BAD_REQUEST, "Bad request"),
            Self::Invalid(message) => (StatusCode::BAD_REQUEST, message.as_ref()),
            Self::Unauthorized => (StatusCode::UNAUTHORIZED, "Unauthorized"),
            Self::Forbidden => (StatusCode::FORBIDDEN, "Forbidden"),
            Self::NotFound => (StatusCode::NOT_FOUND, "Not found"),
            Self::Missing(message) => (StatusCode::NOT_FOUND, *message),
            Self::Conflict(message) => (StatusCode::CONFLICT, message.as_ref()),
            Self::PayloadTooLarge(message) => (StatusCode::PAYLOAD_TOO_LARGE, *message),
            Self::ProviderBilling(provider) => {
                tracing::warn!(error = %self);
                return (StatusCode::PAYMENT_REQUIRED, provider.reason().into());
            }
            Self::BadGateway { message, source } => {
                tracing::error!(?source, "{message}");
                (StatusCode::BAD_GATEWAY, *message)
            }
            Self::NotReady(message) => {
                tracing::warn!(error = %self);
                (StatusCode::SERVICE_UNAVAILABLE, message.as_ref())
            }
            Self::Unavailable(_) => {
                tracing::warn!(error = %self);
                (StatusCode::SERVICE_UNAVAILABLE, "Service unavailable")
            }
            Self::Internal(_) => {
                tracing::error!(error = %self);
                (StatusCode::INTERNAL_SERVER_ERROR, "Internal server error")
            }
        };
        (status, message.into())
    }
}

/// No connection within the pool's timeout, or the database refused one.
impl From<RunError> for AppError {
    fn from(error: RunError) -> Self {
        Self::unavailable(error)
    }
}

impl From<AiError> for AppError {
    fn from(error: AiError) -> Self {
        match error {
            AiError::Billing { provider, .. } => Self::ProviderBilling(provider),
            AiError::Refused { .. } | AiError::Unanswered(_) => Self::unavailable(error),
        }
    }
}

impl From<AllFailed> for AppError {
    fn from(failed: AllFailed) -> Self {
        match failed.billing {
            Some(provider) => Self::ProviderBilling(provider),
            None => Self::Conflict(failed.to_string().into()),
        }
    }
}

impl From<diesel::result::Error> for AppError {
    fn from(error: diesel::result::Error) -> Self {
        Self::internal(error)
    }
}

impl From<JoinError> for AppError {
    fn from(error: JoinError) -> Self {
        Self::internal(error)
    }
}

impl From<QueryRejection> for AppError {
    fn from(_: QueryRejection) -> Self {
        Self::BadRequest
    }
}

impl From<PathRejection> for AppError {
    fn from(_: PathRejection) -> Self {
        Self::BadRequest
    }
}

impl From<JsonRejection> for AppError {
    fn from(rejection: JsonRejection) -> Self {
        match rejection.status() {
            StatusCode::PAYLOAD_TOO_LARGE => Self::BODY_TOO_LARGE,
            _ => Self::BadRequest,
        }
    }
}

#[derive(Serialize)]
struct ErrorBody<'a> {
    error: &'a str,
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, error) = self.report();
        let body = Json(ErrorBody { error: &error });
        if let Self::Unauthorized = self {
            (status, [(header::WWW_AUTHENTICATE, "Bearer")], body).into_response()
        } else {
            (status, body).into_response()
        }
    }
}
