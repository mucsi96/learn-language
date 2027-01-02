import type { Page } from "@playwright/test";
import { expectNoSidewaysScrolling, expectWithinScreenWidth } from "../app.ts";
import { expect, test } from "../fixtures.ts";
import { pod } from "../pod.ts";
import {
  backToStories,
  contentLink,
  createDeutschLernen,
  createOtherStories,
  createPreparedStory,
  deutschLernen,
  failureNotification,
  notRetrieved,
  retry,
  storiesPage,
  storyHeading,
  storyLink,
  storyPage,
  storyTable,
  storyText,
  storyWords,
  transcript,
  transcriptUsed,
} from "../stories.ts";
import { refuseStorageAccess, storageRequests, storedFiles, storeFiles, storyFiles } from "../story-storage.ts";

/** Adds "Deutsch lernen durch Hören A1–A2" with the prepared story "Brezel". Returns the story's identifier. */
async function createBrezel(): Promise<string> {
  await createDeutschLernen();
  const { collectionPath } = deutschLernen;
  await storeFiles(...storyFiles(`${collectionPath}209-brezel/`, storyText("Brezel")));
  return createPreparedStory({ collectionPath, folder: "209-brezel", title: "Brezel" });
}

/** Adds "Other stories" with the prepared story "Ein gutes Haus". Returns the story's identifier. */
async function createGutesHaus(languageLevel?: null): Promise<string> {
  await createOtherStories(languageLevel);
  await storeFiles(...storyFiles("other-stories/209-brezel/", storyText("Ein gutes Haus")));
  return createPreparedStory({ collectionPath: "other-stories/", folder: "209-brezel", title: "Ein gutes Haus" });
}

/** The words shown, each followed by its sentences. */
const expectWords = (page: Page, words: string[]) =>
  expect(storyWords(page)).toHaveText(words, { useInnerText: true });

const hausAndSehen = ["Haus Wir sehen ein Haus.", "sehen Wir sehen ein Haus."];

