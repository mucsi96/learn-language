import { expect, test } from "vitest";
import { getAccessToken } from "../auth.ts";
import { pod } from "../pod.ts";

const url = `${pod.baseUrl}/api/environment`;

test("environment rejects a request without a token", async () => {
  const response = await fetch(url);

  expect(response.status).toBe(401);
});

test("environment rejects an invalid token", async () => {
  const response = await fetch(url, { headers: { Authorization: "Bearer invalid" } });

  expect(response.status).toBe(401);
});

test("environment answers a signed-in user and carries no client secrets", async () => {
  const token = await getAccessToken();

  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });

  expect(response.status).toBe(200);
  const body = (await response.json()) as Record<string, unknown>;
  expect(body).toBeTypeOf("object");
  expect(body).not.toBeNull();
  expect(Array.isArray(body)).toBe(false);
  expect(body).not.toHaveProperty("clientLogUrl");
  expect(body).not.toHaveProperty("clientId");
});
