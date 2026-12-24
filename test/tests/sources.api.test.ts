// The sources routes' own checks: the browser tests stand in for the gateway
// with a valid token from the same site, so rejections can only be seen here.
import { describe, expect, test } from "vitest";
import { getAccessToken, getAccessTokenWithoutRoles } from "../auth.ts";
import { createSource } from "../db.ts";
import { pod } from "../pod.ts";

const sourcesUrl = `${pod.baseUrl}/api/sources`;

/** Lists the sources as the app does, from its own site, with the given sign-in. */
function listSources(headers: Record<string, string> = {}): Promise<Response> {
  return fetch(sourcesUrl, {
    headers: {
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
      ...headers,
    },
  });
}

describe("listing sources", () => {
  test("reading sources requires a valid sign-in", async () => {
    await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });

    const withoutSignIn = await listSources();
    expect(withoutSignIn.status).toBe(401);
    expect(await withoutSignIn.json()).toEqual({ error: "Unauthorized" });

    const withInvalidToken = await listSources({ authorization: "Bearer invalid" });
    expect(withInvalidToken.status).toBe(401);
    expect(await withInvalidToken.json()).toEqual({ error: "Unauthorized" });

    const signedIn = await listSources({ authorization: `Bearer ${await getAccessToken()}` });
    expect(signedIn.status).toBe(200);
    expect(await signedIn.json()).toEqual([{ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" }]);
  });

  test("refuses to list sources without permission to read decks", async () => {
    await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });

    const response = await listSources({ authorization: `Bearer ${await getAccessTokenWithoutRoles()}` });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  });
});
