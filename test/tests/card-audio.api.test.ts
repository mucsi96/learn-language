// The own checks of the routes that make and serve audio for cards: learners
// without the needed permission, and requests no page sends or only after a race.
import { expect, test } from "vitest";
import { aiRequests, answerSpeech } from "../ai.ts";
import { getAccessToken, getCreatorAccessToken, getReaderAccessToken } from "../auth.ts";
import { createVocabularyCard } from "../cards.ts";
import {
  cardAudio,
  createCardAudio,
  createSource,
  createStudySession,
  createVoices,
  getCard,
  rememberedCalls,
  todaySessionCards,
} from "../db.ts";
import { pod } from "../pod.ts";
import { multilingualVoice, testVoiceDe, testVoiceHu } from "../voices.ts";
import { wav } from "../wav.ts";

/** An audio as the app sends it: read by the learner's voice with the id `voiceId`, which is 1 for the first one added. */
type SentAudio = { voiceId: number; text: string; data: string };

/** Sends a request as the app does, from its own site, signed in with `token`: by default a POST when it has a `body`. */
function send(token: string, path: string, body?: object, method = body ? "POST" : "GET"): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: body && JSON.stringify(body),
  });
}

/** Asks for the cards that miss audio. */
const readCardsMissingAudio = (token: string) => send(token, "cards/missing-audio");

/** Has the first voice read "Haus". */
const readHaus = (token: string) => send(token, "voices/1/speech", { text: "Haus" });

/** Has `texts` of a card read. */
const readCardTexts = (token: string, texts: { voiceId: number; text: string }[]) =>
  send(token, "voices/readings", { texts });

/** What a stream of events tells, in its order. */
async function eventsOf(response: Response): Promise<Record<string, unknown>[]> {
  const lines = (await response.text()).split("\n");
  return lines.filter((line) => line.startsWith("data:")).map((line) => JSON.parse(line.slice("data:".length)));
}

/** Saves `audio` to the card `id` of Goethe A1. */
const saveAudio = (token: string, id: string, audio: SentAudio[]) =>
  send(token, `card/audio?${new URLSearchParams({ sourceId: "goethe-a1", id })}`, { audio });

/** The route of the voices that the card `id` of Goethe A1 can be read by. */
const cardVoices = (id: string) => `card/voices?${new URLSearchParams({ sourceId: "goethe-a1", id })}`;

/** Asks for the voices to choose from for the card `id` of Goethe A1. */
const readCardVoices = (token: string, id: string) => send(token, cardVoices(id));

/** Has the card `id` of Goethe A1 read by the learner's voices `voiceIds`, with the `audio` made by them. */
const chooseVoices = (token: string, id: string, voiceIds: number[], audio: SentAudio[] = []) =>
  send(token, cardVoices(id), { voiceIds, audio }, "PUT");

/** Asks for the sound of the audio `id`. */
const readAudio = (token: string, id: string) => send(token, `card-audio/${id}`);

/** Has the cards `cardIds` join the session of Goethe A1 on the day begun at `dayStart`. */
const joinTodaySession = (token: string, dayStart: Date, cardIds: string[]) =>
  send(token, "study/sessions/today/cards", { sourceId: "goethe-a1", dayStart, cardIds });

const createGoetheA1 = () =>
  createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });

const base64 = (sound: Buffer) => sound.toString("base64");

test("refuses to generate audio without permission to create decks", async () => {
  await answerSpeech();
  await createVoices([{ voiceId: testVoiceDe.id, language: "de", model: "eleven_v3", gender: "male" }]);
  await createGoetheA1();
  await createVocabularyCard({ id: "haus", readiness: "REVIEWED", word: "Haus" });
  const before = await getCard("haus");
  expect(before?.readiness).toBe("REVIEWED");

  const reader = await getReaderAccessToken();
  for (const refused of [
    await readCardsMissingAudio(reader),
    await readHaus(reader),
    await readCardTexts(reader, [{ voiceId: 1, text: "Haus" }]),
    await saveAudio(reader, "haus", [{ voiceId: 1, text: "Haus", data: base64(wav(0.2)) }]),
  ]) {
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ error: "Forbidden" });
  }
  expect(await getCard("haus")).toEqual(before);
  expect(await cardAudio("haus")).toEqual([]);
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);

  // With the permission, the same requests are answered.
  const token = await getAccessToken();
  const cards = await readCardsMissingAudio(token);
  expect(cards.status).toBe(200);
  expect(await cards.json()).toEqual({
    cards: [
      {
        id: "haus",
        sourceId: "goethe-a1",
        name: "Haus",
        languages: ["de"],
        missing: [{ text: "Haus", language: "de", context: null, speaker: null }],
      },
    ],
    today: { calls: 0, limit: 0 },
  });
  const speech = await readHaus(token);
  expect(speech.status).toBe(200);
  const sound = Buffer.from(await speech.arrayBuffer());
  const reading = await readCardTexts(token, [{ voiceId: 1, text: "Haus" }]);
  expect(reading.status).toBe(200);
  expect(await eventsOf(reading)).toEqual([
    { type: "progress", reading: 1, unstarted: 0 },
    { type: "read", index: 0, audio: base64(sound) },
    { type: "progress", reading: 0, unstarted: 0 },
    { type: "completed" },
  ]);
  const saved = await saveAudio(token, "haus", [{ voiceId: 1, text: "Haus", data: base64(sound) }]);
  expect(saved.status).toBe(204);
  expect(await getCard("haus")).toEqual({ ...before, readiness: "READY" });
  expect(await cardAudio("haus")).toEqual([
    { text: "Haus", language: "de", voiceId: testVoiceDe.id, model: "eleven_v3", isSelected: true, sound },
  ]);
});

