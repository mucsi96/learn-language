import type { Page } from "@playwright/test";
import { tableColumns, tableData } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { createPdfSource, createStory, rememberCalls, rememberedCalls, storedStories } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { pdfSaying } from "../pdf-making.ts";
import { restart } from "../pod.ts";
import { openActions } from "../source-pages.ts";
import { switcher } from "../source-switcher.ts";
import {
  contentLink,
  createDeutschLernen,
  createOtherStories,
  createPreparedStory,
  deutschLernen,
  discovering,
  discoveryFailed,
  failureNotification,
  refreshCatalogue,
  retry,
  searchContent,
  storiesPage,
  storyLink,
  storyLinks,
  storyTable,
  storyText,
  storyWords,
} from "../stories.ts";
import {
  holdStorage,
  listInParts,
  refuseStorageAccess,
  releaseStorage,
  removeFolder,
  storeFiles,
  storyFiles,
} from "../story-storage.ts";

/** Puts the complete story "Ein gutes Haus" into the folder of "Other stories". */
const storeGutesHaus = () =>
  storeFiles(...storyFiles("other-stories/209-brezel/", storyText("Ein gutes Haus")));

/** The files of the story `title` in `folder` of the collection that `createDeutschLernen` adds. */
const deutschLernenStory = (folder: string, title: string) =>
  storyFiles(`${deutschLernen.collectionPath}${folder}/`, storyText(title));

/** Checks that the page says that the stories could not be read, and shows none. */
async function expectDiscoveryFailed(page: Page): Promise<void> {
  // The storage may take 3 seconds to answer in the test pod.
  await expect(discoveryFailed(page)).toBeVisible({ timeout: 10_000 });
  await expect(retry(page)).toBeVisible();
  await expect(failureNotification(page)).toBeVisible();
  await expect(discovering(page)).toHaveCount(0);
  await expect(storyTable(page)).toHaveCount(0);
}

test("opens the stories of a source", async ({ page }) => {
  await createOtherStories();
  await storeGutesHaus();
  await holdStorage();

  await page.goto(storiesPage("other-stories"));

  await expect(discovering(page)).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Other stories", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Stories", exact: true })).toBeVisible();
  await expect(page).toHaveTitle("Source Content | Learn language");

  await releaseStorage();

  await expect(storyLink(page, "Ein gutes Haus")).toBeVisible();
  await expect(discovering(page)).toHaveCount(0);
  await expect(page).toHaveURL(storiesPage("other-stories"));
  for (const name of ["Other stories", "Select source"]) {
    await expect(switcher(page, name)).toHaveCount(0);
  }
});

test("lists stories in numbered order", async ({ page }) => {
  await createDeutschLernen();
  await storeFiles(
    ...deutschLernenStory("209-brezel", "Brezel"),
    ...deutschLernenStory("294-zwillinge", "Zwillinge"),
    ...deutschLernenStory("007-neue-geschichte", "Neue Geschichte"),
  );
  await listInParts(4);

  await page.goto(storiesPage(deutschLernen.id));

  await expect
    .poll(() => tableData(storyTable(page)))
    .toEqual([
      { Number: "7", Title: "Neue Geschichte", Level: "A2", Status: "Not prepared" },
      { Number: "209", Title: "Brezel", Level: "A2", Status: "Not prepared" },
      { Number: "294", Title: "Zwillinge", Level: "A2", Status: "Not prepared" },
    ]);
  await expect(storyTable(page).getByRole("columnheader")).toHaveText(["Number", "Title", "Level", "Status"]);
  await expect(storyLinks(page)).toHaveText(["Neue Geschichte", "Brezel", "Zwillinge"]);
  expect(await rememberedCalls()).toEqual([]);
});

test("sorts stories with the same number by title", async ({ page }) => {
  await createOtherStories();
  await storeGutesHaus();
  await storeFiles(
    ...storyFiles("other-stories/209-zug/", storyText("Abfahrt")),
    // German order has the umlaut next to its vowel, not after "z".
    ...storyFiles("other-stories/209-aerger/", storyText("Ärger")),
  );

  await page.goto(storiesPage("other-stories"));

  await expect
    .poll(() => tableColumns(storyTable(page), ["Number", "Title"]))
    .toEqual([
      { Number: "209", Title: "Abfahrt" },
      { Number: "209", Title: "Ärger" },
      { Number: "209", Title: "Ein gutes Haus" },
    ]);
});

test("ignores what is no story", async ({ page }) => {
  await createOtherStories();
  await storeGutesHaus();
  await storeFiles(
    { name: "other-stories/209-brezel/cover.jpg", text: "a picture" },
    { name: "other-stories/readme.txt", text: storyText("Unlisted story") },
    ...storyFiles("other-stories/12-kurz/", storyText("Unlisted story")),
    ...storyFiles("other-stories/entwurf/", storyText("Unlisted story")),
  );

  await page.goto(storiesPage("other-stories"));

  await expect(storyLinks(page)).toHaveText(["Ein gutes Haus"]);
  await expect(page.getByText("Unlisted story")).toHaveCount(0);
});

