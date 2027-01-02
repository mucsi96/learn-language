import type { Page } from "@playwright/test";
import { edges, expectNoSidewaysScrolling, expectWithinScreenWidth, tableColumns } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { addPdf, createBookSource, createPdfSource, createSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { confirmSelection, createGoetheA1, dragAround, expectAround, openPage9, selectedArea } from "../page-areas.ts";
import { createArbeitsblatt, createTwoPageArbeitsblatt, dropZone, picture } from "../page-images.ts";
import { pdfSaying, textbook } from "../pdf-making.ts";
import { documentChoice, nextPage, openPages, pageField, pageText } from "../source-pages.ts";
import { entry, placeholder, switcher, switchTo } from "../source-switcher.ts";
import { collectionHeading, createOtherStories, storeGutesHaus, storiesPage, storyLink } from "../stories.ts";
import { createWordTriageA1, dropHeading, sourceName, wordsPage } from "../word-triage.ts";

const heading = (page: Page, name: string) => page.getByRole("heading", { level: 1, name, exact: true });
const readinessFilter = (page: Page) => page.getByRole("combobox", { name: "Filter by readiness", exact: true });

/** Adds the PDF source "Goethe A2" with 29 pages, of which page 8 has the text "die Adresse". */
const createGoetheA2 = (lastVisitedPage: number | null = null) =>
  createPdfSource({
    id: "goethe-a2",
    name: "Goethe A2",
    pdf: pdfSaying(...Array.from({ length: 29 }, (_, index) => (index === 7 ? "die Adresse" : `A2, Seite ${index + 1}`))),
    lastVisitedPage,
  });

/** Holds back the lists of sources asked for from now on, until the returned function is called. */
async function holdBackSources(page: Page): Promise<() => void> {
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/sources", async (route) => {
    await answering;
    await route.fallback();
  });
  return answer;
}

test("the switcher names the source and stays while turning pages", async ({ page }) => {
  await createGoetheA1();
  await createGoetheA2();

  await page.goto("/sources/goethe-a1/pages/9");

  await expect(switcher(page, "Goethe A1")).toBeVisible();
  await expect(switcher(page, "Goethe A2")).toHaveCount(0);

  await nextPage(page).click();

  await expect(pageText(page, "Seite 10")).toBeVisible();
  await expect(switcher(page, "Goethe A1")).toBeVisible();
});

test("lists every source in identifier order", async ({ page }) => {
  await createPdfSource({ id: "goethe-b1", name: "Goethe B1", pdf: textbook(29) });
  await createGoetheA2();
  await createGoetheA1();

  await page.goto("/sources/goethe-a1/pages/9");
  await switcher(page, "Goethe A1").click();

  await expect(page.getByRole("menuitem")).toHaveText(["Goethe A1", "Goethe A2", "Goethe B1"]);
});

test("shows no due counts", async ({ page }) => {
  await createGoetheA1();
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  await createVocabularyCard({ id: "aber-de", word: "aber", hungarian: "de", state: "NEW", due: yesterday });
  await createVocabularyCard({ id: "achtung-figyelem", word: "Achtung", hungarian: "figyelem", state: "NEW", due: yesterday });

  await page.goto("/sources/goethe-a1/pages/9");
  await switcher(page, "Goethe A1").click();

  await expect(entry(page, "Goethe A1")).toHaveText("Goethe A1");
  await expect(entry(page, "Goethe A1").getByRole("listitem")).toHaveCount(0);
});

test("Escape closes the menu without changing the page", async ({ page }) => {
  await createGoetheA1();
  await createGoetheA2();
  await openPage9(page);
  const closings = [() => page.keyboard.press("Escape"), () => page.mouse.click(1000, 600)];

  for (const close of closings) {
    await switcher(page, "Goethe A1").click();
    await expect(entry(page, "Goethe A2")).toBeVisible();

    await close();

    await expect(entry(page, "Goethe A2")).toHaveCount(0);
    await expect(pageField(page)).toHaveValue("9");
    await expect(heading(page, "Goethe A1")).toBeVisible();
  }
});

