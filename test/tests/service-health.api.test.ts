// What the service tells the platform that runs it, which no page shows.
import { expect, test } from "vitest";
import { expectNotReady, expectReady, isAlive } from "../health.ts";
import { startedAt, whilePaused } from "../pod.ts";

test("is not ready while the data cannot be reached, and recovers", { timeout: 90_000 }, async () => {
  await expectReady();
  const started = await startedAt("server");

  await whilePaused("db", async () => {
    await expectNotReady({ data: "unreachable" });
  });

  await expectReady();
  expect(await startedAt("server")).toBe(started);
});

test("is alive while the data cannot be reached", { timeout: 60_000 }, async () => {
  await expectReady();
  expect(await isAlive()).toBe(true);

  await whilePaused("db", async () => {
    expect(await isAlive()).toBe(true);
    await expectNotReady({ data: "unreachable" });
    expect(await isAlive()).toBe(true);
  });
});
