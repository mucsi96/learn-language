//! Google's Gemini voices. They are listed here because Google has no request
//! that lists them.

/// A Gemini voice, which speaks every language voices can be chosen for.
pub struct GeminiVoice {
    /// Google's name for it, which also identifies it.
    pub name: &'static str,
    /// How Google describes its sound.
    pub style: &'static str,
}

/// Every Gemini voice, in the order they are offered.
pub static VOICES: [GeminiVoice; 30] = [
    voice("Zephyr", "Bright"),
    voice("Puck", "Upbeat"),
    voice("Charon", "Informative"),
    voice("Kore", "Firm"),
    voice("Fenrir", "Excitable"),
    voice("Leda", "Youthful"),
    voice("Orus", "Firm"),
    voice("Aoede", "Breezy"),
    voice("Callirrhoe", "Easy-going"),
    voice("Autonoe", "Bright"),
    voice("Enceladus", "Breathy"),
    voice("Iapetus", "Clear"),
    voice("Umbriel", "Easy-going"),
    voice("Algieba", "Smooth"),
    voice("Despina", "Smooth"),
    voice("Erinome", "Clear"),
    voice("Algenib", "Gravelly"),
    voice("Rasalgethi", "Informative"),
    voice("Laomedeia", "Upbeat"),
    voice("Achernar", "Soft"),
    voice("Alnilam", "Firm"),
    voice("Schedar", "Even"),
    voice("Gacrux", "Mature"),
    voice("Pulcherrima", "Forward"),
    voice("Achird", "Friendly"),
    voice("Zubenelgenubi", "Casual"),
    voice("Vindemiatrix", "Gentle"),
    voice("Sadachbia", "Lively"),
    voice("Sadaltager", "Knowledgeable"),
    voice("Sulafat", "Warm"),
];

const fn voice(name: &'static str, style: &'static str) -> GeminiVoice {
    GeminiVoice { name, style }
}
