// The remembered Pomodoro's own checks: requests no page sends, other
// learners' Pomodoros, and learners without the needed permission.
import { describe, expect, test } from "vitest";
import { anna, ben, getAccessToken, getAccessTokenOf, getAccessTokenWithoutRoles } from "../auth.ts";
import { createPomodoro, getPomodoro } from "../db.ts";
import { pod } from "../pod.ts";

const pomodoroUrl = `${pod.baseUrl}/api/pomodoro`;
const minute = 60 * 1000;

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

/** Sends `pomodoro` to be remembered. */
function save(pomodoro: unknown, headers: Record<string, string>, url = pomodoroUrl): Promise<Response> {
  return fetch(url, {
    method: "PUT",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(pomodoro),
  });
}

describe("saving a Pomodoro", () => {
  test.each([
    { case: "with neither an end nor a time left", pomodoro: () => ({ basedOn: null }) },
    { case: "ending at the start of 1970", pomodoro: () => ({ endsAt: 0, basedOn: null }) },
    { case: "ending 1 second before 1970", pomodoro: () => ({ endsAt: -1000, basedOn: null }) },
    {
      case: "not saying what it is based on",
      pomodoro: () => ({ endsAt: Date.now() + 25 * minute }),
    },
    {
      case: "based on what can never have been remembered",
      pomodoro: () => ({ endsAt: Date.now() + 25 * minute, basedOn: 0 }),
    },
    {
      case: "with both an end and a time left",
      pomodoro: () => ({ endsAt: Date.now() + 25 * minute, remainingMs: 1000, basedOn: null }),
    },
    { case: "paused with no time left", pomodoro: () => ({ remainingMs: 0, basedOn: null }) },
    {
      case: "paused with 1 second less than nothing left",
      pomodoro: () => ({ remainingMs: -1000, basedOn: null }),
    },
    {
      case: "paused with more than 25 minutes left",
      pomodoro: () => ({ remainingMs: 25 * minute + 1, basedOn: null }),
    },
  ])("refuses an impossible Pomodoro: $case", async ({ pomodoro }) => {
    const headers = fromApp(await getAccessToken());

    const response = await save(pomodoro(), headers);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
    expect(await getPomodoro(anna)).toBeUndefined();
    expect(await (await fetch(pomodoroUrl, { headers })).json()).toBeNull();
  });

  test("remembers a Pomodoro whose end is past", async () => {
    const headers = fromApp(await getAccessToken());
    const endsAt = Date.now() - minute;

    const response = await save({ endsAt, basedOn: null }, headers);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ endsAt, version: 1 });
    expect(await getPomodoro(anna)).toEqual({ endsAt, version: 1 });
    expect(await (await fetch(pomodoroUrl, { headers })).json()).toEqual({ endsAt, version: 1 });
  });

  test("remembers a Pomodoro paused with 25 minutes left", async () => {
    const headers = fromApp(await getAccessToken());
    const paused = { remainingMs: 25 * minute, version: 1 };

    const response = await save({ remainingMs: 25 * minute, basedOn: null }, headers);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(paused);
    expect(await getPomodoro(anna)).toEqual(paused);
    expect(await (await fetch(pomodoroUrl, { headers })).json()).toEqual(paused);
  });

  test("an outdated change does not end a pause", async () => {
    const headers = fromApp(await getAccessToken());
    const endsAt = Date.now() + 25 * minute;
    await createPomodoro({ userId: anna, endsAt, version: 1 });
    const paused = { remainingMs: 10 * minute, version: 2 };

    const pausing = await save({ remainingMs: 10 * minute, basedOn: 1 }, headers);

    expect(pausing.status).toBe(200);
    expect(await pausing.json()).toEqual(paused);

    const outdated = await save({ endsAt, basedOn: 1 }, headers);

    expect(outdated.status).toBe(409);
    expect(await outdated.json()).toEqual({ error: "The Pomodoro has changed meanwhile" });
    expect(await getPomodoro(anna)).toEqual(paused);
    expect(await (await fetch(pomodoroUrl, { headers })).json()).toEqual(paused);
  });

  test("accepts only a change based on the remembered Pomodoro", async () => {
    const headers = fromApp(await getAccessToken());
    const remembered = { endsAt: Date.now() - 30 * minute, version: 2 };
    await createPomodoro({ userId: anna, ...remembered });
    const endsAt = Date.now() + 25 * minute;

    for (const basedOn of [null, 1, 3]) {
      const refused = await save({ endsAt, basedOn }, headers);

      expect(refused.status, `based on ${basedOn}`).toBe(409);
      expect(await refused.json()).toEqual({ error: "The Pomodoro has changed meanwhile" });
      expect(await getPomodoro(anna)).toEqual(remembered);
    }

    const accepted = await save({ endsAt, basedOn: 2 }, headers);

    expect(accepted.status).toBe(200);
    expect(await accepted.json()).toEqual({ endsAt, version: 3 });
    expect(await getPomodoro(anna)).toEqual({ endsAt, version: 3 });
  });
});

