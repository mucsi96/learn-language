use std::env;
use std::time::Duration;

use azure_identity::WorkloadIdentityCredential;
use azure_security_keyvault_secrets::SecretClient;
use url::Url;

use crate::ai::{Endpoint, Endpoints};
use crate::stories::{self, StorageSettings};
use crate::usage_limits::MINUTE;

/// The container with the stories of audio collections.
const STORY_STORAGE_URL: &str = "https://ibari.blob.core.windows.net/learn-language";

/// Settings read at startup. A missing value stops the server.
pub struct Config {
    /// Holds the database password, so it is never logged.
    pub database_url: String,
    /// The access tokens' issuer, which also serves the OIDC discovery document.
    pub oidc_issuer: String,
    /// The API's app registration, the audience of its access tokens.
    pub api_client_id: String,
    /// The secret that protects the stored API tokens, so it is never logged.
    pub token_encryption_key: String,
    pub ai: Endpoints,
    /// How long work counts towards the limits per minute.
    pub rate_limit_minute: Duration,
    pub story_storage: StorageSettings,
    /// How long to wait between looking for stories whose preparation was interrupted or
    /// followed earlier rules.
    pub story_check_pause: Duration,
}

#[derive(Debug, thiserror::Error)]
pub enum ConfigError {
    #[error("environment variable {0} is required")]
    Missing(&'static str),
    #[error("Key Vault secret {0} is required")]
    MissingSecret(&'static str),
    #[error("reading Key Vault secret {name} failed: {source}")]
    KeyVault {
        name: &'static str,
        source: azure_core::Error,
    },
    #[error("DB_URL must be a postgres:// URL with a host")]
    InvalidDbUrl,
    #[error("OIDC_ISSUER must be an HTTPS URL, or HTTP on localhost")]
    InvalidOidcIssuer,
    #[error("{0} must be a whole number of milliseconds")]
    InvalidDuration(&'static str),
    #[error("STORY_STORAGE_URL must be a URL")]
    InvalidStoryStorageUrl,
}

impl Config {
    /// In production `AZURE_KEYVAULT_ENDPOINT` is set and the settings come from
    /// the app's Key Vault through workload identity. Elsewhere (the test pod)
    /// they come from environment variables.
    pub async fn load() -> Result<Self, ConfigError> {
        match optional("AZURE_KEYVAULT_ENDPOINT") {
            Some(endpoint) => Self::from_key_vault(&endpoint).await,
            None => Self::from_env(),
        }
    }

    fn from_env() -> Result<Self, ConfigError> {
        Ok(Self {
            database_url: database_url(
                &required("DB_URL")?,
                &required("DB_USERNAME")?,
                &required("DB_PASSWORD")?,
            )?,
            oidc_issuer: oidc_issuer(required("OIDC_ISSUER")?)?,
            api_client_id: required("API_CLIENT_ID")?,
            token_encryption_key: required("TOKEN_ENCRYPTION_KEY")?,
            ai: Endpoints {
                openai: Endpoint {
                    base_url: required("OPENAI_BASE_URL")?,
                    api_key: required("OPENAI_API_KEY")?,
                },
                anthropic: Endpoint {
                    base_url: required("ANTHROPIC_BASE_URL")?,
                    api_key: required("ANTHROPIC_API_KEY")?,
                },
                xai: Endpoint {
                    base_url: required("XAI_BASE_URL")?,
                    api_key: required("XAI_API_KEY")?,
                },
                gemini: Endpoint {
                    base_url: required("GEMINI_BASE_URL")?,
                    api_key: required("GEMINI_API_KEY")?,
                },
                elevenlabs: Endpoint {
                    base_url: required("ELEVENLABS_BASE_URL")?,
                    api_key: required("ELEVENLABS_API_KEY")?,
                },
            },
            rate_limit_minute: duration("RATE_LIMIT_MINUTE_MS", MINUTE)?,
            story_storage: StorageSettings {
                container: story_storage_url(&required("STORY_STORAGE_URL")?)?,
                credential: None,
                timeout: duration("STORY_STORAGE_TIMEOUT_MS", stories::TIMEOUT)?,
            },
            story_check_pause: duration("STORY_CHECK_PAUSE_MS", stories::CHECK_PAUSE)?,
        })
    }

    async fn from_key_vault(endpoint: &str) -> Result<Self, ConfigError> {
        let key_vault_error = |source| ConfigError::KeyVault {
            name: "AZURE_KEYVAULT_ENDPOINT",
            source,
        };
        let credential = WorkloadIdentityCredential::new(None).map_err(key_vault_error)?;
        let client =
            SecretClient::new(endpoint, credential.clone(), None).map_err(key_vault_error)?;
        Ok(Self {
            database_url: database_url(
                &secret(&client, "db-url").await?,
                &secret(&client, "db-username").await?,
                &secret(&client, "db-password").await?,
            )?,
            oidc_issuer: oidc_issuer(entra_issuer(&secret(&client, "tenant-id").await?))?,
            api_client_id: secret(&client, "api-client-id").await?,
            token_encryption_key: secret(&client, "token-encryption-key").await?,
            ai: Endpoints {
                openai: Endpoint {
                    base_url: "https://api.openai.com".to_owned(),
                    api_key: secret(&client, "openai-api-key").await?,
                },
                anthropic: Endpoint {
                    base_url: "https://api.anthropic.com".to_owned(),
                    api_key: secret(&client, "anthropic-api-key").await?,
                },
                xai: Endpoint {
                    base_url: "https://api.grok.com".to_owned(),
                    api_key: secret(&client, "xai-api-key").await?,
                },
                gemini: Endpoint {
                    base_url: "https://generativelanguage.googleapis.com".to_owned(),
                    api_key: secret(&client, "gemini-api-key").await?,
                },
                elevenlabs: Endpoint {
                    base_url: "https://api.elevenlabs.io".to_owned(),
                    api_key: secret(&client, "elevenlabs-api-key").await?,
                },
            },
            rate_limit_minute: MINUTE,
            story_storage: StorageSettings {
                container: story_storage_url(STORY_STORAGE_URL)?,
                credential: Some(credential),
                timeout: stories::TIMEOUT,
            },
            story_check_pause: stories::CHECK_PAUSE,
        })
    }
}

fn optional(name: &str) -> Option<String> {
    env::var(name).ok().filter(|value| !value.is_empty())
}

fn required(name: &'static str) -> Result<String, ConfigError> {
    optional(name).ok_or(ConfigError::Missing(name))
}

async fn secret(client: &SecretClient, name: &'static str) -> Result<String, ConfigError> {
    let error = |source| ConfigError::KeyVault { name, source };
    client
        .get_secret(name, None)
        .await
        .map_err(error)?
        .into_model()
        .map_err(error)?
        .value
        .filter(|value| !value.trim().is_empty())
        .ok_or(ConfigError::MissingSecret(name))
}

/// The issuer of the v2.0 access tokens Microsoft Entra ID issues for the tenant.
fn entra_issuer(tenant_id: &str) -> String {
    format!("https://login.microsoftonline.com/{tenant_id}/v2.0")
}

/// Adds the credentials to the URL and selects the app's schema, so that the
/// unqualified names in the migrations and Diesel's migration table land in it.
fn database_url(base: &str, username: &str, password: &str) -> Result<String, ConfigError> {
    let mut url = Url::parse(base).map_err(|_| ConfigError::InvalidDbUrl)?;
    url.set_username(username)
        .and_then(|()| url.set_password(Some(password)))
        .map_err(|()| ConfigError::InvalidDbUrl)?;
    url.query_pairs_mut()
        .append_pair("options", "-csearch_path=learn_language");
    Ok(url.into())
}

/// The duration in the variable `name`, or the `usual` one. The test pod shortens some, so
/// that its tests need not wait for the real ones.
fn duration(name: &'static str, usual: Duration) -> Result<Duration, ConfigError> {
    optional(name).map_or(Ok(usual), |milliseconds| {
        milliseconds
            .parse()
            .map(Duration::from_millis)
            .map_err(|_| ConfigError::InvalidDuration(name))
    })
}

fn story_storage_url(url: &str) -> Result<Url, ConfigError> {
    Url::parse(url).map_err(|_| ConfigError::InvalidStoryStorageUrl)
}

/// Tokens are only trusted from an issuer reached over TLS, except in the test pod.
fn oidc_issuer(issuer: String) -> Result<String, ConfigError> {
    let url = Url::parse(&issuer).map_err(|_| ConfigError::InvalidOidcIssuer)?;
    let local = matches!(url.host_str(), Some("localhost" | "127.0.0.1"));
    match url.scheme() {
        "https" => Ok(issuer),
        "http" if local => Ok(issuer),
        _ => Err(ConfigError::InvalidOidcIssuer),
    }
}
