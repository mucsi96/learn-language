//! The voices the learner chose to read cards aloud, and those of ElevenLabs
//! and Google to choose from.

use axum::extract::State;
use axum::http::StatusCode;
use axum::routing::{get, patch, post};
use axum::{Json, Router};
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::ai::{AccountVoice, AiClient, AiError};
use crate::auth::CreateDeck;
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::extract;

use gemini::GeminiVoice;
use models::{ChosenModel, MODELS};
pub use models::{VoiceModel, VoiceProvider};
pub use store::{StoredVoice, find, usable};

mod gemini;
mod models;
mod preview;
mod readings;
mod sound;
mod speech;
mod store;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/voices", get(list).post(add))
        .route("/voices/offered", get(offered))
        .route("/voices/preview-cards", get(preview::cards))
        .route("/voices/readings", post(readings::read))
        .route("/voices/{id}", patch(change).delete(remove))
        .route("/voices/{id}/speech", post(speech::speech))
}

/// A language voices can be chosen for.
#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
pub enum Language {
    #[serde(rename = "de")]
    German,
    #[serde(rename = "hu")]
    Hungarian,
}

impl Language {
    /// Every language, in the order the Voices page shows them.
    pub const ALL: [Self; 2] = [Self::German, Self::Hungarian];

    /// The code it is stored as, which is also ElevenLabs' code for it.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::German => "de",
            Self::Hungarian => "hu",
        }
    }

    /// Its English name, for a model that is told in words what to read.
    pub fn name(self) -> &'static str {
        match self {
            Self::German => "German",
            Self::Hungarian => "Hungarian",
        }
    }

    /// The language a code names, if voices can be chosen for it.
    fn parse(code: &str) -> Option<Self> {
        Self::ALL
            .into_iter()
            .find(|language| language.as_str() == code)
    }

    /// Those of the languages that `voice` speaks.
    fn spoken_by(voice: &AccountVoice) -> Vec<Self> {
        Self::ALL
            .into_iter()
            .filter(|language| voice.languages.iter().any(|code| code == language.as_str()))
            .collect()
    }
}

/// Whether a voice sounds male or female.
#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Gender {
    Male,
    Female,
}

impl Gender {
    /// The value it is stored as.
    fn as_str(self) -> &'static str {
        match self {
            Self::Male => "male",
            Self::Female => "female",
        }
    }

    /// The gender a stored value names. The database holds no other values.
    fn parse(stored: &str) -> Option<Self> {
        match stored {
            "male" => Some(Self::Male),
            "female" => Some(Self::Female),
            _ => None,
        }
    }
}

/// A voice as its provider knows it.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProviderVoice {
    /// Its identifier at the provider.
    voice_id: String,
    name: String,
    /// ElevenLabs' own word; a Gemini voice has none.
    category: Option<String>,
    /// Those it speaks of the languages voices can be chosen for.
    languages: Vec<Language>,
    provider: VoiceProvider,
}

impl From<AccountVoice> for ProviderVoice {
    fn from(voice: AccountVoice) -> Self {
        Self {
            languages: Language::spoken_by(&voice),
            name: voice.name.unwrap_or_else(|| voice.id.clone()),
            voice_id: voice.id,
            category: voice.category,
            provider: VoiceProvider::ElevenLabs,
        }
    }
}

impl From<&GeminiVoice> for ProviderVoice {
    fn from(voice: &GeminiVoice) -> Self {
        Self {
            voice_id: voice.name.to_owned(),
            name: format!("{} ({})", voice.name, voice.style),
            category: None,
            languages: Language::ALL.to_vec(),
            provider: VoiceProvider::Google,
        }
    }
}

/// Every voice of the ElevenLabs account, in ElevenLabs' order and whatever it
/// speaks, and then the Gemini voices.
pub async fn catalogue(ai: &AiClient) -> Result<Vec<ProviderVoice>, AiError> {
    let account = ai.voices().await?.into_iter().map(ProviderVoice::from);
    Ok(account
        .chain(gemini::VOICES.iter().map(ProviderVoice::from))
        .collect())
}

/// What `catalogue` tells about the `stored` voice, if it is still offered.
fn listed<'a>(stored: &StoredVoice, catalogue: &'a [ProviderVoice]) -> Option<&'a ProviderVoice> {
    catalogue
        .iter()
        .find(|voice| voice.voice_id == stored.voice_id)
}

/// What the learner knows the `stored` voice by: its display name, else its name
/// in the `catalogue`, else its identifier.
pub fn name(stored: &StoredVoice, catalogue: &[ProviderVoice]) -> String {
    stored
        .display_name
        .as_ref()
        .or_else(|| listed(stored, catalogue).map(|voice| &voice.name))
        .unwrap_or(&stored.voice_id)
        .clone()
}

/// One of the learner's voices as the Voices page shows it.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Voice {
    id: i32,
    language: Language,
    name: String,
    /// None for a voice without one or no longer offered.
    category: Option<String>,
    /// The model's label, or its stored name when it is not offered.
    model: String,
    /// None until the learner chooses one.
    gender: Option<Gender>,
    is_enabled: bool,
}

