import { expect, test } from "vitest";
import { pod } from "../pod.ts";

test("environment answers without a token and carries no client secrets", async () => {
  const response = await fetch(`${pod.baseUrl}/api/environment`);

  expect(response.status).toBe(200);
  const body = (await response.json()) as Record<string, unknown>;
  expect(body).toBeTypeOf("object");
  expect(body).not.toBeNull();
  expect(Array.isArray(body)).toBe(false);
  expect(body).not.toHaveProperty("clientLogUrl");
  expect(body).not.toHaveProperty("clientId");
});
