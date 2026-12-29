// The voices the tests use: those of the learner's ElevenLabs account, for
// `offerVoices` in ai.ts, and Gemini voices, which are always offered.

/** A voice as ElevenLabs lists it. Languages are codes, such as `de`. */
export type AccountVoice = {
  id: string;
  name: string;
  /** ElevenLabs' own word, such as `premade`, `cloned` or `professional`. */
  category: string;
  /** The languages ElevenLabs has verified for it. */
  verifiedLanguages: string[];
  /** The language it is labelled with; none by default. */
  labelLanguage?: string;
};

export const testVoiceDe: AccountVoice = {
  id: "test-voice-de",
  name: "Test Voice DE",
  category: "premade",
  verifiedLanguages: ["de"],
};

export const testVoiceHu: AccountVoice = {
  id: "test-voice-hu",
  name: "Test Voice HU",
  category: "cloned",
  verifiedLanguages: ["hu"],
};

export const multilingualVoice: AccountVoice = {
  id: "multilingual-voice",
  name: "Multilingual Voice",
  category: "premade",
  verifiedLanguages: ["de", "hu"],
};

/** Speaks German by its label alone. */
export const labelVoice: AccountVoice = {
  id: "label-voice",
  name: "Label Voice",
  category: "professional",
  verifiedLanguages: [],
  labelLanguage: "de",
};

/** Speaks neither German nor Hungarian. */
export const englishVoice: AccountVoice = {
  id: "english-voice",
  name: "English Voice",
  category: "premade",
  verifiedLanguages: ["en"],
  labelLanguage: "en",
};

/** Every voice of the account, in the order ElevenLabs lists them. */
export const accountVoices = [testVoiceDe, testVoiceHu, multilingualVoice, labelVoice, englishVoice];

/** A Gemini voice: its name at Google, and with its style, as the app shows it. */
export type GeminiVoice = { id: string; name: string };

export const kore: GeminiVoice = { id: "Kore", name: "Kore (Firm)" };

export const puck: GeminiVoice = { id: "Puck", name: "Puck (Upbeat)" };

/** What the app calls the only model of the Gemini voices, and how it is stored. */
export const geminiModel = { name: "gemini-3.1-flash-tts-preview", label: "Gemini 3.1 Flash TTS" };