test("shows a prepared story and leads back", async ({ page }) => {
  const brezel = await createBrezel();
  await page.goto(storiesPage(deutschLernen.id));

  await storyLink(page, "Brezel").click();

  await expect(page.getByRole("heading", { level: 1, name: deutschLernen.name, exact: true })).toBeVisible();
  await expect(storyHeading(page, "Brezel")).toBeVisible();
  await expect(page.getByText("A2", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(storyPage(deutschLernen.id, brezel));
  await expect(page).toHaveTitle("Source Content | Learn language");
  for (const name of ["Sources", "Study vocabulary", "Draft cards"]) {
    await expect(contentLink(page, name)).toBeVisible();
  }

  await page.reload();
  await expect(storyHeading(page, "Brezel")).toBeVisible();

  await backToStories(page).click();

  await expect(storyTable(page)).toBeVisible();
});

test("says when the level of a story is unavailable", async ({ page }) => {
  const gutesHaus = await createGutesHaus(null);

  await page.goto(storyPage("other-stories", gutesHaus));

  await expect(storyHeading(page, "Ein gutes Haus")).toBeVisible();
  await expect(page.getByText("Level unavailable", { exact: true })).toBeVisible();
});

test("loading can be tried again", async ({ page }) => {
  await createGutesHaus();
  await page.goto(storiesPage("other-stories"));
  await page.route(
    "**/api/stories/*",
    (route) => route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
    { times: 1 },
  );

  await storyLink(page, "Ein gutes Haus").click();

  await expect(notRetrieved(page)).toBeVisible();
  await expect(failureNotification(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);

  await retry(page).click();

  await expect(storyHeading(page, "Ein gutes Haus")).toBeVisible();
  await expect(notRetrieved(page)).toHaveCount(0);
});

test("an address without a story of the source shows the failure", async ({ page }) => {
  const brezel = await createBrezel();
  await createOtherStories();

  await page.goto(storyPage("other-stories", brezel));

  await expect(notRetrieved(page)).toBeVisible();
  await expect(retry(page)).toBeVisible();
  await expect(failureNotification(page)).toBeVisible();
  await expect(storyHeading(page, "Brezel")).toHaveCount(0);
});

test("shows the words and, when asked, the text", async ({ page }) => {
  const brezel = await createBrezel();

  await page.goto(storyPage(deutschLernen.id, brezel));

  await expectWords(page, hausAndSehen);
  const text = page.getByText(transcript, { exact: true });
  await expect(transcriptUsed(page)).toBeVisible();
  await expect(text).toBeHidden();

  await transcriptUsed(page).click();
  await expect(text).toBeVisible();

  await transcriptUsed(page).click();
  await expect(text).toBeHidden();
});

test("lists the words in German order", async ({ page }) => {
  await createOtherStories();
  const word = (lemma: string, article: string | null = "der") => ({
    lemma,
    wordType: article ? "NOUN" : "VERB",
    article,
    forms: [],
    sentences: [`Ein Satz mit ${lemma}.`],
    spellings: [lemma],
  });
  const story = await createPreparedStory({
    collectionPath: "other-stories/",
    folder: "210-zug",
    title: "Der Zug",
    words: [word("Zug"), word("üben", null), word("Ärger"), word("Brot", "das"), word("Apfel")],
  });

  await page.goto(storyPage("other-stories", story));

  await expectWords(
    page,
    ["Apfel", "Ärger", "Brot", "üben", "Zug"].map((lemma) => `${lemma} Ein Satz mit ${lemma}.`),
  );
});

test("needs no storage once prepared", async ({ page }) => {
  const gutesHaus = await createGutesHaus();
  await refuseStorageAccess();

  await page.goto(storyPage("other-stories", gutesHaus));

  await expect(storyHeading(page, "Ein gutes Haus")).toBeVisible();
  await expectWords(page, hausAndSehen);
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(await storageRequests()).toEqual([]);
});

test("the storage stays private and unchanged", async ({ page }) => {
  await createGutesHaus();
  const filesBefore = await storedFiles();
  const origins = new Set<string>();
  const received: Promise<string>[] = [];
  page.on("request", (request) => origins.add(new URL(request.url()).origin));
  page.on("response", (response) =>
    received.push(response.text().then((body) => JSON.stringify(response.headers()) + body)),
  );

  await page.goto(storiesPage("other-stories"));
  await storyLink(page, "Ein gutes Haus").click();
  await expectWords(page, hausAndSehen);

  expect([...origins]).toEqual([new URL(pod.baseUrl).origin]);
  const everything = (await Promise.all(received)).join("\n");
  expect(everything).toContain("Ein gutes Haus");
  // Where the server of the test pod finds the storage, and where it is otherwise.
  for (const address of ["localhost:8155", "blob.core.windows.net"]) {
    expect(everything.includes(address)).toBe(false);
  }
  expect(new Set((await storageRequests()).map(({ method }) => method))).toEqual(new Set(["GET"]));
  expect(await storedFiles()).toEqual(filesBefore);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("both pages fit a phone", async ({ page }) => {
    await createBrezel();
    const { id, collectionPath } = deutschLernen;
    await storeFiles(
      ...storyFiles(`${collectionPath}007-neue-geschichte/`, storyText("Neue Geschichte")),
      ...storyFiles(`${collectionPath}294-zwillinge/`, storyText("Zwillinge")),
    );

    await page.goto(storiesPage(id));
    await expect(storyLink(page, "Zwillinge")).toBeVisible();
    await expectNoSidewaysScrolling(page);

    await storyLink(page, "Brezel").click();
    const shown = [
      storyHeading(page, "Brezel"),
      backToStories(page),
      storyWords(page).getByText("Haus", { exact: true }),
    ];
    await expectWithinScreenWidth(page, shown);
    for (const element of shown) await expect(element).toBeInViewport({ ratio: 1 });
    await expectNoSidewaysScrolling(page);
  });
});
