use std::path::PathBuf;
use std::sync::Arc;

use axum::Router;
use axum::extract::FromRef;
use tower_sec_fetch::SecFetchLayer;

use crate::auth::Auth;
use crate::db::DbPool;

pub mod auth;
mod cards;
pub mod config;
pub mod db;
mod environment;
pub mod error;
pub mod extract;
mod health;
mod images;
pub mod schema;
mod sources;
mod study;
pub mod timezone;

/// What handlers share. Each field is extracted on its own with `State<T>`.
#[derive(Clone, FromRef)]
pub struct AppState {
    pub pool: DbPool,
    pub auth: Auth,
    pub storage: StorageDirectory,
}

/// The directory the stored files live in (`STORAGE_DIRECTORY`).
#[derive(Clone)]
pub struct StorageDirectory(pub Arc<PathBuf>);

/// Every route. Used by `main` and shared with anything that builds the app.
pub fn app(state: AppState) -> Router {
    // Browsers send Fetch Metadata the page cannot forge, so requests another
    // site makes with the user's gateway session are rejected (CSRF). Feature
    // routes are merged into `api`; the layer sees paths without the `/api`
    // prefix.
    let api = Router::new()
        .merge(environment::routes())
        .merge(sources::routes())
        .merge(study::routes())
        .merge(cards::routes())
        .merge(images::routes())
        .layer(SecFetchLayer::default());
    Router::new()
        .merge(health::routes())
        .nest("/api", api)
        .with_state(state)
}
