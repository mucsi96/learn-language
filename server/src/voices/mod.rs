//! The voices the learner chose to read cards aloud, and those ElevenLabs
//! offers to choose from.

use axum::extract::State;
use axum::routing::get;
use axum::{Json, Router};
use serde::Serialize;

use crate::AppState;
use crate::ai::{AccountVoice, AiClient};
use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::error::AppError;

mod store;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/voices", get(list))
        .route("/voices/offered", get(offered))
}

/// A language voices can be chosen for.
#[derive(Clone, Copy, Serialize)]
enum Language {
    #[serde(rename = "de")]
    German,
    #[serde(rename = "hu")]
    Hungarian,
}

impl Language {
    /// Every language, in the order the Voices page shows them.
    const ALL: [Self; 2] = [Self::German, Self::Hungarian];

    /// The code it is stored as, which is also ElevenLabs' code for it.
    fn as_str(self) -> &'static str {
        match self {
            Self::German => "de",
            Self::Hungarian => "hu",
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
#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "lowercase")]
enum Gender {
    Male,
    Female,
}

impl Gender {
    /// The gender a stored value names. The database holds no other values.
    fn parse(stored: &str) -> Option<Self> {
        match stored {
            "male" => Some(Self::Male),
            "female" => Some(Self::Female),
            _ => None,
        }
    }
}

/// A voice model the product offers.
#[derive(Serialize)]
struct VoiceModel {
    /// ElevenLabs' name for it.
    name: &'static str,
    /// What the learner sees.
    label: &'static str,
}

/// Every offered voice model, in the order they are offered. The first is the
/// default.
static MODELS: [VoiceModel; 3] = [
    VoiceModel {
        name: "eleven_v4",
        label: "Eleven v4",
    },
    VoiceModel {
        name: "eleven_v3",
        label: "Eleven v3",
    },
    VoiceModel {
        name: "eleven_turbo_v2_5",
        label: "Eleven Turbo v2.5",
    },
];

/// One of the learner's voices as the Voices page shows it.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Voice {
    id: i32,
    language: Language,
    name: String,
    /// ElevenLabs' own word; none for a voice it no longer offers.
    category: Option<String>,
    /// The model's label, or its stored name when it is not offered.
    model: String,
    /// None until the learner chooses one.
    gender: Option<Gender>,
    is_enabled: bool,
}

impl Voice {
    /// The `stored` voice with what ElevenLabs tells about it. None for a
    /// language the page has no group for.
    fn new(stored: store::StoredVoice, account: &[AccountVoice]) -> Option<Self> {
        let language = Language::parse(&stored.language)?;
        let listed = account.iter().find(|voice| voice.id == stored.voice_id);
        let model = MODELS.iter().find(|model| model.name == stored.model);
        Some(Self {
            id: stored.id,
            language,
            name: stored
                .display_name
                .or_else(|| listed?.name.clone())
                .unwrap_or(stored.voice_id),
            category: listed.and_then(|voice| voice.category.clone()),
            model: model.map_or(stored.model, |model| model.label.to_owned()),
            gender: stored.gender.as_deref().and_then(Gender::parse),
            is_enabled: stored.is_enabled,
        })
    }
}

/// The learner's voices, in the order they were added.
async fn list(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    State(ai): State<AiClient>,
) -> Result<Json<Vec<Voice>>, AppError> {
    let stored = store::list(&mut conn).await?;
    // Returned to the pool: a connection is not kept while ElevenLabs answers.
    drop(conn);
    let account = ai.voices().await.map_err(AppError::unavailable)?;
    let voices = stored
        .into_iter()
        .filter_map(|voice| Voice::new(voice, &account))
        .collect();
    Ok(Json(voices))
}

/// What the learner can choose from to add a voice.
#[derive(Serialize)]
struct Offer {
    voices: Vec<OfferedVoice>,
    models: &'static [VoiceModel],
}

/// A voice of the ElevenLabs account that speaks at least one of the languages.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct OfferedVoice {
    voice_id: String,
    name: String,
    category: Option<String>,
    languages: Vec<Language>,
}

impl OfferedVoice {
    /// None when `voice` speaks none of the languages.
    fn new(voice: AccountVoice) -> Option<Self> {
        let languages = Language::spoken_by(&voice);
        (!languages.is_empty()).then(|| Self {
            name: voice.name.unwrap_or_else(|| voice.id.clone()),
            voice_id: voice.id,
            category: voice.category,
            languages,
        })
    }
}

/// The voices and voice models offered, in the order they are offered.
async fn offered(_: CreateDeck, State(ai): State<AiClient>) -> Result<Json<Offer>, AppError> {
    let account = ai.voices().await.map_err(AppError::unavailable)?;
    Ok(Json(Offer {
        voices: account.into_iter().filter_map(OfferedVoice::new).collect(),
        models: &MODELS,
    }))
}