test("opens another PDF source at its last visited page, and going back returns", async ({ page }) => {
  await createGoetheA1();
  await createGoetheA2(8);
  await page.goto("/sources/goethe-a1/pages/9");
  await expect(pageText(page, "die Abfahrt")).toBeVisible();
  let loads = 0;
  page.on("load", () => loads++);

  await switchTo(page, "Goethe A1", "Goethe A2");

  await expect(page).toHaveURL("/sources/goethe-a2/pages/8");
  await expect(pageText(page, "die Adresse")).toBeVisible();
  await expect(heading(page, "Goethe A2")).toBeVisible();
  await expect(pageField(page)).toHaveValue("8");
  await expect(switcher(page, "Goethe A2")).toBeVisible();
  await expect(switcher(page, "Goethe A1")).toHaveCount(0);

  await page.goBack();

  await expect(pageText(page, "die Abfahrt")).toBeVisible();
  await expect(switcher(page, "Goethe A1")).toBeVisible();
  expect(loads).toBe(0);
});

test("goes from a source of sentences to one of words", async ({ page }) => {
  await createPdfSource({ id: "speech-a1", name: "Speech A1", cardTypes: "SPEECH", pdf: textbook(29), startPage: 1 });
  await createGoetheA1();
  await openPages(page, "Speech A1");
  await expect(pageField(page)).toHaveValue("1");

  await switchTo(page, "Speech A1", "Goethe A1");

  await expect(page).toHaveURL("/sources/goethe-a1/pages/9");
  await expect(pageText(page, "die Abfahrt")).toBeVisible();
});

test("opens a source that was never opened at its start page", async ({ page }) => {
  await createGoetheA1();
  await createPdfSource({ id: "goethe-b1", name: "Goethe B1", pdf: textbook(104), startPage: 16 });
  await openPage9(page);

  await switchTo(page, "Goethe A1", "Goethe B1");

  await expect(heading(page, "Goethe B1")).toBeVisible();
  await expect(pageText(page, "Seite 16")).toBeVisible();
  await expect(pageField(page)).toHaveValue("16");
});

test("opens the JSON page of a JSON source", async ({ page }) => {
  await createGoetheA1();
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "B1" });
  await openPage9(page);

  await switchTo(page, "Goethe A1", "CKAD Prep");

  await expect(page).toHaveTitle("JSON / ckad-prep | Learn language");
  await expect(page.getByRole("button", { name: "Import JSON", exact: true })).toBeVisible();
});

test("opens the drafts of an e-book's source", async ({ page }) => {
  await createGoetheA1();
  await createBookSource({ id: "level-book", name: "Level Book" });
  const card = { sourceId: "level-book" };
  await createVocabularyCard({ ...card, id: "haus-haz", word: "Haus", hungarian: "ház", readiness: "DRAFT" });
  await createVocabularyCard({ ...card, id: "baum-fa", word: "Baum", hungarian: "fa" });
  await openPage9(page);

  await switchTo(page, "Goethe A1", "Level Book");

  await expect(page).toHaveTitle("Cards | Learn language");
  await expect
    .poll(() => tableColumns(page.getByRole("table", { name: "Cards", exact: true }), ["ID"]))
    .toEqual([{ ID: "haus-haz" }]);
  await readinessFilter(page).click();
  await expect(page.getByRole("option", { selected: true })).toHaveText(["DRAFT"]);
});

test("goes to an image collection and back", async ({ page }) => {
  await createGoetheA1();
  await createTwoPageArbeitsblatt(2);
  await page.goto("/sources/goethe-a1/pages/9");

  await switchTo(page, "Goethe A1", "Arbeitsblatt");

  await expect(page).toHaveURL("/sources/arbeitsblatt/pages/2");
  await expect(picture(page, "zwei.png")).toBeVisible();
  await expect(heading(page, "Arbeitsblatt")).toBeVisible();
  await expect(switcher(page, "Arbeitsblatt")).toBeVisible();

  await switchTo(page, "Arbeitsblatt", "Goethe A1");

  await expect(pageText(page, "die Abfahrt")).toBeVisible();
  await expect(pageField(page)).toHaveValue("9");
});

