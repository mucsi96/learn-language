//! The voice models the product offers.

use serde::{Deserialize, Serialize};

/// The company whose voices a model reads with.
#[derive(Clone, Copy, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum VoiceProvider {
    ElevenLabs,
    Google,
}

/// A voice model the product offers.
#[derive(Serialize)]
pub struct VoiceModel {
    /// Its provider's name for it.
    pub name: &'static str,
    /// What the learner sees.
    pub label: &'static str,
    /// Only this provider's voices can be read by it.
    pub provider: VoiceProvider,
    /// Whether it can be told what is said before a text, to pronounce it as
    /// it is there.
    #[serde(skip)]
    pub takes_context: bool,
    /// In US dollars per million characters.
    #[serde(skip)]
    pub price: u64,
}

/// Every offered voice model, in the order they are offered. The first of a
/// provider is the default for its voices.
pub static MODELS: [VoiceModel; 4] = [
    VoiceModel {
        name: "eleven_v4",
        label: "Eleven v4",
        provider: VoiceProvider::ElevenLabs,
        takes_context: true,
        price: 80,
    },
    VoiceModel {
        name: "eleven_v3",
        label: "Eleven v3",
        provider: VoiceProvider::ElevenLabs,
        takes_context: false,
        price: 200,
    },
    VoiceModel {
        name: "eleven_turbo_v2_5",
        label: "Eleven Turbo v2.5",
        provider: VoiceProvider::ElevenLabs,
        takes_context: true,
        price: 200,
    },
    VoiceModel {
        name: "gemini-3.1-flash-tts-preview",
        label: "Gemini 3.1 Flash TTS",
        provider: VoiceProvider::Google,
        takes_context: false,
        price: 20,
    },
];

/// The offered model its provider calls `name`, if there is one.
pub fn find(name: &str) -> Option<&'static VoiceModel> {
    MODELS.iter().find(|model| model.name == name)
}

/// An offered model, which a request gives by its provider's name for it.
#[derive(Deserialize)]
#[serde(try_from = "String")]
pub struct ChosenModel(pub &'static VoiceModel);

impl TryFrom<String> for ChosenModel {
    type Error = &'static str;

    fn try_from(name: String) -> Result<Self, Self::Error> {
        find(&name)
            .map(Self)
            .ok_or("not a voice model the product offers")
    }
}
