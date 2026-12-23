// The due card count API behind the home page tiles: the legacy JSON format,
// the card limits, the study session rule, access and the caller's day.
// Legacy has no E2E test of its own for the endpoint; the home page tests
// cover what the tiles show.
import { expect, test } from "vitest";
import { getAccessToken, withoutReadDecks } from "../auth.ts";
import { createCard, createCardsWithStates, createDefaultSources, createStudySession, query } from "../db.ts";
import { pod } from "../pod.ts";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

async function getDueCounts({
  timezone = "UTC",
  token,
}: { timezone?: string | null; token?: string | null } = {}): Promise<Response> {
  const headers: Record<string, string> = {};
  const bearer = token === undefined ? await getAccessToken() : token;
  if (bearer !== null) headers.Authorization = `Bearer ${bearer}`;
  if (timezone !== null) headers["X-Timezone"] = timezone;
  return fetch(`${pod.baseUrl}/api/sources/due-cards-count`, { headers });
}

type DueCount = { sourceId: string; state: string; count: number };

async function entriesOf(sourceId: string, options?: Parameters<typeof getDueCounts>[0]): Promise<DueCount[]> {
  const response = await getDueCounts(options);
  expect(response.status).toBe(200);
  const counts = (await response.json()) as DueCount[];
  return counts.filter((entry) => entry.sourceId === sourceId);
}

/** Stores a due time as a UTC wall-clock value, as the application does. */
async function setDue(cardId: string, due: Date): Promise<void> {
  await query(`UPDATE learn_language.cards SET due = $2::timestamp WHERE id = $1`, [
    cardId,
    due.toISOString().replace("Z", ""),
  ]);
}

/** Stores a session's creation time as a UTC wall-clock value, as the application does. */
async function setCreatedAt(sessionId: string, createdAt: Date): Promise<void> {
  await query(`UPDATE learn_language.study_sessions SET created_at = $2::timestamp WHERE id = $1`, [
    sessionId,
    createdAt.toISOString().replace("Z", ""),
  ]);
}

const yesterday = () => new Date(Date.now() - DAY);

test("Entries in the legacy format", async () => {
  await createDefaultSources();
  await createCardsWithStates("goethe-a1", [
    { state: "NEW", count: 2, due_date: yesterday() },
    { state: "REVIEW", count: 1, due_date: yesterday() },
  ]);

  const response = await getDueCounts({ timezone: "Europe/Zurich" });

  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/json");
  expect(await response.text()).toBe(
    '[{"sourceId":"goethe-a1","state":"NEW","count":2},{"sourceId":"goethe-a1","state":"REVIEW","count":1}]',
  );
});

test("Nothing due", async () => {
  await createDefaultSources();

  const response = await getDueCounts();

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual([]);
});

test("New card limit", async () => {
  await createDefaultSources();
  await query(`UPDATE learn_language.sources SET new_card_limit = 2 WHERE id = 'goethe-a2'`);
  await createCardsWithStates("goethe-a2", [
    { state: "NEW", count: 5, due_date: yesterday() },
    { state: "REVIEW", count: 3, due_date: yesterday() },
  ]);

  expect(await entriesOf("goethe-a2")).toEqual([
    { sourceId: "goethe-a2", state: "NEW", count: 2 },
    { sourceId: "goethe-a2", state: "REVIEW", count: 3 },
  ]);
});

test("Only the session's due ready cards count", async () => {
  await createDefaultSources();
  await createCardsWithStates("goethe-a1", [{ state: "NEW", count: 4, due_date: yesterday() }]);
  await createStudySession({ sourceId: "goethe-a1", cardIds: ["goethe-a1_new_0", "goethe-a1_new_1"] });
  await query(`UPDATE learn_language.cards SET readiness = 'KNOWN' WHERE id = 'goethe-a1_new_1'`);

  expect(await entriesOf("goethe-a1")).toEqual([{ sourceId: "goethe-a1", state: "NEW", count: 1 }]);
});

