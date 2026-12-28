// The export a tool outside the app downloads with an API token, which no page shows.
import { expect, test } from "vitest";
import { getAccessToken } from "../auth.ts";
import { createApiToken, createKnownWords } from "../db.ts";
import { knownCardsUrl, requestKnownCards } from "../known-cards.ts";

const exportToken = "export-token-of-the-backup-script";
const dictionaryToken = "dictionary-token-of-the-kindle";
const unknownToken = "invalid-token-that-does-not-exist";

/** Adds a token for the known cards export. */
const createExportToken = (name = "Export") =>
  createApiToken({ name, scope: "KNOWN_CARDS_EXPORT", token: exportToken });

/** Checks that `response` refuses the request with `status` and gives out nothing but `error`. */
async function expectRefusal(response: Response, status: number, error: string): Promise<void> {
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({ error });
}

test("answers an empty list when there are no words", async () => {
  await createExportToken();

  const response = await requestKnownCards({ token: exportToken });

  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/json");
  expect(await response.json()).toEqual({ words: [] });
});

test("answers 1500 words at once", async () => {
  const words = Array.from({ length: 1500 }, (_, i) => `wort${String(i + 1).padStart(4, "0")}`);
  await createKnownWords(words.map((word) => ({ word })));
  await createExportToken();

  const response = await requestKnownCards({ token: exportToken });

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ words });
});

test("lists umlauts after z", async () => {
  await createKnownWords([{ word: "zug" }, { word: "übung" }, { word: "apfel" }, { word: "ärztin" }]);
  await createExportToken();

  const response = await requestKnownCards({ token: exportToken });

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ words: ["apfel", "zug", "ärztin", "übung"] });
});

test("refuses a request without a token", async () => {
  await createKnownWords([{ word: "apfel" }]);
  await createExportToken();

  const response = await requestKnownCards();

  expect(response.headers.get("www-authenticate")).toBe("Bearer");
  await expectRefusal(response, 401, "Unauthorized");
});

test("forbids a dictionary token", async () => {
  await createKnownWords([{ word: "apfel" }]);
  await createApiToken({ name: "Dict", scope: "DICTIONARY", token: dictionaryToken });

  await expectRefusal(await requestKnownCards({ token: dictionaryToken }), 403, "Forbidden");
});

test("refuses unknown tokens and other credentials", async () => {
  await createKnownWords([{ word: "apfel" }]);
  await createExportToken();

  for (const authorization of [`Bearer ${unknownToken}`, "Bearer ", `Basic ${exportToken}`]) {
    const response = await fetch(knownCardsUrl, { headers: { authorization } });

    await expectRefusal(response, 401, "Unauthorized");
  }
});

test("refuses a learner's sign-in", async () => {
  await createKnownWords([{ word: "apfel" }]);

  await expectRefusal(await requestKnownCards({ token: await getAccessToken() }), 401, "Unauthorized");
});

test("accepts only an export token", async () => {
  await createApiToken({ name: "Kindle", scope: "DICTIONARY", token: dictionaryToken });
  await createExportToken("Backup script");

  expect((await requestKnownCards({ token: exportToken })).status).toBe(200);
  await expectRefusal(await requestKnownCards({ token: dictionaryToken }), 403, "Forbidden");
  await expectRefusal(await requestKnownCards(), 401, "Unauthorized");
  await expectRefusal(await requestKnownCards({ token: unknownToken }), 401, "Unauthorized");
});

test("accepts a token created two years ago", async () => {
  const createdAt = new Date();
  createdAt.setFullYear(createdAt.getFullYear() - 2);
  await createApiToken({ name: "Backup script", scope: "KNOWN_CARDS_EXPORT", token: exportToken, createdAt });

  expect((await requestKnownCards({ token: exportToken })).status).toBe(200);
});

test("accepts a token beside one that cannot be decrypted", async () => {
  await createApiToken({ name: "Unreadable", scope: "KNOWN_CARDS_EXPORT" });
  await createExportToken();

  expect((await requestKnownCards({ token: exportToken })).status).toBe(200);
});