test("reads nothing of a card whose texts cannot all be read", async () => {
  await answerSpeech();
  await createVoices([{ voiceId: testVoiceDe.id, language: "de" }]);
  const token = await getAccessToken();
  const haus = { voiceId: 1, text: "Haus" };

  for (const [texts, status, error] of [
    [[], 400, "Bad request"],
    [[haus, { voiceId: 1, text: " \n" }], 400, "Bad request"],
    [[haus, { voiceId: 2, text: "ház" }], 404, "Not found"],
  ] as const) {
    const refused = await readCardTexts(token, [...texts]);
    expect(refused.status).toBe(status);
    expect(await refused.json()).toEqual({ error });
  }
  expect(await aiRequests()).toEqual([]);
});

test("refuses to have cards join a session without permission to create decks", async () => {
  await createGoetheA1();
  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  for (const word of ["lesen", "verstehen"]) {
    await createVocabularyCard({ id: word, word, state: "NEW", due: yesterday });
    await createCardAudio({ cardId: word, text: word, language: "de" });
  }
  await createStudySession({ id: "today", sourceId: "goethe-a1", createdAt: now, cardIds: ["lesen"] });
  const dayStart = new Date(now);
  dayStart.setHours(0, 0, 0, 0);

  const refused = await joinTodaySession(await getReaderAccessToken(), dayStart, ["verstehen"]);
  expect(refused.status).toBe(403);
  expect(await refused.json()).toEqual({ error: "Forbidden" });
  expect(await todaySessionCards("goethe-a1")).toEqual(["lesen"]);

  // With the permission, the same request has the card join.
  const joined = await joinTodaySession(await getAccessToken(), dayStart, ["verstehen"]);
  expect(joined.status).toBe(204);
  expect(await todaySessionCards("goethe-a1")).toEqual(["lesen", "verstehen"]);
});

test("refuses a card's audio without permission to read decks", async () => {
  await createGoetheA1();
  await createVocabularyCard({ id: "haus-haz", readiness: "READY", word: "Haus", hungarian: "ház" });
  const sound = wav(0.3);
  const id = await createCardAudio({ cardId: "haus-haz", text: "Haus", language: "de", sound });

  const refused = await readAudio(await getCreatorAccessToken(), id);
  expect(refused.status).toBe(403);
  expect(await refused.json()).toEqual({ error: "Forbidden" });

  // With the permission to read decks alone, the same request gets the sound.
  const reader = await getReaderAccessToken();
  const answered = await readAudio(reader, id);
  expect(answered.status).toBe(200);
  expect(answered.headers.get("content-type")).toBe("audio/wav");
  expect(Buffer.from(await answered.arrayBuffer())).toEqual(sound);

  const unknown = await readAudio(reader, "8a9b0c1d-2e3f-4a5b-8c6d-7e8f9a0b1c2d");
  expect(unknown.status).toBe(404);
  expect(await unknown.json()).toEqual({ error: "Not found" });
});

test("refuses the front audio choice while studying without permission to read decks", async () => {
  const readChoice = (token: string) => send(token, "study/front-audio");

  const refused = await readChoice(await getCreatorAccessToken());

  expect(refused.status).toBe(403);
  expect(await refused.json()).toEqual({ error: "Forbidden" });

  // With the permission, the same request is answered.
  const answered = await readChoice(await getReaderAccessToken());
  expect(answered.status).toBe(200);
  expect(await answered.json()).toEqual({ isEnabled: true });
});

