// Node only: what the server tells the platform about being alive and being ready.
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { voiceLists } from "./ai.ts";
import { pod } from "./pod.ts";

/** What the server reports about each thing that being ready needs. */
export interface ReadinessReport {
  voices: "working" | "failed" | "unchecked" | "outdated";
  data: "working" | "unreachable";
}

interface Readiness {
  status: number;
  report: ReadinessReport;
}

/** Asks the server without signing in; `undefined` when it does not answer within 3 seconds. */
export const ask = (path: "/healthz" | "/readyz"): Promise<Response | undefined> =>
  fetch(`${pod.serverUrl}${path}`, { signal: AbortSignal.timeout(3_000) }).catch(() => undefined);

export async function isAlive(): Promise<boolean> {
  return (await ask("/healthz"))?.status === 200;
}

/** The server's answer about being ready, or `undefined` while nothing answers. */
export async function readiness(): Promise<Readiness | undefined> {
  const response = await ask("/readyz");
  return response && { status: response.status, report: (await response.json()) as ReadinessReport };
}

/** Waits until the server is ready, for at most 30 seconds. */
export const expectReady = () =>
  expectReadiness({ status: 200, report: { voices: "working", data: "working" } });

/** Waits until the server is not ready for the causes in `report`, for at most 30 seconds. */
export const expectNotReady = (report: ReadinessReport) => expectReadiness({ status: 503, report });

/** Polls by itself, as both test runners use it. */
async function expectReadiness(expected: Readiness): Promise<void> {
  const deadline = Date.now() + 30_000;
  let actual = await readiness();
  while (!isDeepStrictEqual(actual, expected) && Date.now() < deadline) {
    await delay(200);
    actual = await readiness();
  }
  assert.deepEqual(actual, expected);
}

/**
 * Waits until `count` of the server's regular checks of the voices have begun and ended from now on. Checks never
 * overlap, so the beginning of the next one shows that they have ended. No page may list the voices meanwhile.
 */
export async function waitForChecks(count: number): Promise<void> {
  const expected = (await voiceLists()).length + count + 1;
  const deadline = Date.now() + (count + 1) * 20_000;
  while ((await voiceLists()).length < expected) {
    if (Date.now() > deadline) throw new Error(`The voices were not checked ${count} times`);
    await delay(200);
  }
}