test("says when the level is unavailable", async ({ page }) => {
  await createOtherStories(null);
  await storeGutesHaus();

  await page.goto(storiesPage("other-stories"));

  await expect
    .poll(() => tableColumns(storyTable(page), ["Title", "Level"]))
    .toEqual([{ Title: "Ein gutes Haus", Level: "Unavailable" }]);
});

test("shows how far each story is", async ({ page }) => {
  await createDeutschLernen();
  await storeFiles(
    ...deutschLernenStory("007-neue-geschichte", "Neue Geschichte"),
    ...deutschLernenStory("209-brezel", "Brezel"),
    ...deutschLernenStory("294-zwillinge", "Zwillinge"),
  );
  const { collectionPath } = deutschLernen;
  await createStory({ collectionPath, folder: "209-brezel", title: "Brezel", status: "prepared" });
  await createStory({ collectionPath, folder: "294-zwillinge", title: "Zwillinge", status: "failed" });

  await page.goto(storiesPage(deutschLernen.id));

  await expect
    .poll(() => tableColumns(storyTable(page), ["Title", "Status"]))
    .toEqual([
      { Title: "Neue Geschichte", Status: "Not prepared" },
      { Title: "Brezel", Status: "Prepared" },
      { Title: "Zwillinge", Status: "Preparation failed" },
    ]);
});

test("searches by title, number and level", async ({ page }) => {
  await createDeutschLernen();
  await storeFiles(
    ...deutschLernenStory("007-neue-geschichte", "Neue Geschichte"),
    ...deutschLernenStory("209-brezel", "Brezel"),
    ...deutschLernenStory("294-zwillinge", "Zwillinge"),
  );
  const all = ["Neue Geschichte", "Brezel", "Zwillinge"];
  await page.goto(storiesPage(deutschLernen.id));
  await expect(storyLinks(page)).toHaveText(all);

  await searchContent(page).fill("BREZ");
  await expect(storyLinks(page)).toHaveText(["Brezel"]);

  await searchContent(page).fill("294");
  await expect(storyLinks(page)).toHaveText(["Zwillinge"]);

  // Another "294" that appears shows that the search outlasts reading the folder again.
  await storeFiles(...deutschLernenStory("294-abfahrt", "Abfahrt"));
  await refreshCatalogue(page).click();
  await expect(storyLinks(page)).toHaveText(["Abfahrt", "Zwillinge"]);
  await expect(searchContent(page)).toHaveValue("294");
  await removeFolder(`${deutschLernen.collectionPath}294-abfahrt/`);
  await refreshCatalogue(page).click();
  await expect(storyLinks(page)).toHaveText(["Zwillinge"]);

  await searchContent(page).fill("a2");
  await expect(storyLinks(page)).toHaveText(all);

  await searchContent(page).fill("Gespenst");
  await expect(storyLinks(page)).toHaveCount(0);
  await expect(storyTable(page)).toBeVisible();

  await searchContent(page).clear();
  await expect(storyLinks(page)).toHaveText(all);
});

test("leads to the other pages", async ({ page }) => {
  await createOtherStories();
  const card = { sourceId: "other-stories" };
  await createVocabularyCard({ ...card, id: "haus-haz", word: "Haus", hungarian: "ház", readiness: "DRAFT" });
  await createVocabularyCard({ ...card, id: "baum-fa", word: "Baum", hungarian: "fa" });
  await page.goto(storiesPage("other-stories"));

  await contentLink(page, "Draft cards").click();

  await expect(page).toHaveTitle("Cards | Learn language");
  await expect(page).toHaveURL(/\/sources\/other-stories\/cards\?/);
  await expect
    .poll(() => tableColumns(page.getByRole("table", { name: "Cards", exact: true }), ["ID"]))
    .toEqual([{ ID: "haus-haz" }]);

  await page.goBack();
  await contentLink(page, "Study vocabulary").click();

  await expect(page).toHaveURL("/sources/other-stories/study");
  await expect(page).toHaveTitle("Study | Learn language");
  await expect(page.getByRole("heading", { name: "Ready to study?", exact: true })).toBeVisible();

  await page.goBack();
  await contentLink(page, "Sources").click();

  await expect(page).toHaveURL("/sources");
  await expect(page.getByRole("heading", { level: 1, name: "Sources", exact: true })).toBeVisible();
});