test("opens an image collection that was never opened at page 1", async ({ page }) => {
  await createGoetheA1();
  await createArbeitsblatt();
  await openPage9(page);

  await switchTo(page, "Goethe A1", "Arbeitsblatt");

  await expect(dropZone(page)).toBeVisible();
  await expect(pageField(page)).toHaveValue("1");
});

test("opens the Import Words page of a word triage source", async ({ page }) => {
  await createGoetheA1();
  await createWordTriageA1();
  await openPage9(page);

  await switchTo(page, "Goethe A1", "Word Triage A1");

  await expect(page).toHaveTitle("Word Triage | Learn language");
  await expect(page).toHaveURL(wordsPage("word-triage-a1"));
  await expect(sourceName(page, "Word Triage A1")).toBeVisible();
  await expect(dropHeading(page)).toBeVisible();
});

test("opens the Stories page of an audio collection", async ({ page }) => {
  await createGoetheA1();
  await createOtherStories();
  await storeGutesHaus();
  await openPage9(page);

  await switchTo(page, "Goethe A1", "Other stories");

  await expect(page).toHaveTitle("Source Content | Learn language");
  await expect(page).toHaveURL(storiesPage("other-stories"));
  await expect(collectionHeading(page, "Other stories")).toBeVisible();
  await expect(storyLink(page, "Ein gutes Haus")).toBeVisible();
});

test("switching back shows the page image shown last", async ({ page }) => {
  await createGoetheA1();
  await createTwoPageArbeitsblatt(1);
  await page.goto("/sources/arbeitsblatt/pages/1");
  await expect(picture(page, "eins.png")).toBeVisible();
  await expect(switcher(page, "Arbeitsblatt")).toBeVisible();
  // The way back is right at once, not only when the sources are read again.
  const answer = await holdBackSources(page);
  await nextPage(page).click();
  await expect(picture(page, "zwei.png")).toBeVisible();

  await switchTo(page, "Arbeitsblatt", "Goethe A1");
  await expect(pageText(page, "die Abfahrt")).toBeVisible();
  await switchTo(page, "Goethe A1", "Arbeitsblatt");

  await expect(picture(page, "zwei.png")).toBeVisible();
  await expect(pageField(page)).toHaveValue("2");
  answer();
});

test("switching back shows the page shown last", async ({ page }) => {
  await createGoetheA1();
  await createGoetheA2();
  await openPage9(page);
  await expect(switcher(page, "Goethe A1")).toBeVisible();
  // The way back is right at once, not only when the sources are read again.
  const answer = await holdBackSources(page);
  await nextPage(page).click();
  await expect(pageText(page, "Seite 10")).toBeVisible();

  await switchTo(page, "Goethe A1", "Goethe A2");
  await expect(pageText(page, "A2, Seite 1")).toBeVisible();
  await switchTo(page, "Goethe A2", "Goethe A1");

  await expect(pageText(page, "Seite 10")).toBeVisible();
  await expect(pageField(page)).toHaveValue("10");
  answer();
});

test("switching back shows the page shown last when the sources took longer than the page", async ({ page }) => {
  await createGoetheA1();
  await createGoetheA2();
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  // The first list still has page 9 as the last visited one, and arrives after page 11.
  await page.route(
    "**/api/sources",
    async (route) => {
      const response = await route.fetch();
      await answering;
      await route.fulfill({ response });
    },
    { times: 1 },
  );
  const firstList = page.waitForRequest("**/api/sources");
  await page.route("**/api/source-page?*", async (route) => {
    await firstList;
    await route.fallback();
  });

  await page.goto("/sources/goethe-a1/pages/11");
  await expect(pageText(page, "Seite 11")).toBeVisible();
  answer();
  await switchTo(page, "Goethe A1", "Goethe A2");
  await expect(pageText(page, "A2, Seite 1")).toBeVisible();
  await switchTo(page, "Goethe A2", "Goethe A1");

  await expect(pageText(page, "Seite 11")).toBeVisible();
});

