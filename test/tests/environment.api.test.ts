import { expect, test } from "vitest";
import { getAccessToken, withoutReadDecks } from "../auth.ts";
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

async function expectEnvironment(response: Response): Promise<void> {
  expect(response.status).toBe(200);
  const body = (await response.json()) as Record<string, unknown>;
  expect(body).toBeTypeOf("object");
  expect(body).not.toBeNull();
  expect(Array.isArray(body)).toBe(false);
  expect(body).not.toHaveProperty("clientLogUrl");
  expect(body).not.toHaveProperty("clientId");
  expect(body.languageLevels).toEqual([
    { code: "A1", displayName: "A1 - Beginner" },
    { code: "A2", displayName: "A2 - Elementary" },
    { code: "B1", displayName: "B1 - Intermediate" },
    { code: "B2", displayName: "B2 - Upper Intermediate" },
    { code: "C1", displayName: "C1 - Advanced" },
    { code: "C2", displayName: "C2 - Proficient" },
  ]);
  expect(body.sourceFormatTypes).toEqual([
    { code: "wordListWithExamples", displayName: "Word list with examples" },
    { code: "wordListWithFormsAndExamples", displayName: "Word list with forms and examples" },
    { code: "flowingText", displayName: "Flowing text" },
  ]);
  expect(body.sourceTypes).toEqual([
    { code: "pdf", displayName: "PDF Document" },
    { code: "images", displayName: "Image Collection" },
    { code: "ebookDictionary", displayName: "Ebook Dictionary" },
    { code: "json", displayName: "JSON" },
    { code: "wordTriage", displayName: "Word Triage" },
    { code: "audioCollection", displayName: "Audio Collection" },
  ]);
}

test("environment answers a signed-in user and carries no client secrets", async () => {
  const token = await getAccessToken();

  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });

  await expectEnvironment(response);
});

test("environment answers a signed-in user without the readDecks role", async () => {
  const token = await getAccessToken(withoutReadDecks);

  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });

  await expectEnvironment(response);
});