test("refuses audio that is no sound file", async () => {
  await createVoices([{ voiceId: testVoiceHu.id, language: "hu" }]);
  await createGoetheA1();
  await createVocabularyCard({ id: "haus-haz", readiness: "REVIEWED", word: "Haus", hungarian: "ház" });
  await createCardAudio({ cardId: "haus-haz", text: "Haus", language: "de" });
  const card = await getCard("haus-haz");
  const audio = await cardAudio("haus-haz");
  const token = await getAccessToken();

  for (const data of ["", "not Base64!", base64(Buffer.from("no sound")), base64(Buffer.from("RIFF1234AVI "))]) {
    const refused = await saveAudio(token, "haus-haz", [{ voiceId: 1, text: "ház", data }]);
    expect(refused.status).toBe(400);
    expect(await refused.json()).toEqual({ error: "Bad request" });
  }

  expect(await getCard("haus-haz")).toEqual(card);
  expect(await cardAudio("haus-haz")).toEqual(audio);
});

test("refuses audio for a card that was changed meanwhile", async () => {
  await createVoices([{ voiceId: testVoiceDe.id, language: "de" }]);
  await createGoetheA1();
  await createVocabularyCard({ id: "drafted", readiness: "DRAFT", word: "Haus" });
  await createVocabularyCard({ id: "reworded", readiness: "REVIEWED", word: "Hütte" });
  await createVocabularyCard({ id: "voiceless", readiness: "REVIEWED", word: "Haus" });
  const token = await getAccessToken();

  for (const [id, voiceId, error] of [
    ["drafted", 1, "The card is no longer reviewed or ready"],
    ["reworded", 1, "The card was changed meanwhile"],
    ["voiceless", 2, "The voice no longer exists"],
  ] as const) {
    const before = await getCard(id);
    const refused = await saveAudio(token, id, [{ voiceId, text: "Haus", data: base64(wav(0.2)) }]);
    expect(refused.status).toBe(409);
    expect(await refused.json()).toEqual({ error });
    expect(await getCard(id)).toEqual(before);
    expect(await cardAudio(id)).toEqual([]);
  }
});

test("saves two sentences of a minute each and keeps the audio the card has", async () => {
  await createVoices([
    { voiceId: testVoiceDe.id, language: "de" },
    { voiceId: testVoiceHu.id, language: "hu" },
  ]);
  await createGoetheA1();
  await createVocabularyCard({
    id: "haus",
    readiness: "REVIEWED",
    word: "Haus",
    examples: [{ german: "Das Haus ist groß.", hungarian: "A ház nagy.", chosen: true }],
  });
  await createCardAudio({ cardId: "haus", text: "Haus", language: "de" });
  const [existing] = await cardAudio("haus");
  const minute = wav(60);

  const saved = await saveAudio(await getAccessToken(), "haus", [
    { voiceId: 1, text: "Haus", data: base64(wav(0.5)) },
    { voiceId: 1, text: "Das Haus ist groß.", data: base64(minute) },
    { voiceId: 2, text: "A ház nagy.", data: base64(minute) },
  ]);

  expect(saved.status).toBe(204);
  const made = { model: "eleven_v3", isSelected: true, sound: minute };
  expect(await cardAudio("haus")).toEqual([
    { ...made, text: "A ház nagy.", language: "hu", voiceId: testVoiceHu.id },
    { ...made, text: "Das Haus ist groß.", language: "de", voiceId: testVoiceDe.id },
    existing,
  ]);
});

test("refuses to choose a card's voice without permission to create decks", async () => {
  await answerSpeech();
  await createVoices([
    { voiceId: testVoiceDe.id, displayName: "Voice A" },
    { voiceId: multilingualVoice.id, displayName: "Voice B" },
  ]);
  await createGoetheA1();
  await createVocabularyCard({ id: "haus", readiness: "READY", word: "Haus" });
  const audioId = await createCardAudio({ cardId: "haus", text: "Haus", language: "de" });
  const card = await getCard("haus");
  const audio = await cardAudio("haus");
  const readHausByVoiceB = (token: string) => send(token, "voices/2/speech", { text: "Haus" });

  const reader = await getReaderAccessToken();
  for (const refused of [
    await readCardVoices(reader, "haus"),
    await readHausByVoiceB(reader),
    await chooseVoices(reader, "haus", [2], [{ voiceId: 2, text: "Haus", data: base64(wav(0.4)) }]),
  ]) {
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ error: "Forbidden" });
  }
  expect(await getCard("haus")).toEqual(card);
  expect(await cardAudio("haus")).toEqual(audio);
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);

  // With the permission, the same requests are answered.
  const token = await getAccessToken();
  const voices = await readCardVoices(token, "haus");
  expect(voices.status).toBe(200);
  expect(await voices.json()).toMatchObject([
    {
      language: "de",
      texts: [{ text: "Haus", context: null }],
      voices: [
        { id: 1, name: "Voice A", model: "eleven_v3", audio: [{ id: audioId, text: "Haus" }] },
        { id: 2, name: "Voice B", model: "eleven_v3", audio: [] },
      ],
    },
  ]);
  const speech = await readHausByVoiceB(token);
  expect(speech.status).toBe(200);
  const sound = Buffer.from(await speech.arrayBuffer());
  const saved = await chooseVoices(token, "haus", [2], [{ voiceId: 2, text: "Haus", data: base64(sound) }]);
  expect(saved.status).toBe(204);
  expect(await getCard("haus")).toEqual(card);
  expect(await cardAudio("haus")).toEqual([
    { text: "Haus", language: "de", voiceId: multilingualVoice.id, model: "eleven_v3", isSelected: true, sound },
  ]);
});