describe("whose Pomodoro it is", () => {
  test("the Pomodoro of another learner cannot be reached", async () => {
    const annasPomodoro = { endsAt: Date.now() + 15 * minute, version: 1 };
    await createPomodoro({ userId: anna, ...annasPomodoro });
    const bensToken = await getAccessTokenOf(ben);

    const namingAnna = await fetch(`${pomodoroUrl}?userId=${anna}`, {
      headers: { ...fromApp(bensToken), "x-forwarded-user": anna },
    });

    expect(namingAnna.status).toBe(200);
    expect(await namingAnna.json()).toBeNull();

    const { authorization: _, ...signedOut } = fromApp(bensToken);
    const withoutSignIn = await fetch(pomodoroUrl, { headers: signedOut });

    expect(withoutSignIn.status).toBe(401);
    expect(await withoutSignIn.json()).toEqual({ error: "Unauthorized" });

    const authorization = `Bearer ${bensToken}`;
    const fromElsewhere: Record<string, string>[] = [
      { authorization },
      { authorization, "sec-fetch-site": "cross-site", origin: "https://attacker.example" },
    ];
    for (const headers of fromElsewhere) {
      const response = await save({ endsAt: Date.now() + 25 * minute, basedOn: null }, headers);

      expect(response.status, JSON.stringify(Object.keys(headers))).toBe(403);
    }
    expect(await getPomodoro(ben)).toBeUndefined();
    expect(await getPomodoro(anna)).toEqual(annasPomodoro);
  });

  test("a save that names another learner changes only one's own Pomodoro", async () => {
    const annasPomodoro = { endsAt: Date.now() + 15 * minute, version: 1 };
    await createPomodoro({ userId: anna, ...annasPomodoro });
    const endsAt = Date.now() + 25 * minute;

    const response = await save(
      { endsAt, basedOn: null, userId: anna },
      { ...fromApp(await getAccessTokenOf(ben)), "x-forwarded-user": anna },
      `${pomodoroUrl}?userId=${anna}`,
    );

    expect(response.status).toBe(200);
    expect(await getPomodoro(ben)).toEqual({ endsAt, version: 1 });
    expect(await getPomodoro(anna)).toEqual(annasPomodoro);
  });
});

test("refuses the Pomodoro without permission to read decks", async () => {
  const headers = fromApp(await getAccessTokenWithoutRoles());

  const asked = await fetch(pomodoroUrl, { headers });

  expect(asked.status).toBe(403);
  expect(await asked.json()).toEqual({ error: "Forbidden" });

  const saved = await save({ endsAt: Date.now() + 25 * minute, basedOn: null }, headers);

  expect(saved.status).toBe(403);
  expect(await saved.json()).toEqual({ error: "Forbidden" });
  expect(await getPomodoro(anna)).toBeUndefined();
});
