use axum::Router;
use axum::extract::FromRef;
use tower_sec_fetch::SecFetchLayer;

use crate::ai::AiClient;
use crate::api_tokens::TokenCipher;
use crate::auth::Auth;
use crate::db::DbPool;
use crate::health::VoiceChecks;
use crate::images::RunningJobs;
use crate::stories::StoryStorage;
use crate::usage_limits::Turns;

pub mod ai;
pub mod api_tokens;
pub mod auth;
mod card_tutor;
mod cards;
mod chat_answers;
mod chat_model_settings;
pub mod config;
pub mod db;
mod documents;
mod ebook_dictionary;
pub mod error;
pub mod extract;
mod front_audio;
mod grammar_topics;
pub mod health;
mod identifier;
mod image_model_settings;
mod images;
mod known_cards_export;
mod known_lemmas;
mod known_words;
mod learning_partners;
mod model_usage;
mod photo_grammar;
mod picture_file;
mod pomodoro;
mod provider_billing;
mod schema;
mod source_groups;
mod source_pages;
mod sources;
pub mod stories;
mod study;
mod telemetry;
mod typing_practice;
pub mod usage_limits;
mod voices;
mod word_triage;

pub use cards::remove_unused_pictures;
pub use documents::remove_unused_documents;
pub use photo_grammar::delete_expired_photos;
pub use word_triage::delete_expired_words;

/// What handlers share. Each field is extracted on its own with `State<T>`.
#[derive(Clone, FromRef)]
pub struct AppState {
    pub pool: DbPool,
    pub auth: Auth,
    pub token_cipher: TokenCipher,
    pub ai: AiClient,
    pub voice_checks: VoiceChecks,
    pub turns: Turns,
    pub running_jobs: RunningJobs,
    pub story_storage: StoryStorage,
}

/// Every route. Used by `main` and shared with anything that builds the app.
pub fn app(state: AppState) -> Router {
    // Browsers send Fetch Metadata the page cannot forge, so requests another
    // site makes with the user's gateway session are rejected (CSRF). Requests
    // without it are rejected too: a browser that omits it can't be told apart
    // from a sibling-origin form post. The e-book dictionary and the known cards
    // export are exempt: e-readers and tools send no Fetch Metadata, and their
    // API tokens are sent explicitly, never by a browser on its own, so there is
    // no request to forge. Feature routers are merged here, inside the layer.
    let api = Router::new()
        .merge(api_tokens::routes())
        .merge(card_tutor::routes())
        .merge(cards::routes())
        .merge(chat_model_settings::routes())
        .merge(documents::routes())
        .merge(ebook_dictionary::routes())
        .merge(front_audio::routes())
        .merge(grammar_topics::routes())
        .merge(image_model_settings::routes())
        .merge(images::routes())
        .merge(known_cards_export::routes())
        .merge(known_words::routes())
        .merge(learning_partners::routes())
        .merge(model_usage::routes())
        .merge(photo_grammar::routes())
        .merge(pomodoro::routes())
        .merge(provider_billing::routes())
        .merge(source_groups::routes())
        .merge(source_pages::routes())
        .merge(sources::routes())
        .merge(stories::routes())
        .merge(study::routes())
        .merge(telemetry::routes())
        .merge(typing_practice::routes())
        .merge(usage_limits::routes())
        .merge(voices::routes())
        .merge(word_triage::routes())
        .layer(
            SecFetchLayer::new(|policy| {
                policy.reject_missing_metadata();
            })
            .allowing([ebook_dictionary::PATH, known_cards_export::PATH]),
        );
    Router::new()
        .merge(health::routes())
        .merge(known_lemmas::routes())
        .nest("/api", api)
        .with_state(state)
}
