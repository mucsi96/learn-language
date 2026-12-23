// The study session API: the session of the day, its current card, the card
// JSON format, grading through the card update, the session statistics, the
// card ids, marking cards as known and the caller's time zone. The study page shows only part of
// this, and legacy has no E2E test of its own for the API.
import { expect, test } from "vitest";
import { getAccessToken, withoutCreateDeck, withoutReadDecks } from "../auth.ts";
import {
  createCard,
  createDefaultSources,
  createReviewLog,
  createSource,
  createStudySession,
  getCardFromDb,
  getCardSchedulingFromDb,
  getReviewLogsByCardId,
  getStudySessionCardsBySource,
  query,
} from "../db.ts";
import { pod } from "../pod.ts";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

async function callApi(
  path: string,
  {
    method = "GET",
    timezone = "UTC",
    token,
    body,
  }: { method?: string; timezone?: string | null; token?: string | null; body?: unknown } = {},
): Promise<Response> {
  const headers: Record<string, string> = {};
  const bearer = token === undefined ? await getAccessToken() : token;
  if (bearer !== null) headers.Authorization = `Bearer ${bearer}`;
  if (timezone !== null) headers["X-Timezone"] = timezone;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  return fetch(`${pod.baseUrl}/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const createSession = (sourceId: string, options?: Parameters<typeof callApi>[1]) =>
  callApi(`/source/${sourceId}/study-session`, { method: "POST", ...options });

const getExistingSession = (sourceId: string, options?: Parameters<typeof callApi>[1]) =>
  callApi(`/source/${sourceId}/study-session`, options);

const getCurrentCard = (sourceId: string, options?: Parameters<typeof callApi>[1]) =>
  callApi(`/source/${sourceId}/study-session/current-card`, options);

const skipCard = (sourceId: string, cardId: string, options?: Parameters<typeof callApi>[1]) =>
  callApi(`/source/${sourceId}/study-session/skip-card/${cardId}`, { method: "POST", ...options });

const updateCard = (cardId: string, body: unknown, options?: Parameters<typeof callApi>[1]) =>
  callApi(`/card/${cardId}`, { method: "PUT", body, ...options });

/** The grading request the study page sends for a NEW card graded Good. */
const gradingBody = {
  due: "2026-12-23T12:10:00.000Z",
  stability: 2.3065,
  difficulty: 2.11810397,
  elapsedDays: 0,
  scheduledDays: 0,
  learningSteps: 1,
  reps: 1,
  lapses: 0,
  state: "LEARNING",
  lastReview: "2026-12-23T12:00:00.000Z",
  learningPartnerId: null,
  rating: 3,
  reviewDuration: 1234,
};

async function createProbeCard(): Promise<void> {
  await createSource({
    id: "probe-src",
    name: "Probe",
    startPage: 1,
    languageLevel: null,
    cardTypes: ["VOCABULARY"],
    sourceType: "PDF",
  });
  await createCard({
    cardId: "probe-f04",
    sourceId: "probe-src",
    data: {
      word: "lernen",
      type: "VERB",
      translation: { hu: "tanulni" },
      examples: [{ de: "x", isSelected: false, images: [{ id: "a", isFavorite: false }] }],
    },
  });
  await setDue("probe-f04", "2026-12-22 14:07:31.216789");
}

const sessionCards = (sessionId: string) =>
  query(
    `SELECT card_id, position, version FROM learn_language.study_session_cards
     WHERE session_id = $1 ORDER BY card_id`,
    [sessionId],
  );

/**
 * Stores a due time as a UTC wall-clock value. `createCard` stores its `due`
 * in the test machine's local time, as the legacy helper does.
 */
async function setDue(cardId: string, due: Date | string): Promise<void> {
  const value = due instanceof Date ? due.toISOString().replace("Z", "") : due;
  await query(`UPDATE learn_language.cards SET due = $2::timestamp WHERE id = $1`, [cardId, value]);
}

async function setReadiness(cardId: string, readiness: string): Promise<void> {
  await query(`UPDATE learn_language.cards SET readiness = $2 WHERE id = $1`, [cardId, readiness]);
}

const word = (word: string, hu: string) => ({
  word,
  type: "VERB",
  translation: { hu },
  forms: [],
  examples: [],
});

test("Due today and ready only", async () => {
  await createDefaultSources();
  const now = Date.now();
  await createCard({ cardId: "yesterday", sourceId: "goethe-a1", data: word("gestern", "tegnap") });
  await setDue("yesterday", new Date(now - DAY));
  await createCard({ cardId: "later-today", sourceId: "goethe-a1", data: word("später", "később") });
  await setDue("later-today", new Date(now + MINUTE));
  await createCard({ cardId: "tomorrow", sourceId: "goethe-a1", data: word("morgen", "holnap") });
  await setDue("tomorrow", new Date(now + 2 * DAY));
  await createCard({
    cardId: "in-review",
    sourceId: "goethe-a1",
    data: word("prüfen", "ellenőrizni"),
    readiness: "IN_REVIEW",
  });
  await setDue("in-review", new Date(now - DAY));
  await createCard({ cardId: "draft", sourceId: "goethe-a1", data: word("Entwurf", "vázlat"), readiness: "DRAFT" });
  await setDue("draft", new Date(now - DAY));

  const response = await createSession("goethe-a1", { timezone: "Europe/Zurich" });

  expect(response.status).toBe(200);
  expect(await getStudySessionCardsBySource("goethe-a1")).toEqual([
    { cardId: "yesterday", position: 0, learningPartnerId: null },
    { cardId: "later-today", position: 1, learningPartnerId: null },
  ]);
});

test("Same day reuses the session", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });
  await createCard({ cardId: "dritte-harmadik", sourceId: "goethe-a1", data: word("dritte", "harmadik") });
  const sessionId = await createStudySession({ sourceId: "goethe-a1", cardIds: ["dritte-harmadik", "gut-jo"] });
  await createCard({ cardId: "neu-uj", sourceId: "goethe-a1", data: word("neu", "új") });

  const response = await createSession("goethe-a1");

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ sessionId });
  expect(await getStudySessionCardsBySource("goethe-a1")).toEqual([
    { cardId: "dritte-harmadik", position: 0, learningPartnerId: null },
    { cardId: "gut-jo", position: 1, learningPartnerId: null },
  ]);
  const sessions = await query(`SELECT id FROM learn_language.study_sessions`);
  expect(sessions).toEqual([{ id: sessionId }]);
});

test("Older sessions are removed", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a2", data: word("gut", "jó") });
  const oldSessionId = await createStudySession({ sourceId: "goethe-a2", cardIds: ["gut-jo"] });
  await query(
    `UPDATE learn_language.study_sessions SET created_at = created_at - interval '1 day' WHERE id = $1`,
    [oldSessionId],
  );

  const response = await createSession("goethe-a1");

  expect(response.status).toBe(200);
  expect(await query(`SELECT id FROM learn_language.study_sessions WHERE id = $1`, [oldSessionId])).toEqual([]);
  expect(
    await query(`SELECT id FROM learn_language.study_session_cards WHERE session_id = $1`, [oldSessionId]),
  ).toEqual([]);
});

test("Session created", async () => {
  await createDefaultSources();
  await createCard({ cardId: "bleiben-maradni", sourceId: "goethe-a1", data: word("bleiben", "maradni") });

  const response = await createSession("goethe-a1", { timezone: "UTC" });

  expect(response.status).toBe(200);
  const body = (await response.json()) as { sessionId: string };
  expect(Object.keys(body)).toEqual(["sessionId"]);
  expect(body.sessionId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  expect(
    await query(
      `SELECT source_id, study_mode,
              abs(extract(epoch FROM created_at - (now() AT TIME ZONE 'UTC'))) < 60 AS created_now
       FROM learn_language.study_sessions WHERE id = $1`,
      [body.sessionId],
    ),
  ).toEqual([{ source_id: "goethe-a1", study_mode: "SOLO", created_now: true }]);
  expect(
    await query(
      `SELECT card_id, position, version, swap_applies, learning_partner_id
       FROM learn_language.study_session_cards WHERE session_id = $1`,
      [body.sessionId],
    ),
  ).toEqual([
    { card_id: "bleiben-maradni", position: 0, version: 0, swap_applies: false, learning_partner_id: null },
  ]);
});

test("Unknown source", async () => {
  await createDefaultSources();

  const response = await createSession("nope", { timezone: "UTC" });

  expect(response.status).toBe(404);
});

test("Session holds at most the card limit", async () => {
  await createDefaultSources();
  await query(`UPDATE learn_language.sources SET card_limit = 2 WHERE id = 'goethe-a1'`);
  const now = Date.now();
  await createCard({ cardId: "erste", sourceId: "goethe-a1", data: word("erste", "első") });
  await setDue("erste", new Date(now - 3 * DAY));
  await createCard({ cardId: "zweite", sourceId: "goethe-a1", data: word("zweite", "második") });
  await setDue("zweite", new Date(now - 2 * DAY));
  await createCard({ cardId: "dritte", sourceId: "goethe-a1", data: word("dritte", "harmadik") });
  await setDue("dritte", new Date(now - DAY));

  const response = await createSession("goethe-a1", { timezone: "UTC" });

  expect(response.status).toBe(200);
  expect(await getStudySessionCardsBySource("goethe-a1")).toEqual([
    { cardId: "erste", position: 0, learningPartnerId: null },
    { cardId: "zweite", position: 1, learningPartnerId: null },
  ]);
});

test("Card limit below one", async () => {
  await createDefaultSources();
  await query(`UPDATE learn_language.sources SET card_limit = 0 WHERE id = 'goethe-a1'`);
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });
  await setDue("gut-jo", new Date(Date.now() - DAY));

  const response = await createSession("goethe-a1", { timezone: "UTC" });

  expect(response.status).toBe(500);
  expect(await query(`SELECT id FROM learn_language.study_sessions WHERE source_id = 'goethe-a1'`)).toEqual([]);
});

test("Current card and queue", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });
  await createCard({ cardId: "dritte-harmadik", sourceId: "goethe-a1", data: word("dritte", "harmadik") });
  await createStudySession({ sourceId: "goethe-a1", cardIds: ["gut-jo", "dritte-harmadik"] });

  const response = await getCurrentCard("goethe-a1", { timezone: "UTC" });

  expect(response.status).toBe(200);
  const body = (await response.json()) as Record<string, unknown> & { card: { id: string } };
  expect(body.card.id).toBe("gut-jo");
  expect(body.learningPartnerId).toBeNull();
  expect(body.studyMode).toBe("SOLO");
  expect(body.queue).toEqual([
    { id: "gut-jo", state: "NEW" },
    { id: "dritte-harmadik", state: "NEW" },
  ]);
});

test("No session today", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });
  const oldSessionId = await createStudySession({ sourceId: "goethe-a1", cardIds: ["gut-jo"] });
  await query(
    `UPDATE learn_language.study_sessions SET created_at = created_at - interval '1 day' WHERE id = $1`,
    [oldSessionId],
  );

  const response = await getCurrentCard("goethe-a1", { timezone: "UTC" });

  expect(response.status).toBe(204);
  expect(await response.text()).toBe("");
});

test("Card no longer due or ready", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });
  await createStudySession({ sourceId: "goethe-a1", cardIds: ["gut-jo"] });
  await setDue("gut-jo", new Date(Date.now() + 2 * DAY));

  const notDue = await getCurrentCard("goethe-a1", { timezone: "UTC" });

  expect(notDue.status).toBe(204);

  await setDue("gut-jo", new Date(Date.now() - DAY));
  await setReadiness("gut-jo", "IN_REVIEW");

  const notReady = await getCurrentCard("goethe-a1", { timezone: "UTC" });

  expect(notReady.status).toBe(204);
});

test("Card of a new session", async () => {
  await createProbeCard();
  await createStudySession({ sourceId: "probe-src", cardIds: ["probe-f04"] });

  const response = await getCurrentCard("probe-src", { timezone: "UTC" });

  expect(response.status).toBe(200);
  const body = (await response.json()) as { card: unknown };
  expect(body.card).toEqual({
    id: "probe-f04",
    source: {
      id: "probe-src",
      name: "Probe",
      sourceType: "pdf",
      startPage: 1,
      bookmarkedPage: null,
      languageLevel: null,
      cardTypes: ["vocabulary"],
      formatType: null,
      typingPractice: false,
      aiLanguage: "hungarian",
    },
    sourcePageNumber: 1,
    type: "vocabulary",
    data: {
      word: "lernen",
      type: "VERB",
      translation: { hu: "tanulni" },
      forms: null,
      examples: [{ de: "x", en: null, hu: null, ch: null, images: [{ id: "a" }] }],
    },
    readiness: "READY",
    due: "2026-12-22T14:07:31.216789",
    stability: 0.0,
    difficulty: 0.0,
    elapsedDays: 0.0,
    scheduledDays: 0.0,
    learningSteps: 0,
    reps: 0,
    lapses: 0,
    state: "NEW",
    lastReview: null,
    flagged: false,
  });
});

test("Optional fields", async () => {
  await createDefaultSources();
  await createCard({
    cardId: "datenbank-adatbazis",
    sourceId: "goethe-a1",
    data: {
      word: "Datenbank",
      type: "NOUN",
      gender: "FEMININE",
      translation: { hu: "adatbázis" },
      forms: [],
      examples: [
        { de: "a", hu: "b", isSelected: true, images: [{ id: "i1", isFavorite: true, model: "gpt-image-1" }] },
      ],
      hint: null,
    },
  });
  await createStudySession({ sourceId: "goethe-a1", cardIds: ["datenbank-adatbazis"] });

  const response = await getCurrentCard("goethe-a1", { timezone: "UTC" });

  expect(response.status).toBe(200);
  const body = (await response.json()) as { card: { data: unknown } };
  expect(body.card.data).toEqual({
    word: "Datenbank",
    type: "NOUN",
    gender: "FEMININE",
    translation: { hu: "adatbázis" },
    forms: [],
    examples: [
      {
        de: "a",
        en: null,
        hu: "b",
        ch: null,
        isSelected: true,
        images: [{ id: "i1", isFavorite: true, model: "gpt-image-1" }],
      },
    ],
  });
});

test("Unknown stored key", async () => {
  await createDefaultSources();
  await createCard({
    cardId: "gut-jo",
    sourceId: "goethe-a1",
    data: { ...word("gut", "jó"), unknownKey: 1 },
  });
  await createStudySession({ sourceId: "goethe-a1", cardIds: ["gut-jo"] });

  const response = await getCurrentCard("goethe-a1", { timezone: "UTC" });

  expect(response.status).toBe(500);
});

test("Unknown stored key on session creation", async () => {
  await createDefaultSources();
  await createCard({
    cardId: "gut-jo",
    sourceId: "goethe-a1",
    data: { ...word("gut", "jó"), unknownKey: 1 },
  });

  const response = await createSession("goethe-a1", { timezone: "UTC" });

  expect(response.status).toBe(500);
  expect(await query(`SELECT id FROM learn_language.study_sessions WHERE source_id = 'goethe-a1'`)).toEqual([]);
});

test("Without a token", async () => {
  await createDefaultSources();

  const response = await createSession("goethe-a1", { timezone: "UTC", token: null });

  expect(response.status).toBe(401);
});

test("Missing role", async () => {
  await createDefaultSources();
  const token = await getAccessToken(withoutReadDecks);

  const response = await getCurrentCard("goethe-a1", { timezone: "UTC", token });

  expect(response.status).toBe(403);
});

test("Missing header", async () => {
  await createDefaultSources();

  const response = await createSession("goethe-a1", { timezone: null });

  expect(response.status).toBe(400);
});

test("Unknown zone", async () => {
  await createDefaultSources();

  const response = await createSession("goethe-a1", { timezone: "Mars/Base" });

  expect(response.status).toBe(400);
});

test("Local day boundary", async () => {
  await createDefaultSources();
  // Tokyo is UTC+9 all year: its next midnight, as a UTC instant.
  const tokyoOffset = 9 * 60 * MINUTE;
  const tokyoNow = new Date(Date.now() + tokyoOffset);
  const nextTokyoMidnight =
    Date.UTC(tokyoNow.getUTCFullYear(), tokyoNow.getUTCMonth(), tokyoNow.getUTCDate() + 1) - tokyoOffset;
  await createCard({ cardId: "before-midnight", sourceId: "goethe-a1", data: word("vorher", "előtte") });
  await setDue("before-midnight", new Date(nextTokyoMidnight - MINUTE));
  await createCard({ cardId: "after-midnight", sourceId: "goethe-a1", data: word("nachher", "utána") });
  await setDue("after-midnight", new Date(nextTokyoMidnight + MINUTE));

  const response = await createSession("goethe-a1", { timezone: "Asia/Tokyo" });

  expect(response.status).toBe(200);
  expect(await getStudySessionCardsBySource("goethe-a1")).toEqual([
    { cardId: "before-midnight", position: 0, learningPartnerId: null },
  ]);
});

/** Moves a session's creation time to a UTC instant (stored as UTC wall clock). */
async function setCreatedAt(sessionId: string, createdAt: Date): Promise<void> {
  await query(`UPDATE learn_language.study_sessions SET created_at = $2::timestamp WHERE id = $1`, [
    sessionId,
    createdAt.toISOString().replace("Z", ""),
  ]);
}

/** The start of today in Tokyo (UTC+9 all year), as a UTC instant. */
function tokyoStartOfDay(): number {
  const tokyoOffset = 9 * 60 * MINUTE;
  const tokyoNow = new Date(Date.now() + tokyoOffset);
  return Date.UTC(tokyoNow.getUTCFullYear(), tokyoNow.getUTCMonth(), tokyoNow.getUTCDate()) - tokyoOffset;
}

test("Session of today", async () => {
  await createDefaultSources();
  const sessionId = await createStudySession({ sourceId: "goethe-a1", cardIds: [] });

  const response = await getExistingSession("goethe-a1", { timezone: "UTC" });

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ sessionId });
});

test("No session of today", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });
  const oldSessionId = await createStudySession({ sourceId: "goethe-a1", cardIds: ["gut-jo"] });
  await query(
    `UPDATE learn_language.study_sessions SET created_at = created_at - interval '1 day' WHERE id = $1`,
    [oldSessionId],
  );

  const response = await getExistingSession("goethe-a1", { timezone: "UTC" });

  expect(response.status).toBe(204);
  expect(await response.text()).toBe("");
  expect(await query(`SELECT id FROM learn_language.study_sessions`)).toEqual([{ id: oldSessionId }]);
  expect(await sessionCards(oldSessionId)).toEqual([{ card_id: "gut-jo", position: 0, version: 0 }]);
});

test("Check of an unknown source", async () => {
  await createDefaultSources();

  const response = await getExistingSession("nope", { timezone: "UTC" });

  expect(response.status).toBe(204);
  expect(await response.text()).toBe("");
});

test("Session check on the local day boundary", async () => {
  await createDefaultSources();
  const sessionId = await createStudySession({ sourceId: "goethe-a1", cardIds: [] });
  await setCreatedAt(sessionId, new Date(tokyoStartOfDay() + MINUTE));

  const response = await getExistingSession("goethe-a1", { timezone: "Asia/Tokyo" });

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ sessionId });
});

test("Session check before the local day", async () => {
  await createDefaultSources();
  const sessionId = await createStudySession({ sourceId: "goethe-a1", cardIds: [] });
  await setCreatedAt(sessionId, new Date(tokyoStartOfDay() - MINUTE));

  const response = await getExistingSession("goethe-a1", { timezone: "Asia/Tokyo" });

  expect(response.status).toBe(204);
  expect(await query(`SELECT id FROM learn_language.study_sessions`)).toEqual([{ id: sessionId }]);
});

test("Skip moves the entry to the back", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });
  await createCard({ cardId: "dritte-harmadik", sourceId: "goethe-a1", data: word("dritte", "harmadik") });
  const sessionId = await createStudySession({ sourceId: "goethe-a1", cardIds: ["gut-jo", "dritte-harmadik"] });
  const before = await getCardSchedulingFromDb("gut-jo");

  const response = await skipCard("goethe-a1", "gut-jo", { timezone: "UTC" });

  expect(response.status).toBe(204);
  expect(await response.text()).toBe("");
  expect(await sessionCards(sessionId)).toEqual([
    { card_id: "dritte-harmadik", position: 1, version: 0 },
    { card_id: "gut-jo", position: 2, version: 1 },
  ]);
  expect(await getReviewLogsByCardId("gut-jo")).toEqual([]);
  expect(await getCardSchedulingFromDb("gut-jo")).toEqual(before);
});

test("Skip without a session", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });

  const response = await skipCard("goethe-a1", "gut-jo", { timezone: "UTC" });

  expect(response.status).toBe(204);
  expect(await response.text()).toBe("");
  expect(await query(`SELECT id FROM learn_language.study_sessions`)).toEqual([]);
});

test("Skip of a card outside the session", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });
  const sessionId = await createStudySession({ sourceId: "goethe-a1", cardIds: ["gut-jo"] });

  const response = await skipCard("goethe-a1", "nope", { timezone: "UTC" });

  expect(response.status).toBe(204);
  expect(await response.text()).toBe("");
  expect(await sessionCards(sessionId)).toEqual([{ card_id: "gut-jo", position: 0, version: 0 }]);
});

test("Session check and skip without a token", async () => {
  await createDefaultSources();

  const check = await getExistingSession("goethe-a1", { timezone: "UTC", token: null });
  const skip = await skipCard("goethe-a1", "gut-jo", { timezone: "UTC", token: null });

  expect(check.status).toBe(401);
  expect(skip.status).toBe(401);
});

test("Session check and skip without the readDecks role", async () => {
  await createDefaultSources();
  const token = await getAccessToken(withoutReadDecks);

  const check = await getExistingSession("goethe-a1", { timezone: "UTC", token });
  const skip = await skipCard("goethe-a1", "gut-jo", { timezone: "UTC", token });

  expect(check.status).toBe(403);
  expect(skip.status).toBe(403);
});

test("Session check and skip without a time zone", async () => {
  await createDefaultSources();

  const check = await getExistingSession("goethe-a1", { timezone: null });
  const skip = await skipCard("goethe-a1", "gut-jo", { timezone: null });

  expect(check.status).toBe(400);
  expect(skip.status).toBe(400);
});

test("Stored values in the legacy precision", async () => {
  await createProbeCard();
  const sessionId = await createStudySession({ sourceId: "probe-src", cardIds: ["probe-f04"] });

  const response = await updateCard("probe-f04", gradingBody, { timezone: "Europe/Zurich" });

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ detail: "Card updated successfully" });
  expect(
    await query(
      `SELECT due::text, last_review::text, stability::text, difficulty::text, state, reps, learning_steps
       FROM learn_language.cards WHERE id = 'probe-f04'`,
    ),
  ).toEqual([
    {
      due: "2026-12-23 12:10:00",
      last_review: "2026-12-23 12:00:00",
      stability: "2.3065",
      difficulty: "2.118104",
      state: "LEARNING",
      reps: 1,
      learning_steps: 1,
    },
  ]);
  const [{ data }] = await query<{ data: unknown }>(`SELECT data FROM learn_language.cards WHERE id = 'probe-f04'`);
  expect(data).toStrictEqual({
    word: "lernen",
    type: "VERB",
    translation: { hu: "tanulni" },
    forms: null,
    examples: [{ de: "x", en: null, hu: null, ch: null, images: [{ id: "a" }] }],
  });
  expect(
    await query(
      `SELECT rating, review_duration::int AS review_duration, state, due::text, stability::text,
              difficulty::text, elapsed_days, scheduled_days, learning_steps, last_elapsed_days,
              learning_partner_id,
              abs(extract(epoch FROM review - (now() AT TIME ZONE 'UTC'))) < 60 AS reviewed_now
       FROM learn_language.review_logs WHERE card_id = 'probe-f04'`,
    ),
  ).toEqual([
    {
      rating: 3,
      review_duration: 1234,
      state: "LEARNING",
      due: "2026-12-23 12:10:00",
      stability: "2.30649995803833",
      difficulty: "2.1181039810180664",
      elapsed_days: 0,
      scheduled_days: 0,
      learning_steps: 1,
      last_elapsed_days: null,
      learning_partner_id: null,
      reviewed_now: true,
    },
  ]);
  expect(await sessionCards(sessionId)).toEqual([{ card_id: "probe-f04", position: 1, version: 1 }]);
});

test("Unknown card", async () => {
  await createDefaultSources();

  const response = await updateCard("nope", { rating: 3 }, { timezone: "UTC" });

  expect(response.status).toBe(404);
});

test("Invalid grading", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });
  const sessionId = await createStudySession({ sourceId: "goethe-a1", cardIds: ["gut-jo"] });
  const storedCard = () => query(`SELECT * FROM learn_language.cards WHERE id = 'gut-jo'`);
  const before = await storedCard();
  const { stability: _, ...withoutStability } = gradingBody;

  const invalidRating = await updateCard("gut-jo", { ...gradingBody, rating: 5 });
  const missingStability = await updateCard("gut-jo", withoutStability);

  expect(invalidRating.status).toBe(500);
  expect(missingStability.status).toBe(500);
  expect(await storedCard()).toEqual(before);
  expect(await getCardFromDb("gut-jo")).toEqual({
    state: "NEW",
    reps: 0,
    stability: 0,
    difficulty: 0,
    readiness: "READY",
    flagged: false,
  });
  expect(await getReviewLogsByCardId("gut-jo")).toEqual([]);
  expect(await sessionCards(sessionId)).toEqual([{ card_id: "gut-jo", position: 0, version: 0 }]);
});

test("Position and version", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });
  await createCard({ cardId: "dritte-harmadik", sourceId: "goethe-a1", data: word("dritte", "harmadik") });
  const sessionId = await createStudySession({ sourceId: "goethe-a1", cardIds: ["gut-jo", "dritte-harmadik"] });

  const response = await updateCard("gut-jo", gradingBody);

  expect(response.status).toBe(200);
  expect(await sessionCards(sessionId)).toEqual([
    { card_id: "dritte-harmadik", position: 1, version: 0 },
    { card_id: "gut-jo", position: 2, version: 1 },
  ]);
  expect(await getReviewLogsByCardId("gut-jo")).toEqual([
    {
      cardId: "gut-jo",
      rating: 3,
      state: "LEARNING",
      stability: 2.30649995803833,
      difficulty: 2.1181039810180664,
      learningPartnerId: null,
    },
  ]);
});

test("Grading needs the createDeck role", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });
  const token = await getAccessToken(withoutCreateDeck);

  const response = await updateCard("gut-jo", gradingBody, { token });

  expect(response.status).toBe(403);
  expect(await getReviewLogsByCardId("gut-jo")).toEqual([]);
});

const getStats = (sourceId: string, options?: Parameters<typeof callApi>[1]) =>
  callApi(`/source/${sourceId}/study-session/stats`, options);

/**
 * A review log of the card (legacy `createReviewLog`), then its review time
 * as a UTC wall-clock value and its duration, which the legacy helper does
 * not set.
 */
async function createLog(
  cardId: string,
  rating: number,
  { review = new Date(), duration = null }: { review?: Date; duration?: number | null } = {},
): Promise<void> {
  const id = await createReviewLog({ cardId, rating });
  await query(
    `UPDATE learn_language.review_logs SET review = $2::timestamp, review_duration = $3 WHERE id = $1`,
    [id, review.toISOString().replace("Z", ""), duration],
  );
}

test("Stats of today's session", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });
  await createCard({ cardId: "dritte-harmadik", sourceId: "goethe-a1", data: word("dritte", "harmadik") });
  await createStudySession({ sourceId: "goethe-a1", cardIds: ["gut-jo", "dritte-harmadik"] });
  await createLog("gut-jo", 3, { duration: 4000 });
  await createLog("dritte-harmadik", 1, { duration: 3000 });
  await createLog("dritte-harmadik", 3, { duration: 2000 });

  const response = await getStats("goethe-a1", { timezone: "UTC" });

  expect(response.status).toBe(200);
  expect(await response.text()).toBe(
    '{"totalDurationMs":7000,"averageDurationMs":3500,"goodCount":1,"badCount":1,"studyMode":"SOLO","personStats":[]}',
  );
});

test("Logs of earlier days and other cards are left out", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });
  await createCard({ cardId: "dritte-harmadik", sourceId: "goethe-a1", data: word("dritte", "harmadik") });
  await createStudySession({ sourceId: "goethe-a1", cardIds: ["gut-jo"] });
  await createLog("gut-jo", 1, { review: new Date(Date.now() - DAY), duration: 5000 });
  await createLog("gut-jo", 3);
  await createLog("dritte-harmadik", 1, { duration: 6000 });

  const response = await getStats("goethe-a1", { timezone: "UTC" });

  expect(response.status).toBe(200);
  expect(await response.text()).toBe(
    '{"totalDurationMs":0,"averageDurationMs":0,"goodCount":1,"badCount":0,"studyMode":"SOLO","personStats":[]}',
  );
});

test("Session without reviews", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });
  await createStudySession({ sourceId: "goethe-a1", cardIds: ["gut-jo"] });

  const response = await getStats("goethe-a1", { timezone: "UTC" });

  expect(response.status).toBe(200);
  expect(await response.text()).toBe(
    '{"totalDurationMs":0,"averageDurationMs":0,"goodCount":0,"badCount":0,"studyMode":"SOLO","personStats":[]}',
  );
});

test("Average rounds down", async () => {
  await createDefaultSources();
  await createCard({ cardId: "eins", sourceId: "goethe-a1", data: word("eins", "egy") });
  await createCard({ cardId: "zwei", sourceId: "goethe-a1", data: word("zwei", "kettő") });
  await createCard({ cardId: "drei", sourceId: "goethe-a1", data: word("drei", "három") });
  await createStudySession({ sourceId: "goethe-a1", cardIds: ["eins", "zwei", "drei"] });
  await createLog("eins", 3, { duration: 1000 });
  await createLog("zwei", 3, { duration: 1000 });
  await createLog("drei", 3, { duration: 1001 });

  const response = await getStats("goethe-a1", { timezone: "UTC" });

  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body.totalDurationMs).toBe(3001);
  expect(body.averageDurationMs).toBe(1000);
});

test("Stats without a session of today", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });
  const oldSessionId = await createStudySession({ sourceId: "goethe-a1", cardIds: ["gut-jo"] });
  await setCreatedAt(oldSessionId, new Date(Date.now() - DAY));
  await createLog("gut-jo", 3, { duration: 1000 });

  const response = await getStats("goethe-a1", { timezone: "UTC" });

  expect(response.status).toBe(204);
  expect(await response.text()).toBe("");
  expect(await query(`SELECT id FROM learn_language.study_sessions`)).toEqual([{ id: oldSessionId }]);
  expect(await sessionCards(oldSessionId)).toEqual([{ card_id: "gut-jo", position: 0, version: 0 }]);
});

test("Stats on the local day boundary", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });
  const sessionId = await createStudySession({ sourceId: "goethe-a1", cardIds: ["gut-jo"] });
  const startOfDay = tokyoStartOfDay();
  await setCreatedAt(sessionId, new Date(startOfDay + MINUTE));
  await createLog("gut-jo", 1, { review: new Date(startOfDay - MINUTE) });
  await createLog("gut-jo", 3, { review: new Date(startOfDay + 2 * MINUTE) });

  const response = await getStats("goethe-a1", { timezone: "Asia/Tokyo" });

  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body.goodCount).toBe(1);
  expect(body.badCount).toBe(0);
});

const getCardIds = (sourceId: string, search = "", options?: Parameters<typeof callApi>[1]) =>
  callApi(`/source/${sourceId}/card-ids${search}`, options);

const markKnown = (body: unknown, options?: Parameters<typeof callApi>[1]) =>
  callApi("/cards/mark-known", { method: "PUT", timezone: null, body, ...options });

async function sortedIds(response: Response): Promise<string[]> {
  expect(response.status).toBe(200);
  return ((await response.json()) as string[]).sort();
}

/** A card in the review state with the given readiness and scheduling. */
async function createReviewCard(
  cardId: string,
  sourceId: string,
  { readiness = "READY", state = "REVIEW", stability, reps, lapses = 0 }: {
    readiness?: string;
    state?: string;
    stability: number;
    reps: number;
    lapses?: number;
  },
): Promise<void> {
  await createCard({
    cardId,
    sourceId,
    data: word(cardId, cardId),
    readiness,
    state,
    stability,
    reps,
    lapses,
  });
}

async function createSuggestedKnownCandidates(): Promise<void> {
  await createDefaultSources();
  await createReviewCard("a", "goethe-a1", { stability: 30, reps: 5, lapses: 1 });
  await createReviewCard("b", "goethe-a1", { stability: 29.9, reps: 8 });
  await createReviewCard("c", "goethe-a1", { stability: 50, reps: 4 });
  await createReviewCard("d", "goethe-a1", { stability: 50, reps: 8, lapses: 2 });
  await createReviewCard("e", "goethe-a1", { state: "LEARNING", stability: 50, reps: 8 });
  await createReviewCard("f", "goethe-a1", { readiness: "IN_REVIEW", stability: 50, reps: 8 });
  await createReviewCard("g", "goethe-a2", { stability: 50, reps: 8 });
}

test("Suggested known ids", async () => {
  await createSuggestedKnownCandidates();

  const response = await getCardIds("goethe-a1", "?suggestedKnown=true", { timezone: "UTC" });

  expect(await sortedIds(response)).toEqual(["a"]);
});

test("Without the filter", async () => {
  await createSuggestedKnownCandidates();

  const response = await getCardIds("goethe-a1", "", { timezone: "UTC" });
  const withFalse = await getCardIds("goethe-a1", "?suggestedKnown=false", { timezone: "UTC" });

  expect(await sortedIds(response)).toEqual(["a", "b", "c", "d", "e", "f"]);
  expect(await sortedIds(withFalse)).toEqual(["a", "b", "c", "d", "e", "f"]);
});

test("Card ids of an unknown source", async () => {
  await createSuggestedKnownCandidates();

  const response = await getCardIds("nope", "", { timezone: "UTC" });

  expect(response.status).toBe(200);
  expect(await response.text()).toBe("[]");
});

test("Freshly written cards are seen", async () => {
  await createDefaultSources();
  await createReviewCard("a", "goethe-a1", { stability: 50, reps: 8 });
  const before = await getCardIds("goethe-a1", "?suggestedKnown=true", { timezone: "UTC" });
  expect(await before.json()).toEqual(["a"]);

  await query(`UPDATE learn_language.cards SET stability = 10 WHERE id = 'a'`);
  const response = await getCardIds("goethe-a1", "?suggestedKnown=true", { timezone: "UTC" });

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual([]);
});

test("Cards marked as known", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });
  await createCard({ cardId: "dritte-harmadik", sourceId: "goethe-a1", data: word("dritte", "harmadik") });
  const scheduling = await getCardSchedulingFromDb("gut-jo");

  const response = await markKnown(["gut-jo", "nope"]);

  expect(response.status).toBe(200);
  expect(await response.text()).toBe('{"detail":"2 card(s) marked as known"}');
  expect((await getCardFromDb("gut-jo")).readiness).toBe("KNOWN");
  expect(await getCardSchedulingFromDb("gut-jo")).toEqual(scheduling);
  expect((await getCardFromDb("dritte-harmadik")).readiness).toBe("READY");
});

test("Not an array", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });

  const response = await markKnown({ ids: ["gut-jo"] });

  expect(response.status).toBe(400);
  expect((await getCardFromDb("gut-jo")).readiness).toBe("READY");
});

test("Stats, card ids and mark known without a token", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });

  const stats = await getStats("goethe-a1", { timezone: "UTC", token: null });
  const cardIds = await getCardIds("goethe-a1", "?suggestedKnown=true", { timezone: "UTC", token: null });
  const marked = await markKnown(["gut-jo"], { token: null });

  expect(stats.status).toBe(401);
  expect(cardIds.status).toBe(401);
  expect(marked.status).toBe(401);
  expect((await getCardFromDb("gut-jo")).readiness).toBe("READY");
});

test("Stats and card ids without the readDecks role", async () => {
  await createDefaultSources();
  const token = await getAccessToken(withoutReadDecks);

  const stats = await getStats("goethe-a1", { timezone: "UTC", token });
  const cardIds = await getCardIds("goethe-a1", "", { timezone: "UTC", token });

  expect(stats.status).toBe(403);
  expect(cardIds.status).toBe(403);
});

test("Mark known without the createDeck role", async () => {
  await createDefaultSources();
  await createCard({ cardId: "gut-jo", sourceId: "goethe-a1", data: word("gut", "jó") });
  const token = await getAccessToken(withoutCreateDeck);

  const response = await markKnown(["gut-jo"], { token });

  expect(response.status).toBe(403);
  expect((await getCardFromDb("gut-jo")).readiness).toBe("READY");
});

test("Stats and card ids without a time zone", async () => {
  await createDefaultSources();

  const stats = await getStats("goethe-a1", { timezone: null });
  const cardIds = await getCardIds("goethe-a1", "", { timezone: null });

  expect(stats.status).toBe(400);
  expect(cardIds.status).toBe(400);
});