impl Voice {
    /// The `stored` voice, which is for `language`, with what the `catalogue`
    /// tells about it.
    fn new(stored: StoredVoice, language: Language, catalogue: &[ProviderVoice]) -> Self {
        let model = models::find(&stored.model);
        Self {
            id: stored.id,
            language,
            name: name(&stored, catalogue),
            category: listed(&stored, catalogue).and_then(|voice| voice.category.clone()),
            model: model.map_or(stored.model, |model| model.label.to_owned()),
            gender: stored.gender.as_deref().and_then(Gender::parse),
            is_enabled: stored.is_enabled,
        }
    }
}

/// The learner's voices, in the order they were added. One for a language the
/// page has no group for is left out.
async fn list(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    State(ai): State<AiClient>,
) -> Result<Json<Vec<Voice>>, AppError> {
    let stored = store::list(&mut conn).await?;
    // Returned to the pool: a connection is not kept while ElevenLabs answers.
    drop(conn);
    let catalogue = catalogue(&ai).await?;
    let voices = stored
        .into_iter()
        .filter_map(|voice| {
            let language = Language::parse(&voice.language)?;
            Some(Voice::new(voice, language, &catalogue))
        })
        .collect();
    Ok(Json(voices))
}

/// What the learner can choose from to add a voice.
#[derive(Serialize)]
struct Offer {
    voices: Vec<ProviderVoice>,
    models: &'static [VoiceModel],
}

/// The voices that speak at least one of the languages, and the voice models,
/// each in the order they are offered.
async fn offered(_: CreateDeck, State(ai): State<AiClient>) -> Result<Json<Offer>, AppError> {
    let catalogue = catalogue(&ai).await?;
    Ok(Json(Offer {
        voices: catalogue
            .into_iter()
            .filter(|voice| !voice.languages.is_empty())
            .collect(),
        models: &MODELS,
    }))
}

/// Longest display name, in characters, as the database stores it.
const MAX_DISPLAY_NAME_LEN: usize = 255;

/// What the learner calls a voice, without surrounding whitespace. None when
/// nothing is left: the voice then goes by its name at its provider.
#[derive(Deserialize)]
#[serde(try_from = "Option<String>")]
struct DisplayName(Option<String>);

impl TryFrom<Option<String>> for DisplayName {
    type Error = &'static str;

    fn try_from(name: Option<String>) -> Result<Self, Self::Error> {
        let name = name
            .map(|name| name.trim().to_owned())
            .filter(|name| !name.is_empty());
        if name
            .as_ref()
            .is_some_and(|name| name.chars().count() > MAX_DISPLAY_NAME_LEN)
        {
            return Err("a display name has at most 255 characters");
        }
        Ok(Self(name))
    }
}

/// What the Voices page sends to add a voice.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct NewVoice {
    voice_id: String,
    language: Language,
    model: ChosenModel,
    gender: Gender,
    display_name: DisplayName,
    is_enabled: bool,
}

/// Adds an offered voice, for a language it speaks and with a model of its
/// provider.
async fn add(
    _: CreateDeck,
    State(ai): State<AiClient>,
    State(pool): State<DbPool>,
    extract::Json(new): extract::Json<NewVoice>,
) -> Result<(StatusCode, Json<Voice>), AppError> {
    let catalogue = catalogue(&ai).await?;
    let ChosenModel(model) = new.model;
    let is_offered = catalogue.iter().any(|voice| {
        voice.voice_id == new.voice_id
            && voice.languages.contains(&new.language)
            && voice.provider == model.provider
    });
    if !is_offered {
        return Err(AppError::BadRequest);
    }
    // Only now, so not with `DbConn`: a connection is not kept while ElevenLabs
    // answers.
    let mut conn = pool.get().await?;
    let voice = store::NewVoice {
        voice_id: &new.voice_id,
        model: model.name,
        language: new.language.as_str(),
        display_name: new.display_name.0.as_deref(),
        is_enabled: new.is_enabled,
        gender: new.gender.as_str(),
    };
    let added = store::add(&mut conn, voice)
        .await?
        .ok_or(AppError::Conflict(
            "This voice has already been added for this language and model".into(),
        ))?;
    let added = Voice::new(added, new.language, &catalogue);
    Ok((StatusCode::CREATED, Json(added)))
}

/// What the Voices page sends to change a voice: exactly one of its two parts,
/// so an outdated page cannot overwrite the other.
#[derive(Deserialize)]
#[serde(untagged, rename_all_fields = "camelCase", deny_unknown_fields)]
enum Change {
    Gender { gender: Gender },
    Enabled { is_enabled: bool },
}

/// Changes a voice, also one that is no longer offered. One without a
/// gender cannot be enabled or disabled until it has one.
async fn change(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Path(id): extract::Path<i32>,
    extract::Json(change): extract::Json<Change>,
) -> Result<StatusCode, AppError> {
    let voice = store::find(&mut conn, id)
        .await?
        .ok_or(AppError::NotFound)?;
    match change {
        Change::Gender { gender } => store::set_gender(&mut conn, id, gender.as_str()).await?,
        Change::Enabled { .. } if voice.gender.is_none() => return Err(AppError::BadRequest),
        Change::Enabled { is_enabled } => store::set_enabled(&mut conn, id, is_enabled).await?,
    }
    Ok(StatusCode::NO_CONTENT)
}

/// Deletes a voice for good. One that is already gone is no error.
async fn remove(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Path(id): extract::Path<i32>,
) -> Result<StatusCode, AppError> {
    store::delete(&mut conn, id).await?;
    Ok(StatusCode::NO_CONTENT)
}
