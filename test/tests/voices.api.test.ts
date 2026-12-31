// The own checks of the Voices page's routes: requests no page sends, and
// learners without the needed permission.
import { expect, test } from "vitest";
import { aiRequests, answerSpeech, offerVoices } from "../ai.ts";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import {
  createCard,
  createSource,
  createVoices,
  rememberedCalls,
  rememberedFrontAudio,
  rememberedVoices,
  setAudioLimits,
  setFrontAudio,
  storedLimits,
  type VoiceRow,
} from "../db.ts";
import { pod } from "../pod.ts";
import { accountVoices, geminiModel, kore, testVoiceDe, testVoiceHu } from "../voices.ts";

const voicesUrl = `${pod.baseUrl}/api/voices`;

const frontAudioUrl = `${pod.baseUrl}/api/front-audio`;

const audioLimitsUrl = `${pod.baseUrl}/api/audio-limits`;

/** The first voice added after the reset gets this id. */
const firstVoiceUrl = `${voicesUrl}/1`;

/** Test Voice DE as the learner has it before a request: a male German voice, enabled. */
const storedVoice: VoiceRow = {
  voiceId: testVoiceDe.id,
  language: "de",
  model: "eleven_v3",
  displayName: null,
  gender: "male",
  isEnabled: true,
};

/** The headers of a request the app sends from its own site, signed in with `token`. */
function fromApp(token: string): Record<string, string> {
  return {
    authorization: `Bearer ${token}`,
    "sec-fetch-site": "same-origin",
    "sec-fetch-mode": "cors",
    "sec-fetch-dest": "empty",
    origin: pod.baseUrl,
  };
}

/** Asks for the learner's voices and for those offered, signed in with `token`. */
function readVoices(token: string): Promise<Response[]> {
  return Promise.all([voicesUrl, `${voicesUrl}/offered`].map((url) => fetch(url, { headers: fromApp(token) })));
}

/** Asks for the cards of the preview, signed in with `token`. */
function readPreviewCards(token: string): Promise<Response> {
  return fetch(`${voicesUrl}/preview-cards`, { headers: fromApp(token) });
}

/** Asks the first voice to read `text`, signed in with `token`. */
function readText(token: string, text: string): Promise<Response> {
  return send("POST", `${firstVoiceUrl}/speech`, token, { text });
}

/** Asks whether front audio is on, signed in with `token`. */
function readFrontAudio(token: string): Promise<Response> {
  return fetch(frontAudioUrl, { headers: fromApp(token) });
}

/** Asks for the audio limits, signed in with `token`. */
function readAudioLimits(token: string): Promise<Response> {
  return fetch(audioLimitsUrl, { headers: fromApp(token) });
}

/** Asks to set one of the audio limits, signed in with `token`. */
function saveAudioLimit(token: string, change: { limit: string; value?: number }): Promise<Response> {
  return send("PUT", audioLimitsUrl, token, change);
}

/** Sends `body` to `url` as the app does, signed in with `token`. */
function send(method: "POST" | "PUT" | "PATCH" | "DELETE", url: string, token: string, body?: object): Promise<Response> {
  return fetch(url, {
    method,
    headers: { "content-type": "application/json", ...fromApp(token) },
    body: body && JSON.stringify(body),
  });
}

/** Test Voice HU as `changeVoices` adds it. */
const addedVoice: VoiceRow = {
  voiceId: testVoiceHu.id,
  language: "hu",
  model: "eleven_v4",
  displayName: null,
  gender: "female",
  isEnabled: true,
};

/** Asks to add a voice, and to disable, make female and delete the first one, signed in with `token`. */
async function changeVoices(token: string): Promise<Response[]> {
  return [
    await send("POST", voicesUrl, token, addedVoice),
    await send("PATCH", firstVoiceUrl, token, { isEnabled: false }),
    await send("PATCH", firstVoiceUrl, token, { gender: "female" }),
    await send("DELETE", firstVoiceUrl, token),
  ];
}

async function expectRefusedAsInvalid(response: Response): Promise<void> {
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: "Bad request" });
}

test("refuses missing and unsupported genders", async () => {
  await offerVoices(accountVoices);
  await createVoices([storedVoice]);
  const token = await getAccessToken();
  const { gender: _, ...withoutGender } = storedVoice;

  for (const gender of [{}, { gender: "" }, { gender: "other" }]) {
    await expectRefusedAsInvalid(await send("POST", voicesUrl, token, { ...withoutGender, ...gender }));
  }
  for (const gender of [{}, { gender: "" }, { gender: "other" }]) {
    await expectRefusedAsInvalid(await send("PATCH", firstVoiceUrl, token, gender));
  }

  expect(await rememberedVoices()).toEqual([storedVoice]);
});

