//! Axum's extractors, with rejections turned into `AppError`, so every error
//! response has the same JSON shape.

use std::error::Error;
use std::time::Duration;

use axum::RequestExt;
use axum::body::{self, Body};
use axum::extract::{FromRequest, FromRequestParts, Request};
use http_body_util::{BodyExt, LengthLimitError};
use tokio::time::timeout;

use crate::error::AppError;

/// The query string. A parameter given several times can be read into a `Vec`.
#[derive(FromRequestParts)]
#[from_request(via(axum_extra::extract::Query), rejection(AppError))]
pub struct Query<T>(pub T);

#[derive(FromRequestParts)]
#[from_request(via(axum::extract::Path), rejection(AppError))]
pub struct Path<T>(pub T);

/// A JSON request body. Responses use `axum::Json`.
#[derive(FromRequest)]
#[from_request(via(axum::Json), rejection(AppError))]
pub struct Json<T>(pub T);

/// The request body as it is, up to the route's `DefaultBodyLimit`.
pub struct Bytes(pub body::Bytes);

/// How long the rest of a body that is too large is waited for.
const REST_TIMEOUT: Duration = Duration::from_secs(30);

// By hand, because axum's `Bytes` answers a body that is too large while it is
// still being sent. The connection is then closed on the sender, and the gateway
// reports a failure of its own in place of the answer.
impl<S: Send + Sync> FromRequest<S> for Bytes {
    type Rejection = AppError;

    async fn from_request(request: Request, _: &S) -> Result<Self, Self::Rejection> {
        let mut body = request.into_limited_body();
        match (&mut body).collect().await {
            Ok(collected) => Ok(Self(collected.to_bytes())),
            Err(error) if is_too_large(&error) => {
                // The answer is the same when the rest does not come in time.
                let _ = timeout(REST_TIMEOUT, discard_rest(body)).await;
                Err(AppError::PayloadTooLarge)
            }
            Err(_) => Err(AppError::BadRequest),
        }
    }
}

fn is_too_large(error: &axum::Error) -> bool {
    error
        .source()
        .is_some_and(|source| source.is::<LengthLimitError>())
}

/// Receives what is left of a `body` over its limit without keeping it. Every
/// further part of it is over the limit, too.
async fn discard_rest(mut body: Body) {
    while let Some(part) = body.frame().await {
        if part.is_err_and(|error| !is_too_large(&error)) {
            break;
        }
    }
}
