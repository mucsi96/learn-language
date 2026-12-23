// The study session API: the session of the day, its current card, the card
// JSON format and the caller's time zone. The study page shows only part of
// this, and legacy has no E2E test of its own for the API.
import { expect, test } from "vitest";
import { getAccessToken, withoutReadDecks } from "../auth.ts";
import {
  createCard,
  createDefaultSources,
  createSource,
  createStudySession,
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
  }: { method?: string; timezone?: string | null; token?: string | null } = {},
): Promise<Response> {
  const headers: Record<string, string> = {};
  const bearer = token === undefined ? await getAccessToken() : token;
  if (bearer !== null) headers.Authorization = `Bearer ${bearer}`;
  if (timezone !== null) headers["X-Timezone"] = timezone;
  return fetch(`${pod.baseUrl}/api${path}`, { method, headers });
}

const createSession = (sourceId: string, options?: Parameters<typeof callApi>[1]) =>
  callApi(`/source/${sourceId}/study-session`, { method: "POST", ...options });

const getCurrentCard = (sourceId: string, options?: Parameters<typeof callApi>[1]) =>
  callApi(`/source/${sourceId}/study-session/current-card`, options);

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
