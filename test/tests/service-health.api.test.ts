// What the service tells the platform that runs it, which no page shows.
import { setTimeout as delay } from "node:timers/promises";
import { expect, test } from "vitest";
import { acceptWork, delayVoices, failVoices, offerVoices, refuseWork, voiceLists } from "../ai.ts";
import { ask, expectNotReady, expectReady, isAlive, readiness, waitForChecks } from "../health.ts";
import { restart, restartNow, startedAt, whilePaused } from "../pod.ts";
import { incorrectKey, providerUnavailable } from "../provider-billing.ts";
import { testVoiceDe, testVoiceHu } from "../voices.ts";

test("is alive and ready when everything works", { timeout: 90_000 }, async () => {
  await offerVoices([testVoiceDe, testVoiceHu]);

  await waitForChecks(1);

  expect(await isAlive()).toBe(true);
  expect(await readiness()).toEqual({ status: 200, report: { voices: "working", data: "working" } });
});

test("is not ready while the data cannot be reached, and recovers", { timeout: 90_000 }, async () => {
  await offerVoices([testVoiceDe, testVoiceHu]);
  await expectReady();
  const started = await startedAt("server");

  await whilePaused("db", async () => {
    await expectNotReady({ voices: "working", data: "unreachable" });
  });

  await expectReady();
  expect(await startedAt("server")).toBe(started);
});

test("is alive while the data cannot be reached", { timeout: 60_000 }, async () => {
  await expectReady();
  expect(await isAlive()).toBe(true);

  await whilePaused("db", async () => {
    expect(await isAlive()).toBe(true);
    await expectNotReady({ voices: "working", data: "unreachable" });
    expect(await isAlive()).toBe(true);
  });
});

test("is not ready while the voices fail, and recovers", { timeout: 120_000 }, async () => {
  await offerVoices([testVoiceDe, testVoiceHu]);
  await expectReady();
  const started = await startedAt("server");

  await refuseWork("voices", providerUnavailable);

  await expectNotReady({ voices: "failed", data: "working" });
  expect(await isAlive()).toBe(true);

  await acceptWork("voices");

  await expectReady();
  expect(await startedAt("server")).toBe(started);
});

test("is not ready while the voices take 5 seconds", { timeout: 120_000 }, async () => {
  await offerVoices([testVoiceDe, testVoiceHu]);
  await expectReady();

  await delayVoices(5);

  await expectNotReady({ voices: "failed", data: "working" });

  await delayVoices(0);

  await expectReady();
});

test("is not ready when the key is refused", { timeout: 90_000 }, async () => {
  await expectReady();

  await refuseWork("voices", incorrectKey);

  await expectNotReady({ voices: "failed", data: "working" });
});

test("is ready with an account without voices", { timeout: 90_000 }, async () => {
  await offerVoices([]);

  await waitForChecks(1);

  expect(await readiness()).toEqual({ status: 200, report: { voices: "working", data: "working" } });
});

test("is not ready before the first check has ended", { timeout: 90_000 }, async () => {
  await offerVoices([testVoiceDe, testVoiceHu]);
  await delayVoices(2);

  await restartNow("server");

  // Nothing answers until the server listens.
  await expect.poll(readiness, { timeout: 20_000, interval: 50 }).toBeDefined();
  expect(await readiness()).toEqual({ status: 503, report: { voices: "unchecked", data: "working" } });

  await expectReady();
});

test("starts while the voices fail, and recovers", { timeout: 120_000 }, async () => {
  await failVoices();

  await restart("server");

  const started = await startedAt("server");
  await expectNotReady({ voices: "failed", data: "working" });
  expect(await isAlive()).toBe(true);

  await offerVoices([testVoiceDe, testVoiceHu]);

  await expectReady();
  expect(await startedAt("server")).toBe(started);
});

test("does not count a result older than 45 seconds", { timeout: 240_000 }, async () => {
  await offerVoices([testVoiceDe, testVoiceHu]);

  expect(await readinessAfterCheck({ resumed: 42, asked: 44 })).toEqual({
    status: 200,
    report: { voices: "working", data: "working" },
  });

  expect(await readinessAfterCheck({ resumed: 45, asked: 46 })).toEqual({
    status: 503,
    report: { voices: "outdated", data: "working" },
  });

  await delayVoices(0);
  await expectReady();
});

/**
 * What the server answers `asked` seconds after a successful check, with no newer result. Checks always end, so only
 * a server that stands still has none: it does until second `resumed`. The check that is then due takes 2.9 seconds,
 * just within its limit, so `asked` has to come sooner than that after `resumed`.
 */
async function readinessAfterCheck({ resumed, asked }: { resumed: number; asked: number }) {
  await delayVoices(0);
  // The check that begins as the wait ends succeeds within moments, so its beginning stands for its end.
  await waitForChecks(1);
  const checked = (await voiceLists()).at(-1)!;
  const secondsAfterCheck = (seconds: number) => delay(checked + seconds * 1_000 - Date.now());
  await secondsAfterCheck(1);

  await delayVoices(2.9);
  await whilePaused("server", () => secondsAfterCheck(resumed));

  await secondsAfterCheck(asked);
  return readiness();
}

test("asking often triggers no checks", { timeout: 60_000 }, async () => {
  await expectReady();
  const checksBefore = (await voiceLists()).length;

  const statuses: (number | undefined)[] = [];
  for (let asked = 0; asked < 20; asked++) {
    statuses.push((await readiness())?.status);
    await delay(450);
  }

  expect(statuses).toEqual(Array(20).fill(200));
  expect((await voiceLists()).length - checksBefore).toBeLessThanOrEqual(1);
});

test("stays alive during a minute of failing voices", { timeout: 120_000 }, async () => {
  await failVoices();

  const answers: boolean[] = [];
  for (let seconds = 0; seconds <= 60; seconds += 5) {
    answers.push(await isAlive());
    if (seconds < 60) await delay(5_000);
  }

  expect(answers).toEqual(Array(13).fill(true));
  expect(await readiness()).toEqual({ status: 503, report: { voices: "failed", data: "working" } });
});

test("names the voices as the only cause", { timeout: 60_000 }, async () => {
  await refuseWork("voices", providerUnavailable);

  await waitForChecks(1);

  expect(await readiness()).toEqual({ status: 503, report: { voices: "failed", data: "working" } });
});

test("names the data as the only cause", { timeout: 90_000 }, async () => {
  await offerVoices([testVoiceDe, testVoiceHu]);
  // The check that begins as the wait ends succeeds within moments.
  await waitForChecks(1);
  await delay(5_000);

  await whilePaused("db", async () => {
    expect(await readiness()).toEqual({ status: 503, report: { voices: "working", data: "unreachable" } });
  });
});

test("answers without sign-in and tells nothing of the provider's answer", { timeout: 60_000 }, async () => {
  await refuseWork("voices", incorrectKey);
  await waitForChecks(1);

  const alive = await ask("/healthz");
  const ready = await ask("/readyz");

  expect(alive?.status).toBe(200);
  expect(ready?.status).toBe(503);
  for (const answer of [alive, ready]) {
    const text = await answer?.text();
    expect(text).not.toContain("Incorrect key provided");
    expect(text).not.toContain("4711");
  }
});