test("A session of an earlier day is ignored", async () => {
  await createDefaultSources();
  await createCardsWithStates("goethe-a1", [{ state: "NEW", count: 3, due_date: yesterday() }]);
  const sessionId = await createStudySession({ sourceId: "goethe-a1", cardIds: ["goethe-a1_new_0"] });
  await query(`UPDATE learn_language.study_sessions SET created_at = created_at - INTERVAL '2 days' WHERE id = $1`, [
    sessionId,
  ]);

  expect(await entriesOf("goethe-a1")).toEqual([{ sourceId: "goethe-a1", state: "NEW", count: 3 }]);
});

test("Several sessions of one source today", async () => {
  await createDefaultSources();
  await createCardsWithStates("goethe-a1", [{ state: "NEW", count: 3, due_date: yesterday() }]);
  // The legacy unique index allows one session per source and UTC date, so two
  // sessions share a local day only when it spans a UTC midnight: in UTC+1 the
  // local day runs from 23:00 UTC to 23:00 UTC the next day.
  const utcPlusOne = HOUR;
  const localDayStart = new Date(Math.floor((Date.now() + utcPlusOne) / DAY) * DAY - utcPlusOne);
  // Both sessions are inserted at their final time: inserting at NOW() first
  // collides with the other session's UTC date between 23:00 and 24:00 UTC.
  await createStudySession({
    sourceId: "goethe-a1",
    cardIds: ["goethe-a1_new_0"],
    createdAt: new Date(localDayStart.getTime() + MINUTE),
  });
  await createStudySession({
    sourceId: "goethe-a1",
    cardIds: ["goethe-a1_new_1", "goethe-a1_new_2"],
    createdAt: new Date(localDayStart.getTime() + HOUR + MINUTE),
  });

  expect(await entriesOf("goethe-a1", { timezone: "Etc/GMT-1" })).toEqual([
    { sourceId: "goethe-a1", state: "NEW", count: 1 },
    { sourceId: "goethe-a1", state: "NEW", count: 2 },
  ]);
});

test("Unknown stored key in a session card", async () => {
  await createDefaultSources();
  await createCard({
    cardId: "unknown-key",
    sourceId: "goethe-a1",
    data: { word: "lernen", type: "VERB", translation: { hu: "tanulni" }, forms: [], examples: [], unknownKey: 1 },
  });
  await createStudySession({ sourceId: "goethe-a1", cardIds: ["unknown-key"] });

  const response = await getDueCounts();

  expect(response.status).toBe(500);
});

test("Due counts without a token", async () => {
  const response = await getDueCounts({ token: null });

  expect(response.status).toBe(401);
});

test("Due counts without the readDecks role", async () => {
  const response = await getDueCounts({ token: await getAccessToken(withoutReadDecks) });

  expect(response.status).toBe(403);
});

test("Due counts without a time zone", async () => {
  const response = await getDueCounts({ timezone: null });

  expect(response.status).toBe(400);
});

test("Due counts on the local day boundary", async () => {
  await createDefaultSources();
  // Asia/Tokyo is UTC+9 all year.
  const tokyoOffset = 9 * HOUR;
  const nextMidnight = new Date(Math.floor((Date.now() + tokyoOffset) / DAY) * DAY + DAY - tokyoOffset);
  const word = { word: "lernen", type: "VERB", translation: { hu: "tanulni" }, forms: [], examples: [] };
  await createCard({ cardId: "before-midnight", sourceId: "goethe-a2", data: word, state: "NEW" });
  await setDue("before-midnight", new Date(nextMidnight.getTime() - MINUTE));
  await createCard({ cardId: "after-midnight", sourceId: "goethe-a2", data: word, state: "REVIEW" });
  await setDue("after-midnight", new Date(nextMidnight.getTime() + MINUTE));

  expect(await entriesOf("goethe-a2", { timezone: "Asia/Tokyo" })).toEqual([
    { sourceId: "goethe-a2", state: "NEW", count: 1 },
  ]);
});