test("refuses voices, languages and models that are not offered", async () => {
  await offerVoices(accountVoices);
  const token = await getAccessToken();
  const offered: VoiceRow = { ...storedVoice, model: "eleven_v4" };

  for (const change of [{ voiceId: "unknown-voice" }, { language: "hu" }, { model: "eleven_v1" }]) {
    await expectRefusedAsInvalid(await send("POST", voicesUrl, token, { ...offered, ...change }));
  }

  expect(await rememberedVoices()).toEqual([]);
});

test("refuses a model of another provider", async () => {
  await offerVoices(accountVoices);
  const token = await getAccessToken();
  const female: VoiceRow = { ...storedVoice, gender: "female" };

  for (const pair of [
    { voiceId: kore.id, model: "eleven_v4" },
    { voiceId: testVoiceDe.id, model: geminiModel.name },
  ]) {
    await expectRefusedAsInvalid(await send("POST", voicesUrl, token, { ...female, ...pair }));
  }

  expect(await rememberedVoices()).toEqual([]);
});

test("refuses to switch a voice without a gender, even together with choosing one", async () => {
  const withoutGender: VoiceRow = { ...storedVoice, gender: null };
  await createVoices([withoutGender]);
  const token = await getAccessToken();

  await expectRefusedAsInvalid(await send("PATCH", firstVoiceUrl, token, { isEnabled: false }));
  await expectRefusedAsInvalid(await send("PATCH", firstVoiceUrl, token, { gender: "female", isEnabled: false }));

  expect(await rememberedVoices()).toEqual([withoutGender]);
});

test("refuses learners without permission to create decks", async () => {
  await offerVoices(accountVoices);
  const stored: VoiceRow = { ...storedVoice, model: "eleven_v4" };
  await createVoices([stored]);

  const reader = await getReaderAccessToken();
  for (const response of [...(await readVoices(reader)), ...(await changeVoices(reader))]) {
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  }
  expect(await rememberedVoices()).toEqual([stored]);

  // With the permission, the same requests are answered.
  const token = await getAccessToken();
  const [voices, offered] = await readVoices(token);
  expect(voices.status).toBe(200);
  expect(await voices.json()).toEqual([
    {
      id: 1,
      language: "de",
      name: "Test Voice DE",
      category: "premade",
      model: "Eleven v4",
      gender: "male",
      isEnabled: true,
    },
  ]);
  expect(offered.status).toBe(200);
  const { voices: offeredVoices, models } = await offered.json();
  // The page's own tests show that all 30 Gemini voices follow.
  expect(offeredVoices.slice(0, 5)).toEqual([
    {
      voiceId: "test-voice-de",
      name: "Test Voice DE",
      category: "premade",
      languages: ["de"],
      provider: "elevenlabs",
    },
    {
      voiceId: "test-voice-hu",
      name: "Test Voice HU",
      category: "cloned",
      languages: ["hu"],
      provider: "elevenlabs",
    },
    {
      voiceId: "multilingual-voice",
      name: "Multilingual Voice",
      category: "premade",
      languages: ["de", "hu"],
      provider: "elevenlabs",
    },
    {
      voiceId: "label-voice",
      name: "Label Voice",
      category: "professional",
      languages: ["de"],
      provider: "elevenlabs",
    },
    {
      voiceId: "Zephyr",
      name: "Zephyr (Bright)",
      category: null,
      languages: ["de", "hu"],
      provider: "google",
    },
  ]);
  expect(models).toEqual([
    { name: "eleven_v4", label: "Eleven v4", provider: "elevenlabs" },
    { name: "eleven_v3", label: "Eleven v3", provider: "elevenlabs" },
    { name: "eleven_turbo_v2_5", label: "Eleven Turbo v2.5", provider: "elevenlabs" },
    { name: "gemini-3.1-flash-tts-preview", label: "Gemini 3.1 Flash TTS", provider: "google" },
  ]);
  const [added, ...changed] = await changeVoices(token);
  expect(added.status).toBe(201);
  expect(await added.json()).toEqual({
    id: 2,
    language: "hu",
    name: "Test Voice HU",
    category: "cloned",
    model: "Eleven v4",
    gender: "female",
    isEnabled: true,
  });
  expect(changed.map((response) => response.status)).toEqual([204, 204, 204]);
  expect(await rememberedVoices()).toEqual([addedVoice]);
});