test("keeps the audio a chosen voice has already made of the card", async () => {
  await createVoices([{ voiceId: testVoiceDe.id }, { voiceId: multilingualVoice.id }]);
  await createGoetheA1();
  await createVocabularyCard({
    id: "haus-haz",
    word: "Haus",
    hungarian: "ház",
    examples: [{ german: "Das Haus ist groß.", chosen: true }],
  });
  await createCardAudio({ cardId: "haus-haz", text: "Haus", language: "de" });
  await createCardAudio({ cardId: "haus-haz", text: "Das Haus ist groß.", language: "de" });
  await createCardAudio({ cardId: "haus-haz", text: "ház", language: "hu" });
  const own = { text: "Haus", language: "de", voiceId: multilingualVoice.id, model: "eleven_v3", sound: wav(0.3) };
  await createCardAudio({ cardId: "haus-haz", ...own, isSelected: false });
  const before = await cardAudio("haus-haz");
  const hungarian = before.filter(({ language }) => language === "hu");
  const token = await getAccessToken();

  const unchanged = await chooseVoices(token, "haus-haz", []);
  expect(unchanged.status).toBe(204);
  expect(await cardAudio("haus-haz")).toEqual(before);

  const sentence = wav(0.5);
  const saved = await chooseVoices(token, "haus-haz", [2], [
    { voiceId: 2, text: "Haus", data: base64(wav(0.4)) },
    { voiceId: 1, text: "Das Haus ist groß.", data: base64(wav(0.4)) },
    { voiceId: 2, text: "Das Haus ist groß.", data: base64(sentence) },
    { voiceId: 2, text: "Das Haus ist klein.", data: base64(wav(0.4)) },
  ]);

  expect(saved.status).toBe(204);
  expect(await cardAudio("haus-haz")).toEqual([
    { ...own, text: "Das Haus ist groß.", isSelected: true, sound: sentence },
    { ...own, isSelected: true },
    ...hungarian,
  ]);
});

test("refuses a voice that no longer fits the card", async () => {
  await createVoices([
    { voiceId: testVoiceDe.id },
    { voiceId: multilingualVoice.id },
    { voiceId: testVoiceHu.id, language: "hu" },
    { voiceId: testVoiceDe.id, model: "eleven_v4", isEnabled: false },
    { voiceId: multilingualVoice.id, model: "eleven_v4", gender: null },
  ]);
  await createGoetheA1();
  await createVocabularyCard({ id: "haus-haz", word: "Haus", hungarian: "ház" });
  await createVocabularyCard({ id: "haus", word: "Haus" });
  for (const cardId of ["haus-haz", "haus"]) await createCardAudio({ cardId, text: "Haus", language: "de" });
  const audio = [await cardAudio("haus-haz"), await cardAudio("haus")];
  const token = await getAccessToken();
  const read = (voiceId: number, text = "Haus", sound = wav(0.4)) => ({ voiceId, text, data: base64(sound) });
  const unusable = "The voice can no longer be used";
  const changed = "The card was changed meanwhile";

  for (const [id, voiceIds, recordings, status, error] of [
    ["deleted", [2], [read(2)], 409, "The card no longer exists"],
    ["haus", [6], [read(6)], 409, unusable],
    ["haus", [4], [read(4)], 409, unusable],
    ["haus", [5], [read(5)], 409, unusable],
    // It has no Hungarian text, or another German one than was read.
    ["haus", [3], [read(3, "ház")], 409, changed],
    ["haus", [2], [read(2, "Hütte")], 409, changed],
    // The German voice fits, but nothing is saved without the Hungarian one.
    ["haus-haz", [2, 3], [read(2)], 409, changed],
    ["haus", [1, 2], [read(2)], 400, "Bad request"],
    ["haus", [2], [read(2, "Haus", Buffer.from("no sound"))], 400, "Bad request"],
  ] as const) {
    const refused = await chooseVoices(token, id, [...voiceIds], [...recordings]);
    expect(refused.status).toBe(status);
    expect(await refused.json()).toEqual({ error });
    expect([await cardAudio("haus-haz"), await cardAudio("haus")]).toEqual(audio);
  }
});
