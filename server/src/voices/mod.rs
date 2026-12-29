//! The voices the learner chose to read cards aloud, and those ElevenLabs
//! offers to choose from.

use axum::extract::State;
use axum::http::StatusCode;
use axum::routing::{get, patch};
use axum::{Json, Router};
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::ai::{AccountVoice, AiClient};
use crate::auth::CreateDeck;
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::extract;

mod store;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/voices", get(list).post(add))
        .route("/voices/offered", get(offered))
        .route("/voices/{id}", patch(change).delete(remove))
}

/// A language voices can be chosen for.
#[derive(Clone, Copy, PartialEq, Serialize, Deserialize)]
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
#[derive(Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
enum Gender {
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
    /// The `stored` voice, which is for `language`, with what ElevenLabs tells
    /// about it.
    fn new(stored: store::StoredVoice, language: Language, account: &[AccountVoice]) -> Self {
        let listed = account.iter().find(|voice| voice.id == stored.voice_id);
        let model = MODELS.iter().find(|model| model.name == stored.model);
        Self {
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
    let account = ai.voices().await.map_err(AppError::unavailable)?;
    let voices = stored
        .into_iter()
        .filter_map(|voice| {
            let language = Language::parse(&voice.language)?;
            Some(Voice::new(voice, language, &account))
        })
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

/// ElevenLabs' name of an offered voice model.
#[derive(Deserialize)]
#[serde(try_from = "String")]
struct ModelName(String);

impl TryFrom<String> for ModelName {
    type Error = &'static str;

    fn try_from(name: String) -> Result<Self, Self::Error> {
        if MODELS.iter().any(|model| model.name == name) {
            Ok(Self(name))
        } else {
            Err("not a voice model the product offers")
        }
    }
}

/// Longest display name, in characters, as the database stores it.
const MAX_DISPLAY_NAME_LEN: usize = 255;

/// What the learner calls a voice, without surrounding whitespace. None when
/// nothing is left: the voice then goes by its name at ElevenLabs.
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
    model: ModelName,
    gender: Gender,
    display_name: DisplayName,
    is_enabled: bool,
}

/// Adds a voice that ElevenLabs offers, for a language it speaks.
async fn add(
    _: CreateDeck,
    State(ai): State<AiClient>,
    State(pool): State<DbPool>,
    extract::Json(new): extract::Json<NewVoice>,
) -> Result<(StatusCode, Json<Voice>), AppError> {
    let account = ai.voices().await.map_err(AppError::unavailable)?;
    let is_offered = account.iter().any(|voice| {
        voice.id == new.voice_id && Language::spoken_by(voice).contains(&new.language)
    });
    if !is_offered {
        return Err(AppError::BadRequest);
    }
    // Only now, so not with `DbConn`: a connection is not kept while ElevenLabs
    // answers.
    let mut conn = pool.get().await?;
    let voice = store::NewVoice {
        voice_id: &new.voice_id,
        model: &new.model.0,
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
    let added = Voice::new(added, new.language, &account);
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

/// Changes a voice, also one that ElevenLabs no longer offers. One without a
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
