// The telemetry route's own checks: the browser test stands in for the gateway
// with a valid token from the same site, so rejections can only be seen here.
import { describe, expect, test } from "vitest";
import { getAccessToken, getAccessTokenWithoutRoles } from "../auth.ts";
import { pod } from "../pod.ts";

const telemetryUrl = `${pod.baseUrl}/api/telemetry`;
const pageView = { service: "learn-language-client", event: "pageView", path: "/" };

/**
 * Posts a usage event with the Fetch Metadata a browser's `fetch` adds, which
 * Node's `fetch` omits; `sec-fetch-site` comes with each test's headers.
 */
function sendUsage(headers: Record<string, string>, body: unknown = pageView): Promise<Response> {
  return fetch(telemetryUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

describe("usage telemetry route", () => {
  test("refuses usage without an access token", async () => {
    const response = await sendUsage({ "sec-fetch-site": "same-origin", origin: pod.baseUrl });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Unauthorized" });
  });

  test("refuses usage with an invalid access token", async () => {
    const response = await sendUsage({
      authorization: "Bearer invalid",
      "sec-fetch-site": "same-origin",
      origin: pod.baseUrl,
    });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Unauthorized" });
  });

  test("refuses usage sent from another site", async () => {
    const response = await sendUsage({
      authorization: `Bearer ${await getAccessToken()}`,
      "sec-fetch-site": "cross-site",
      origin: "https://evil.example",
      "x-forwarded-host": "evil.example",
      "x-forwarded-proto": "https",
    });

    expect(response.status).toBe(403);
  });

  test("refuses usage from a learner without the readDecks role", async () => {
    const response = await sendUsage({
      authorization: `Bearer ${await getAccessTokenWithoutRoles()}`,
      "sec-fetch-site": "same-origin",
      origin: pod.baseUrl,
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  });

  test("refuses a malformed usage event", async () => {
    const response = await sendUsage(
      {
        authorization: `Bearer ${await getAccessToken()}`,
        "sec-fetch-site": "same-origin",
        origin: pod.baseUrl,
      },
      { service: "", event: "pageView", path: "/" },
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
  });

  test("accepts usage from the app's own site", async () => {
    const response = await sendUsage({
      authorization: `Bearer ${await getAccessToken()}`,
      "sec-fetch-site": "same-origin",
      origin: pod.baseUrl,
    });

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });
});
