//! Verifies the platform's access tokens. The gateway signs the user in, but
//! the API still checks every token itself: signature, issuer, audience,
//! expiry, not-before, scope and role. `axum-jwt-auth` fetches, caches and
//! refreshes the issuer's signing keys and validates the token; this module
//! finds the keys through OIDC discovery and checks the scope and role.

use std::sync::Arc;
use std::time::Duration;

use axum::extract::{FromRef, FromRequestParts};
use axum::http::request::Parts;
use axum_extra::TypedHeader;
use axum_extra::headers::{Authorization, authorization::Bearer};
use axum_jwt_auth::{JwtDecoder, RemoteJwksDecoder};
use jsonwebtoken::{Algorithm, Validation};
use serde::Deserialize;

use crate::error::AppError;

/// Scope the platform's SPA registration grants for this API.
const SCOPE: &str = "api-access";

/// Role for reading, which every learner has.
const READ_DECKS: &str = "readDecks";

/// Role for changes.
const CREATE_DECK: &str = "createDeck";

/// Validates access tokens against the issuer's current signing keys.
#[derive(Clone)]
pub struct Auth {
    decoder: Arc<RemoteJwksDecoder>,
}

#[derive(Debug, thiserror::Error)]
pub enum AuthSetupError {
    #[error("OIDC discovery failed: {0}")]
    Discovery(#[from] reqwest::Error),
    #[error("OIDC discovery names issuer {found}, expected {expected}")]
    IssuerMismatch { found: String, expected: String },
    #[error("fetching the signing keys failed: {0}")]
    Keys(#[from] axum_jwt_auth::Error),
}

#[derive(Deserialize)]
struct Discovery {
    issuer: String,
    jwks_uri: String,
}

#[derive(Deserialize)]
struct Claims {
    /// Who the token was issued for: the same for every sign-in of a user.
    sub: String,
    #[serde(default)]
    scp: String,
    #[serde(default)]
    roles: Vec<String>,
}

impl Auth {
    /// Finds the issuer's signing keys and fetches them, so the server only
    /// starts when it can verify tokens. The keys are refreshed in the background.
    pub async fn connect(issuer: &str, audience: &str) -> Result<Self, AuthSetupError> {
        let client = reqwest::Client::builder()
            .timeout(Duration::from_secs(10))
            .redirect(reqwest::redirect::Policy::none())
            .build()?;
        let discovery: Discovery = client
            .get(format!("{issuer}/.well-known/openid-configuration"))
            .send()
            .await?
            .error_for_status()?
            .json()
            .await?;
        if discovery.issuer != issuer {
            return Err(AuthSetupError::IssuerMismatch {
                found: discovery.issuer,
                expected: issuer.to_owned(),
            });
        }

        let mut validation = Validation::new(Algorithm::RS256);
        validation.set_issuer(&[issuer]);
        validation.set_audience(&[audience]);
        validation.validate_nbf = true;
        let decoder = RemoteJwksDecoder::builder()
            .jwks_url(discovery.jwks_uri)
            .validation(validation)
            .client(client)
            .build()?;
        // The refresh task runs for the life of the process, so its
        // cancellation token is not kept.
        decoder.initialize().await?;
        Ok(Self {
            decoder: Arc::new(decoder),
        })
    }

    /// The claims of a valid token that has the API scope.
    async fn verify(&self, token: &str) -> Result<Claims, AppError> {
        let claims = JwtDecoder::<Claims>::decode(self.decoder.as_ref(), token)
            .await
            .map_err(|_| AppError::Unauthorized)?
            .claims;
        if claims.scp.split_whitespace().any(|scope| scope == SCOPE) {
            Ok(claims)
        } else {
            Err(AppError::Forbidden)
        }
    }
}

impl Claims {
    fn has_role(&self, role: &str) -> bool {
        self.roles.iter().any(|granted| granted == role)
    }
}

/// The request's bearer token. A missing or empty one, or credentials of any
/// other kind, are `Unauthorized`.
pub async fn bearer_token(parts: &mut Parts) -> Result<Bearer, AppError> {
    let TypedHeader(Authorization(bearer)) =
        TypedHeader::<Authorization<Bearer>>::from_request_parts(parts, &())
            .await
            .map_err(|_| AppError::Unauthorized)?;
    Ok(bearer)
}

/// The claims of the request's bearer token, once it is verified and has the API scope.
async fn verified_claims<S>(parts: &mut Parts, state: &S) -> Result<Claims, AppError>
where
    Auth: FromRef<S>,
    S: Send + Sync,
{
    let bearer = bearer_token(parts).await?;
    Auth::from_ref(state).verify(bearer.token()).await
}

/// Checks the request's bearer token for the API scope and `role` and returns
/// its user. Each role is an extractor whose `from_request_parts` calls this,
/// so a handler names the role it needs among its arguments.
pub async fn require_role<S>(parts: &mut Parts, state: &S, role: &str) -> Result<String, AppError>
where
    Auth: FromRef<S>,
    S: Send + Sync,
{
    let claims = verified_claims(parts, state).await?;
    if claims.has_role(role) {
        Ok(claims.sub)
    } else {
        Err(AppError::Forbidden)
    }
}

/// A signed-in learner with the `readDecks` role, the role every learner has.
pub struct ReadDecks {
    /// The verified token's `sub`: whose data a request may reach.
    pub user_id: String,
}

impl<S> FromRequestParts<S> for ReadDecks
where
    Auth: FromRef<S>,
    S: Send + Sync,
{
    type Rejection = AppError;

    async fn from_request_parts(parts: &mut Parts, state: &S) -> Result<Self, Self::Rejection> {
        let user_id = require_role(parts, state, READ_DECKS).await?;
        Ok(Self { user_id })
    }
}

/// A signed-in learner with the `createDeck` role, needed for every change and
/// for the known words, the API tokens, the model choices and the voices, even
/// to list them.
pub struct CreateDeck {
    /// The verified token's `sub`: whose data a request may change.
    pub user_id: String,
}

impl<S> FromRequestParts<S> for CreateDeck
where
    Auth: FromRef<S>,
    S: Send + Sync,
{
    type Rejection = AppError;

    async fn from_request_parts(parts: &mut Parts, state: &S) -> Result<Self, Self::Rejection> {
        let user_id = require_role(parts, state, CREATE_DECK).await?;
        Ok(Self { user_id })
    }
}

/// A signed-in learner who may read decks or create them: either role is enough.
pub struct DeckAccess {
    /// Whether they have the `createDeck` role, so they may make changes too.
    pub may_create: bool,
}

impl<S> FromRequestParts<S> for DeckAccess
where
    Auth: FromRef<S>,
    S: Send + Sync,
{
    type Rejection = AppError;

    async fn from_request_parts(parts: &mut Parts, state: &S) -> Result<Self, Self::Rejection> {
        let claims = verified_claims(parts, state).await?;
        let may_create = claims.has_role(CREATE_DECK);
        if may_create || claims.has_role(READ_DECKS) {
            Ok(Self { may_create })
        } else {
            Err(AppError::Forbidden)
        }
    }
}