test("refuses previews without permission to create decks", async () => {
  await createVoices([{ ...storedVoice, model: "eleven_v4" }]);
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createCard({
    id: "haus-haz",
    sourceId: "goethe-a1",
    readiness: "READY",
    type: "VOCABULARY",
    data: {
      word: "Haus",
      wordType: "NOUN",
      gender: "NEUTER",
      forms: ["die Häuser", "des Hauses"],
      translation: { hu: "ház", en: "house" },
      examples: [
        { de: "Wir kaufen ein Haus.", translation: { hu: "Házat veszünk." } },
        { de: "Das Haus ist groß.", translation: { hu: "A ház nagy." }, isSelected: true },
      ],
    },
  });

  await answerSpeech();

  const reader = await getReaderAccessToken();
  for (const refused of [await readPreviewCards(reader), await readText(reader, "Haus")]) {
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ error: "Forbidden" });
  }
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);

  // With the permission, the same requests are answered: the cards with only what the preview shows.
  const token = await getAccessToken();
  const cards = await readPreviewCards(token);
  expect(cards.status).toBe(200);
  expect(await cards.json()).toEqual([
    {
      id: "haus-haz",
      word: "Haus",
      gender: "NEUTER",
      forms: ["die Häuser", "des Hauses"],
      hungarian: "ház",
      germanSentence: "Das Haus ist groß.",
      hungarianSentence: "A ház nagy.",
    },
  ]);
  const speech = await readText(token, "Haus");
  expect(speech.status).toBe(200);
  expect(speech.headers.get("content-type")).toBe("audio/wav");
  expect(await rememberedCalls()).toEqual([{ model: "eleven_v4", type: "AUDIO", task: "AUDIO_GENERATION" }]);
});

test("refuses to read a blank text and with an unknown voice", async () => {
  await answerSpeech();
  const token = await getAccessToken();

  const unknownVoice = await readText(token, "Haus");
  expect(unknownVoice.status).toBe(404);
  expect(await unknownVoice.json()).toEqual({ error: "Not found" });

  await createVoices([storedVoice]);
  await expectRefusedAsInvalid(await readText(token, " \n"));

  expect(await aiRequests()).toEqual([]);
});

test("reads a text with a blank context as one without", async () => {
  await answerSpeech();
  await createVoices([{ ...storedVoice, model: "eleven_v4" }]);

  const speech = await send("POST", `${firstVoiceUrl}/speech`, await getAccessToken(), { text: "Haus", context: " \n" });

  expect(speech.status).toBe(200);
  expect((await aiRequests()).map(({ body }) => body)).toEqual([
    { text: "Haus", model_id: "eleven_v4", language_code: "de" },
  ]);
});

test("refuses front audio without permission to create decks", async () => {
  const turnOff = (token: string) => send("PUT", frontAudioUrl, token, { isEnabled: false });

  const reader = await getReaderAccessToken();
  for (const refused of [await readFrontAudio(reader), await turnOff(reader)]) {
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ error: "Forbidden" });
  }
  expect(await rememberedFrontAudio()).toBeUndefined();

  // With the permission, the same requests are answered: front audio is still on, and then off.
  const token = await getAccessToken();
  const before = await readFrontAudio(token);
  expect(before.status).toBe(200);
  expect(await before.json()).toEqual({ isEnabled: true });
  expect((await turnOff(token)).status).toBe(204);
  expect(await rememberedFrontAudio()).toBe(1);
  expect(await (await readFrontAudio(token)).json()).toEqual({ isEnabled: false });
});

test("refuses a change of front audio without a choice", async () => {
  await setFrontAudio(false);
  const token = await getAccessToken();

  for (const change of [{}, { isEnabled: null }, { isEnabled: "true" }, { isEnabled: true, voice: 1 }]) {
    await expectRefusedAsInvalid(await send("PUT", frontAudioUrl, token, change));
  }

  expect(await rememberedFrontAudio()).toBe(1);
  expect(await (await readFrontAudio(token)).json()).toEqual({ isEnabled: false });
});

test("refuses invalid audio limits", async () => {
  await setAudioLimits({ perMinute: 12, maxConcurrent: 3, daily: 40 });
  const remembered = await storedLimits();
  const token = await getAccessToken();

  for (const change of [
    { limit: "DAILY", value: -1 },
    { limit: "DAILY" },
    { limit: "PER_WEEK", value: 5 },
    { limit: "DAILY", value: 1.5 },
  ]) {
    await expectRefusedAsInvalid(await saveAudioLimit(token, change));
  }

  expect(await (await readAudioLimits(token)).json()).toEqual({ perMinute: 12, maxConcurrent: 3, daily: 40 });
  expect(remembered).toMatchObject({ "audio-per-minute": 12, "audio-max-concurrent": 3, "audio-daily-limit": 40 });
  expect(await storedLimits()).toEqual(remembered);
});

test("refuses the audio limits to learners without permission to create decks", async () => {
  await setAudioLimits({ daily: 40 });
  const remembered = await storedLimits();

  const reader = await getReaderAccessToken();
  for (const refused of [await readAudioLimits(reader), await saveAudioLimit(reader, { limit: "DAILY", value: 75 })]) {
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ error: "Forbidden" });
  }
  expect(await storedLimits()).toEqual(remembered);

  // With the permission, the same requests are answered: first with what limits never set are, then with the new one.
  const token = await getAccessToken();
  const before = await readAudioLimits(token);
  expect(before.status).toBe(200);
  expect(await before.json()).toEqual({ perMinute: 0, maxConcurrent: 3, daily: 40 });
  expect((await saveAudioLimit(token, { limit: "DAILY", value: 75 })).status).toBe(204);
  expect(await storedLimits()).toEqual({ ...remembered, "audio-daily-limit": 75 });
});
