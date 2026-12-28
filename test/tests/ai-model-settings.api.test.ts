// The model choices routes' own checks: requests no page sends, and learners
// without the needed permission.
import { expect, test } from "vitest";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { enabledModels, enableModels } from "../db.ts";
import { pod } from "../pod.ts";

const settingsUrl = `${pod.baseUrl}/api/chat-model-settings`;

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

/** The names of every model the product offers. */
async function offeredModels(): Promise<string[]> {
  const response = await fetch(settingsUrl, { headers: fromApp(await getAccessToken()) });
  expect(response.status).toBe(200);
  const models = (await response.json()) as { name: string }[];
  return models.map(({ name }) => name);
}

/** Asks to enable or disable `models` for `task` as the app does, signed in with `token`. */
function saveChoice(
  choice: { task: string; models: string[]; enabled: boolean },
  token: string,
): Promise<Response> {
  return fetch(settingsUrl, {
    method: "PUT",
    headers: { "content-type": "application/json", ...fromApp(token) },
    body: JSON.stringify(choice),
  });
}

test("refuses unknown models and tasks", async () => {
  const allModels = await offeredModels();
  expect(allModels).toHaveLength(19);
  const token = await getAccessToken();

  const responses = [
    await saveChoice({ task: "TRANSLATION", models: ["gpt-unknown"], enabled: true }, token),
    await saveChoice({ task: "TRANSLATION", models: [""], enabled: true }, token),
    await saveChoice({ task: "poetry", models: ["gpt-5.6-sol"], enabled: true }, token),
    await saveChoice({ task: "IMAGE_GENERATION", models: ["gpt-5.6-sol"], enabled: true }, token),
    await saveChoice({ task: "poetry", models: allModels, enabled: true }, token),
  ];

  for (const response of responses) {
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
  }
  expect(await enabledModels()).toEqual([]);
});

test("refuses learners without permission to create decks", async () => {
  await enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION" }]);
  const allModels = await offeredModels();
  const token = await getReaderAccessToken();

  const responses = [
    await fetch(settingsUrl, { headers: fromApp(token) }),
    await saveChoice({ task: "TRANSLATION", models: ["grok-4.6"], enabled: true }, token),
    await saveChoice({ task: "TRANSLATION", models: ["gpt-5.6-sol"], enabled: false }, token),
    await saveChoice({ task: "EXTRACTION", models: allModels, enabled: true }, token),
  ];

  for (const response of responses) {
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  }
  expect(await enabledModels()).toEqual([{ model: "gpt-5.6-sol", task: "TRANSLATION" }]);
});