test("switching back shows the PDF shown last", async ({ page }) => {
  await createPdfSource({ id: "kursbuch", name: "Kursbuch", fileName: "Teil 1.pdf", pdf: textbook(29) });
  await addPdf({ sourceId: "kursbuch", fileName: "Teil 2.pdf", pdf: pdfSaying("Teil 2, Seite 1", "Teil 2, Seite 2") });
  await createGoetheA1();
  await page.goto("/sources/kursbuch/pages/9");
  await expect(pageText(page, "Seite 9")).toBeVisible();
  await documentChoice(page).selectOption("Teil 2.pdf");
  await expect(pageText(page, "Teil 2, Seite 1")).toBeVisible();

  await switchTo(page, "Kursbuch", "Goethe A1");
  await expect(pageText(page, "die Abfahrt")).toBeVisible();
  await switchTo(page, "Goethe A1", "Kursbuch");

  await expect(pageText(page, "Teil 2, Seite 1")).toBeVisible();
  await expect(documentChoice(page)).toHaveValue("Teil 2.pdf");
});

test("selected areas stay with their source", async ({ page }) => {
  await createGoetheA1();
  await createGoetheA2(8);
  await openPage9(page);
  await dragAround(page, "aber");
  await expectAround(selectedArea(page, 1), [pageText(page, "aber")]);

  await switchTo(page, "Goethe A1", "Goethe A2");

  await expect(pageText(page, "die Adresse")).toBeVisible();
  await expect(page.getByRole("region", { name: /^Selected area/ })).toHaveCount(0);
  await expect(confirmSelection(page)).toHaveCount(0);

  await switchTo(page, "Goethe A2", "Goethe A1");

  await expect(pageText(page, "Seite 9")).toBeVisible();
  await expectAround(selectedArea(page, 1), [pageText(page, "aber")]);
});

test("choosing the source shown keeps its page", async ({ page }) => {
  await createGoetheA1();
  await page.goto("/sources/goethe-a1/pages/11");
  await expect(pageText(page, "Seite 11")).toBeVisible();

  await switchTo(page, "Goethe A1", "Goethe A1");

  await expect(entry(page, "Goethe A1")).toHaveCount(0);
  await expect(pageText(page, "Seite 11")).toBeVisible();
  await expect(pageField(page)).toHaveValue("11");
});

test("a placeholder stands in while the sources load", async ({ page }) => {
  await createGoetheA1();
  const answer = await holdBackSources(page);

  await page.goto("/sources/goethe-a1/pages/9");

  await expect(placeholder(page)).toBeVisible();
  await expect(switcher(page, "Goethe A1")).toHaveCount(0);
  const { left, top, bottom } = await edges(placeholder(page));

  answer();

  await expect(switcher(page, "Goethe A1")).toBeVisible();
  await expect(placeholder(page)).toHaveCount(0);
  expect(await edges(switcher(page, "Goethe A1"))).toMatchObject({ left, top, bottom });
});

test("leads from an unknown source to an existing one", async ({ page }) => {
  await createGoetheA1();
  await page.goto("/sources/no-such-source/pages/1");
  await expect(switcher(page, "Select source")).toBeVisible();

  await switchTo(page, "Select source", "Goethe A1");

  await expect(pageText(page, "Seite 9")).toBeVisible();
  await expect(switcher(page, "Goethe A1")).toBeVisible();
});

test("a long name fits a phone-sized screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const name = "Goethe-Zertifikat B1 Wortliste mit Beispielen";
  const id = "goethe-zertifikat-b1-wortliste-mit-beispielen";
  await createPdfSource({ id, name, pdf: textbook(29) });

  await page.goto(`/sources/${id}/pages/1`);

  await expect(pageText(page, "Seite 1")).toBeVisible();
  await expectWithinScreenWidth(page, [
    switcher(page, name),
    page.getByRole("link", { name: "Learn language", exact: true }),
    page.getByRole("button", { name: "Profile menu", exact: true }),
  ]);
  await expectNoSidewaysScrolling(page);

  await switcher(page, name).click();

  await expectWithinScreenWidth(page, [entry(page, name)]);
});
