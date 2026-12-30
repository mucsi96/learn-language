//! Accepts the API tokens of tools outside the app, each only for its purpose.

use axum::extract::{FromRef, FromRequestParts};
use axum::http::request::Parts;

use super::{Scope, TokenCipher, store};
use crate::auth;
use crate::db::{DbConn, DbPool};
use crate::error::AppError;

/// Checks that the request's bearer token is an API token for `scope`. Each
/// scope is an extractor whose `from_request_parts` calls this, so a handler
/// names the token it needs among its arguments.
async fn require_scope<S>(parts: &mut Parts, state: &S, scope: Scope) -> Result<(), AppError>
where
    DbPool: FromRef<S>,
    TokenCipher: FromRef<S>,
    S: Send + Sync,
{
    let bearer = auth::bearer_token(parts).await?;
    // The connection goes back to the pool before the handler takes its own:
    // holding one while waiting for another could block the pool.
    let credentials = {
        let DbConn(mut conn) = DbConn::from_request_parts(parts, state).await?;
        store::credentials(&mut conn).await?
    };
    let cipher = TokenCipher::from_ref(state);
    let credential = credentials
        .iter()
        .find(|credential| cipher.matches(&credential.encrypted_token, bearer.token()))
        .ok_or(AppError::Unauthorized)?;
    if credential.scope == scope.as_str() {
        Ok(())
    } else {
        Err(AppError::Forbidden)
    }
}

/// An e-reader holding an API token for the e-book dictionary.
pub struct DictionaryToken;

impl<S> FromRequestParts<S> for DictionaryToken
where
    DbPool: FromRef<S>,
    TokenCipher: FromRef<S>,
    S: Send + Sync,
{
    type Rejection = AppError;

    async fn from_request_parts(parts: &mut Parts, state: &S) -> Result<Self, Self::Rejection> {
        require_scope(parts, state, Scope::Dictionary).await?;
        Ok(Self)
    }
}

/// A tool holding an API token for the known cards export.
pub struct KnownCardsExportToken;

impl<S> FromRequestParts<S> for KnownCardsExportToken
where
    DbPool: FromRef<S>,
    TokenCipher: FromRef<S>,
    S: Send + Sync,
{
    type Rejection = AppError;

    async fn from_request_parts(parts: &mut Parts, state: &S) -> Result<Self, Self::Rejection> {
        require_scope(parts, state, Scope::KnownCardsExport).await?;
        Ok(Self)
    }
}
