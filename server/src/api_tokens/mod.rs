//! The API tokens the learner gives to tools outside the app, each for one
//! purpose. A token is given out only once, when it is generated.

use axum::extract::State;
use axum::http::StatusCode;
use axum::routing::{delete, get};
use axum::{Json, Router};
use base64::prelude::{BASE64_URL_SAFE_NO_PAD, Engine};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;

mod access;
mod cipher;
mod store;

pub use access::{DictionaryToken, KnownCardsExportToken};
pub use cipher::TokenCipher;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/api-tokens", get(list).post(generate))
        .route("/api-tokens/{id}", delete(remove))
}

/// An API token as the API Tokens page shows it, without the token itself.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ApiToken {
    id: i32,
    name: String,
    scope: String,
    created_at: DateTime<Utc>,
}

impl From<store::TokenListing> for ApiToken {
    fn from(token: store::TokenListing) -> Self {
        Self {
            id: token.id,
            name: token.name,
            scope: token.scope,
            created_at: token.created_at.and_utc(),
        }
    }
}

/// Every API token, oldest first.
async fn list(_: CreateDeck, DbConn(mut conn): DbConn) -> Result<Json<Vec<ApiToken>>, AppError> {
    let tokens = store::list(&mut conn).await?;
    Ok(Json(tokens.into_iter().map(ApiToken::from).collect()))
}

/// What the API Tokens page sends to generate a token.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct NewApiToken {
    name: TokenName,
    scope: Scope,
}

/// Generates a token and answers it as plain text, the only time it is given out.
async fn generate(
    _: CreateDeck,
    State(cipher): State<TokenCipher>,
    DbConn(mut conn): DbConn,
    extract::Json(new): extract::Json<NewApiToken>,
) -> Result<(StatusCode, String), AppError> {
    let token = random_token();
    let encrypted_token = cipher.encrypt(&token).map_err(AppError::internal)?;
    store::add(
        &mut conn,
        store::NewToken {
            name: new.name.as_str(),
            scope: new.scope.as_str(),
            encrypted_token: &encrypted_token,
            created_at: Utc::now().naive_utc(),
        },
    )
    .await?;
    Ok((StatusCode::CREATED, token))
}

/// Deletes a token for good. A token that is already gone is what the learner
/// asked for, not an error.
async fn remove(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Path(id): extract::Path<i32>,
) -> Result<StatusCode, AppError> {
    store::delete(&mut conn, id).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// 48 bytes from a cryptographically secure generator, which URL-safe Base64
/// writes as 64 characters.
fn random_token() -> String {
    BASE64_URL_SAFE_NO_PAD.encode(rand::random::<[u8; 48]>())
}

/// The one purpose a token is accepted for.
#[derive(Clone, Copy, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
enum Scope {
    /// Looking up words from an e-book reader.
    Dictionary,
    /// Downloading the known words.
    KnownCardsExport,
}

impl Scope {
    fn as_str(self) -> &'static str {
        match self {
            Self::Dictionary => "DICTIONARY",
            Self::KnownCardsExport => "KNOWN_CARDS_EXPORT",
        }
    }
}

/// Longest token name, in characters, as the database stores it.
const MAX_NAME_LEN: usize = 255;

/// A token's name without surrounding whitespace: never empty, and at most
/// `MAX_NAME_LEN` characters. Names need not be unique.
#[derive(Deserialize)]
#[serde(try_from = "String")]
struct TokenName(String);

impl TokenName {
    fn as_str(&self) -> &str {
        &self.0
    }
}

impl TryFrom<String> for TokenName {
    type Error = &'static str;

    fn try_from(name: String) -> Result<Self, Self::Error> {
        let name = name.trim();
        if name.is_empty() || name.chars().count() > MAX_NAME_LEN {
            return Err("an API token needs a name of 1 to 255 characters");
        }
        Ok(Self(name.to_owned()))
    }
}