test("follows the folder without losing what was prepared", async ({ page }) => {
  const stories = [
    ...deutschLernenStory("007-neue-geschichte", "Neue Geschichte"),
    ...deutschLernenStory("209-brezel", "Brezel"),
    ...deutschLernenStory("294-zwillinge", "Zwillinge"),
  ];
  const { id, collectionPath } = deutschLernen;
  await createDeutschLernen();
  await storeFiles(...stories);
  await createPreparedStory({ collectionPath, folder: "209-brezel", title: "Brezel" });
  await rememberCalls([{ model: "gpt-5.5", task: "EXTRACTION" }]);
  await page.goto(storiesPage(id));
  await expect(storyLinks(page)).toHaveText(["Neue Geschichte", "Brezel", "Zwillinge"]);
  const address = (await storyLink(page, "Brezel").getAttribute("href"))!;

  await storeFiles(...deutschLernenStory("209-brezel", "Frische Brezel"));
  await removeFolder(`${collectionPath}294-zwillinge/`);
  await page.reload();

  await expect(storyLinks(page)).toHaveText(["Neue Geschichte", "Frische Brezel"]);
  await expect(storyLink(page, "Frische Brezel")).toHaveAttribute("href", address);

  await removeFolder(collectionPath);
  await page.reload();

  await expect(storyTable(page)).toBeVisible();
  await expect(storyLinks(page)).toHaveCount(0);
  await expect(discoveryFailed(page)).toHaveCount(0);

  await storeFiles(...stories);
  await page.reload();

  await expect(storyLinks(page)).toHaveText(["Neue Geschichte", "Brezel", "Zwillinge"]);

  await storyLink(page, "Brezel").click();

  await expect(storyWords(page).getByText("Haus", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(address);
  expect(await rememberedCalls()).toEqual([{ model: "gpt-5.5", type: "CHAT", task: "EXTRACTION" }]);
});

test("finds a new story when refreshing", async ({ page }) => {
  await createOtherStories();
  await storeGutesHaus();
  await page.goto(storiesPage("other-stories"));
  await expect(storyLinks(page)).toHaveText(["Ein gutes Haus"]);

  await storeFiles(...storyFiles("other-stories/210-zug/", storyText("Der Zug")));
  await refreshCatalogue(page).click();

  await expect(storyLinks(page)).toHaveText(["Ein gutes Haus", "Der Zug"]);
});

test("shows no saved list when the storage fails", async ({ page }) => {
  await createDeutschLernen();
  await storeFiles(...deutschLernenStory("209-brezel", "Brezel"));
  await page.goto(storiesPage(deutschLernen.id));
  await expect(storyLink(page, "Brezel")).toBeVisible();
  const address = (await storyLink(page, "Brezel").getAttribute("href"))!;

  await refuseStorageAccess();
  await restart("server");
  await page.reload();

  await expectDiscoveryFailed(page);

  await refuseStorageAccess(false);
  await page.goto(storiesPage(deutschLernen.id));

  await expect(storyLink(page, "Brezel")).toHaveAttribute("href", address);
});

test("a failed refresh shows no story", async ({ page }) => {
  await createOtherStories();
  await storeGutesHaus();
  await page.goto(storiesPage("other-stories"));
  await expect(storyLink(page, "Ein gutes Haus")).toBeVisible();

  await refuseStorageAccess();
  await refreshCatalogue(page).click();

  await expectDiscoveryFailed(page);
});

test("an incomplete story fails the whole list", async ({ page }) => {
  await createDeutschLernen();
  const [recording, text] = deutschLernenStory("209-brezel", "Brezel");
  await storeFiles(
    ...deutschLernenStory("007-neue-geschichte", "Neue Geschichte"),
    ...deutschLernenStory("294-zwillinge", "Zwillinge"),
    text,
  );

  await page.goto(storiesPage(deutschLernen.id));

  await expectDiscoveryFailed(page);
  await expect(failureNotification(page)).toContainText("The story folder 209-brezel needs audio.mp3");
  expect(await storedStories()).toEqual([]);

  await storeFiles(recording);
  await retry(page).click();

  await expect(storyLink(page, "Brezel")).toBeVisible();
  await expect(discoveryFailed(page)).toHaveCount(0);
});

test("a text without a title fails the whole list", async ({ page }) => {
  await createOtherStories();
  await storeFiles(...storyFiles("other-stories/209-brezel/", "\n\nWir sehen ein Haus."));

  await page.goto(storiesPage("other-stories"));

  await expectDiscoveryFailed(page);
});

test("a storage that does not answer fails", async ({ page }) => {
  await createOtherStories();
  await storeGutesHaus();
  await holdStorage();

  await page.goto(storiesPage("other-stories"));

  await expectDiscoveryFailed(page);
});

test("a PDF source has no stories", async ({ page }) => {
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: await pdfSaying("Wortliste") });

  const menu = await openActions(page, "Goethe A1");
  await expect(menu.getByRole("menuitem", { name: "Pages", exact: true })).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: "Stories", exact: true })).toHaveCount(0);

  await page.goto(storiesPage("goethe-a1"));

  await expectDiscoveryFailed(page);
});
