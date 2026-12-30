import type { Page } from "@playwright/test";
import { answerSpeech, offerVoices } from "../ai.ts";
import { edges, expectNoSidewaysScrolling, themeColor, timeZoneWhereItIs } from "../app.ts";
import {
  closeDialog,
  createBothVoices,
  createReviewed,
  createWithAudio,
  expectSuccess,
  generateAudio,
} from "../audio-making.ts";
import { createVocabularyCard } from "../cards.ts";
import {
  createBookSource,
  createCard,
  createSource,
  createSourceGroup,
  createStudySession,
  setReadiness,
  type CardRow,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { createTodaySession } from "../study.ts";
import { accountVoices } from "../voices.ts";

// Ten in the morning in the browser: yesterday and tomorrow at this hour are
// whole days away from today, whatever the hour in UTC.
const { timezoneId, utcOffsetHours } = timeZoneWhereItIs(10);
test.use({ timezoneId });

const minute = 60 * 1000;
const hour = 60 * minute;
const day = 24 * hour;
const yesterday = () => new Date(Date.now() - day);
const tomorrow = () => new Date(Date.now() + day);

/** `days` days after today (negative for earlier days) at `hours`:`minutes` in the browser's time zone. */
function localTime(days: number, hours: number, minutes = 0): Date {
  const local = new Date(Date.now() + utcOffsetHours * hour);
  const utcClock = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + days, hours, minutes);
  return new Date(utcClock - utcOffsetHours * hour);
}

const goethe = { id: "goethe", name: "Goethe" };
const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" };
const goetheA2 = { id: "goethe-a2", name: "Goethe A2", languageLevel: "A2" };
const goetheB1 = { id: "goethe-b1", name: "Goethe B1", languageLevel: "B1" };

/** Adds a simple card to Goethe A1, by default ready, new and due now. */
async function createGoetheCard(card: { id: string } & Partial<CardRow>): Promise<void> {
  await createCard({
    sourceId: "goethe-a1",
    readiness: "READY",
    frontText: card.id,
    backText: card.id,
    ...card,
  });
}

const welcome = (page: Page) => page.getByRole("heading", { level: 1, name: "Welcome to Learn Language", exact: true });
const selectSource = (page: Page) => page.getByText("Select a source to start learning:", { exact: true });
const loading = (page: Page) => page.getByRole("status", { name: "Loading study overview", exact: true });
const sourceList = (page: Page) => page.getByRole("list", { name: "Sources", exact: true });
const tileHeadings = (page: Page) => sourceList(page).getByRole("heading", { level: 2 });
/** The tile of the source named `name`, a link named after it. */
const tile = (page: Page, name: string) => sourceList(page).getByRole("link", { name, exact: true });
/** The tile's count labelled with the learning state `state`. */
const count = (page: Page, source: string, state: string) =>
  tile(page, source).getByRole("listitem", { name: state, exact: true });
/** The tiles of one source group, or of the sources without one. */
const section = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const sectionTileHeadings = (page: Page, name: string) => section(page, name).getByRole("heading", { level: 3 });
const sectionTile = (page: Page, name: string, source: string) =>
  section(page, name).getByRole("link", { name: source, exact: true });
/** The group headings, or the tiles' own headings while no source is grouped. */
const secondLevelHeadings = (page: Page) => page.getByRole("main").getByRole("heading", { level: 2 });
const groupHeading = (page: Page, name: string) => page.getByRole("heading", { level: 2, name, exact: true });

test("welcomes the learner", async ({ page }) => {
  await page.goto("/");

  await expect(welcome(page)).toBeVisible();
  await expect(selectSource(page)).toBeVisible();
});

test("shows only the welcome without sources", async ({ page }) => {
  await page.goto("/");

  await expect(welcome(page)).toBeVisible();
  await expect(selectSource(page)).toBeVisible();
  await expect(tileHeadings(page)).toHaveCount(0);
});

test("shows a loading indicator while the overview loads", async ({ page }) => {
  await createSource(goetheA1);
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/study/due-counts?*", async (route) => {
    await answering;
    await route.fallback();
  });

  await page.goto("/");

  await expect(loading(page)).toBeVisible();
  await expect(welcome(page)).toHaveCount(0);
  await expect(tileHeadings(page)).toHaveCount(0);

  answer();

  await expect(welcome(page)).toBeVisible();
  await expect(loading(page)).toHaveCount(0);
  await expect(tile(page, "Goethe A1")).toBeVisible();
});

test("lists every source as a tile", async ({ page }) => {
  await createSource(goetheA1);
  await createSource(goetheA2);
  await createSource(goetheB1);

  await page.goto("/");

  for (const name of ["Goethe A1", "Goethe A2", "Goethe B1"]) {
    await expect(tile(page, name)).toHaveCount(1);
    await expect(tile(page, name)).toBeVisible();
  }
  await expect(tileHeadings(page)).toHaveText(["Goethe A1", "Goethe A2", "Goethe B1"]);
  const tops = await Promise.all(
    ["Goethe A1", "Goethe A2", "Goethe B1"].map(async (name) => (await tile(page, name).boundingBox())!.y),
  );
  expect(tops[0]).toBeLessThanOrEqual(tops[1]);
  expect(tops[1]).toBeLessThanOrEqual(tops[2]);
});

test("orders the tiles by source identifier", async ({ page }) => {
  await createSource({ id: "zahlen-und-farben", name: "Zahlen und Farben", languageLevel: "A1" });
  await createSource({ id: "alltag-deutsch", name: "Alltag Deutsch", languageLevel: "A1" });
  await createSource({ id: "beruf", name: "Beruf", languageLevel: "A1" });

  await page.goto("/");

  await expect(tileHeadings(page)).toHaveText(["Alltag Deutsch", "Beruf", "Zahlen und Farben"]);
});

test("shows a section per source group", async ({ page }) => {
  await createSourceGroup(goethe);
  await createSource({ ...goetheA1, groupId: "goethe" });
  await createSource({ ...goetheA2, groupId: "goethe" });
  await createSource(goetheB1);

  await page.goto("/");

  await expect(groupHeading(page, "Goethe")).toBeVisible();
  await expect(sectionTileHeadings(page, "Goethe sources")).toHaveText(["Goethe A1", "Goethe A2"]);
  await expect(section(page, "Goethe sources").getByRole("link")).toHaveCount(2);
  for (const name of ["Goethe A1", "Goethe A2"]) {
    await expect(sectionTile(page, "Goethe sources", name)).toBeVisible();
  }
});

test("shows ungrouped sources in a section below the groups", async ({ page }) => {
  await createSourceGroup(goethe);
  await createSource({ ...goetheA1, groupId: "goethe" });
  await createSource(goetheA2);
  await createSource(goetheB1);

  await page.goto("/");

  await expect(sectionTileHeadings(page, "Ungrouped sources")).toHaveText(["Goethe A2", "Goethe B1"]);
  await expect(section(page, "Ungrouped sources").getByRole("link")).toHaveCount(2);
  await expect(groupHeading(page, "Ungrouped")).toBeVisible();
  const goetheSection = await edges(section(page, "Goethe sources"));
  const ungrouped = await edges(groupHeading(page, "Ungrouped"));
  expect(ungrouped.top).toBeGreaterThanOrEqual(goetheSection.bottom);
});

test("orders the group sections by name with Ungrouped last", async ({ page }) => {
  await createSourceGroup({ id: "zertifikat", name: "Zertifikat" });
  await createSourceGroup({ id: "menschen", name: "Menschen" });
  await createSourceGroup({ id: "deutsch-aktuell", name: "deutsch aktuell" });
  await createSourceGroup({ id: "leer", name: "Leer" });
  await createSource({ id: "alltag", name: "Alltag", languageLevel: "A1", groupId: "zertifikat" });
  await createSource({ id: "beruf", name: "Beruf", languageLevel: "A1", groupId: "menschen" });
  await createSource({ id: "chor", name: "Chor", languageLevel: "A1", groupId: "deutsch-aktuell" });
  await createSource({ id: "dialoge", name: "Dialoge", languageLevel: "A1" });

  await page.goto("/");

  // The whole list, so the group "Leer" without a source has no heading.
  await expect(secondLevelHeadings(page)).toHaveText(["deutsch aktuell", "Menschen", "Zertifikat", "Ungrouped"]);
});

test("shows no Ungrouped section when every source is grouped", async ({ page }) => {
  await createSourceGroup(goethe);
  await createSource({ ...goetheA1, groupId: "goethe" });

  await page.goto("/");

  await expect(sectionTile(page, "Goethe sources", "Goethe A1")).toBeVisible();
  await expect(secondLevelHeadings(page)).toHaveText(["Goethe"]);
  await expect(section(page, "Ungrouped sources")).toHaveCount(0);
});

test("grouped tiles fit a phone screen", async ({ page }) => {
  const name = "Goethe-Zertifikat Prüfungsvorbereitung und Wortschatz";
  await page.setViewportSize({ width: 390, height: 844 });
  await createSourceGroup({ id: "goethe-zertifikat", name });
  await createSource({ ...goetheA1, groupId: "goethe-zertifikat" });
  await createSource(goetheB1);

  await page.goto("/");

  await expect(secondLevelHeadings(page)).toHaveText([name, "Ungrouped"]);
  await expectNoSidewaysScrolling(page);
  for (const shown of [
    groupHeading(page, name),
    sectionTile(page, `${name} sources`, "Goethe A1"),
    groupHeading(page, "Ungrouped"),
    sectionTile(page, "Ungrouped sources", "Goethe B1"),
  ]) {
    await expect(shown).toBeInViewport({ ratio: 1 });
  }
});

test("shows no group headings when no source is grouped", async ({ page }) => {
  await createSourceGroup({ id: "menschen", name: "Menschen" });
  await createSource(goetheA1);
  await createSource(goetheA2);
  await createSource(goetheB1);

  await page.goto("/");

  // The whole list, so neither "Ungrouped" nor "Menschen" is a heading.
  await expect(secondLevelHeadings(page)).toHaveText(["Goethe A1", "Goethe A2", "Goethe B1"]);
  for (const name of ["Goethe A1", "Goethe A2", "Goethe B1"]) {
    await expect(tile(page, name).getByRole("heading", { name, exact: true })).toBeVisible();
  }
});

test("counts the due cards by learning state", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({ id: "new-1", state: "NEW", due: yesterday() });
  await createGoetheCard({ id: "new-2", state: "NEW", due: yesterday() });
  await createGoetheCard({ id: "review-1", state: "REVIEW", due: yesterday() });
  await createGoetheCard({ id: "review-2", state: "REVIEW", due: yesterday() });
  await createGoetheCard({ id: "learning-1", state: "LEARNING", due: tomorrow() });
  await createGoetheCard({ id: "relearning-1", state: "RELEARNING", due: tomorrow() });

  await page.goto("/");

  await expect(count(page, "Goethe A1", "New")).toHaveText("2");
  await expect(count(page, "Goethe A1", "Review")).toHaveText("2");
  await expect(count(page, "Goethe A1", "Learning")).toHaveCount(0);
  await expect(count(page, "Goethe A1", "Relearning")).toHaveCount(0);
});

test("shows the counts in the order of the learning states, coloured", async ({ page }) => {
  await createSource(goetheA1);
  const due = yesterday().getTime();
  await createGoetheCard({ id: "relearning-1", state: "RELEARNING", due: new Date(due) });
  await createGoetheCard({ id: "review-1", state: "REVIEW", due: new Date(due + 1000) });
  await createGoetheCard({ id: "learning-1", state: "LEARNING", due: new Date(due + 2000) });
  await createGoetheCard({ id: "new-1", state: "NEW", due: new Date(due + 3000) });

  await page.goto("/");

  const counts = tile(page, "Goethe A1").getByRole("list", { name: "Due cards", exact: true }).getByRole("listitem");
  await expect(counts).toHaveCount(4);
  const expected = [
    { name: "New", color: "--primary" },
    { name: "Learning", color: "--success" },
    { name: "Review", color: "--warn" },
    { name: "Relearning", color: "--destructive" },
  ];
  const colors = await Promise.all(expected.map(({ color }) => themeColor(page, color)));
  // Blue, green, amber and red are four different colours.
  expect(new Set(colors).size).toBe(4);
  for (const [index, { name }] of expected.entries()) {
    await expect(counts.nth(index)).toHaveAccessibleName(name);
    await expect(counts.nth(index)).toHaveText("1");
    await expect(counts.nth(index)).toHaveCSS("background-color", colors[index]);
  }
  const lefts = await Promise.all(expected.map(async (_, index) => (await counts.nth(index).boundingBox())!.x));
  expect(lefts).toEqual([...lefts].sort((a, b) => a - b));
});

test("counts cards due later today but not tomorrow", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({ id: "new-1", state: "NEW", due: localTime(0, 23, 59) });
  await createGoetheCard({ id: "review-1", state: "REVIEW", due: localTime(1, 0, 1) });

  await page.goto("/");

  await expect(count(page, "Goethe A1", "New")).toHaveText("1");
  await expect(count(page, "Goethe A1", "Review")).toHaveCount(0);
});

test("does not count cards waiting in review", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({ id: "waiting", readiness: "IN_REVIEW", state: "NEW", due: yesterday() });
  await createGoetheCard({ id: "ready", state: "NEW", due: yesterday() });

  await page.goto("/");

  await expect(count(page, "Goethe A1", "New")).toHaveText("1");
});

test("does not count drafts", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({ id: "draft-1", readiness: "DRAFT", state: "NEW", due: yesterday() });
  await createGoetheCard({ id: "draft-2", readiness: "DRAFT", state: "NEW", due: yesterday() });
  await createGoetheCard({ id: "ready", state: "NEW", due: yesterday() });

  await page.goto("/");

  await expect(count(page, "Goethe A1", "New")).toHaveText("1");
});

/** Adds `total` ready Goethe A1 cards in `state`, the first due at `due` and each one second after the one before. */
async function createGoetheCards(prefix: string, total: number, state: string, due: Date): Promise<void> {
  for (let index = 0; index < total; index++) {
    await createGoetheCard({
      id: `${prefix}-${String(index).padStart(2, "0")}`,
      state,
      due: new Date(due.getTime() + index * 1000),
    });
  }
}

test("counts at most the card limit", async ({ page }) => {
  await createSource({ ...goetheA1, cardLimit: 50, newCardLimit: 50 });
  await createGoetheCards("new", 60, "NEW", yesterday());

  await page.goto("/");

  await expect(count(page, "Goethe A1", "New")).toHaveText("50");
  await expect(tile(page, "Goethe A1").getByRole("listitem")).toHaveCount(1);
});

test("the card limit applies across learning states", async ({ page }) => {
  await createSource({ ...goetheA1, cardLimit: 50, newCardLimit: 50 });
  const due = yesterday().getTime();
  await createGoetheCards("a-new", 20, "NEW", new Date(due));
  await createGoetheCards("b-learning", 15, "LEARNING", new Date(due + 20_000));
  await createGoetheCards("c-review", 10, "REVIEW", new Date(due + 35_000));
  await createGoetheCards("d-relearning", 25, "RELEARNING", new Date(due + 45_000));

  await page.goto("/");

  await expect(count(page, "Goethe A1", "New")).toHaveText("20");
  await expect(count(page, "Goethe A1", "Learning")).toHaveText("15");
  await expect(count(page, "Goethe A1", "Review")).toHaveText("10");
  await expect(count(page, "Goethe A1", "Relearning")).toHaveText("5");
});

test("the new-card limit caps the new cards", async ({ page }) => {
  await createSource({ ...goetheA1, cardLimit: 50, newCardLimit: 10 });
  await createGoetheCards("new", 30, "NEW", new Date(Date.now() - 2 * day));
  await createGoetheCards("review", 5, "REVIEW", yesterday());

  await page.goto("/");

  await expect(count(page, "Goethe A1", "New")).toHaveText("10");
  await expect(count(page, "Goethe A1", "Review")).toHaveText("5");
});

test("the card limit takes the earliest due cards first", async ({ page }) => {
  await createSource({ ...goetheA1, cardLimit: 50, newCardLimit: 50 });
  await createGoetheCards("review", 45, "REVIEW", new Date(Date.now() - 2 * day));
  await createGoetheCards("new", 10, "NEW", yesterday());

  await page.goto("/");

  await expect(count(page, "Goethe A1", "Review")).toHaveText("45");
  await expect(count(page, "Goethe A1", "New")).toHaveText("5");
});

test("counts every due card of a source without limits", async ({ page }) => {
  await createBookSource({ id: "level-book", name: "Level Book" });
  for (let index = 0; index < 60; index++) {
    await createVocabularyCard({
      id: `wort${index}`,
      sourceId: "level-book",
      word: `wort${index}`,
      hungarian: `szó${index}`,
      due: yesterday(),
    });
  }

  await page.goto("/");

  await expect(count(page, "Level Book", "New")).toHaveText("60");
  await expect(tile(page, "Level Book").getByRole("listitem")).toHaveCount(1);
});

const readyToStudy = (page: Page) => page.getByRole("heading", { name: "Ready to study?", exact: true });
const startButton = (page: Page) => page.getByRole("button", { name: "Start study session", exact: true });
const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });
const gradingButtons = (page: Page) => page.getByRole("button", { name: /^(Incorrect|Correct)$/ });
const correctButton = (page: Page) => page.getByRole("button", { name: "Correct", exact: true });
const cardActions = (page: Page) => page.getByRole("button", { name: "Card actions", exact: true });
const skipCard = (page: Page) => page.getByRole("menuitem", { name: "Skip Card", exact: true });

/** Reveals the shown card, whose front is `frontText`, and grades it Correct. */
async function gradeCorrect(page: Page, frontText: string): Promise<void> {
  await expect(flashcard(page)).toContainText(frontText);
  await flashcard(page).click();
  await correctButton(page).click();
  // The buttons stay until the grading is saved and the next card is asked for.
  await expect(gradingButtons(page)).toHaveCount(0);
}

/** Reveals the shown card, whose front is `frontText`, and skips it from "Card actions". */
async function skip(page: Page, frontText: string): Promise<void> {
  await expect(flashcard(page)).toContainText(frontText);
  await flashcard(page).click();
  await cardActions(page).click();
  await skipCard(page).click();
  // The menu stays until the skip is saved and the next card is asked for.
  await expect(cardActions(page)).toHaveCount(0);
}

test("a tile with due cards opens the study page", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({ id: "new-1", state: "NEW", due: yesterday() });
  await page.goto("/");

  await tile(page, "Goethe A1").click();

  await expect(page).toHaveURL("/sources/goethe-a1/study");
  await expect(readyToStudy(page)).toBeVisible();
  await expect(startButton(page)).toBeVisible();
});

test("a grouped source is studied from its tile", async ({ page }) => {
  await createSourceGroup(goethe);
  await createSource({ ...goetheA1, groupId: "goethe" });
  await createGoetheCard({ id: "new-1", state: "NEW", due: yesterday() });
  await page.goto("/");
  const goetheA1Tile = sectionTile(page, "Goethe sources", "Goethe A1");
  await expect(goetheA1Tile.getByRole("listitem", { name: "New", exact: true })).toHaveText("1");

  await goetheA1Tile.click();

  await expect(page).toHaveURL("/sources/goethe-a1/study");
  await expect(readyToStudy(page)).toBeVisible();
});

test("a tile with nothing due is dimmed and cannot be opened", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({ id: "new-1", state: "NEW", due: yesterday() });
  await createSource(goetheB1);
  await createCard({
    id: "review-1",
    sourceId: "goethe-b1",
    readiness: "READY",
    frontText: "review-1",
    backText: "review-1",
    state: "REVIEW",
    due: new Date(Date.now() + 5 * day),
  });

  await page.goto("/");

  const goetheB1Tile = tile(page, "Goethe B1");
  await expect(goetheB1Tile).toBeVisible();
  await expect(goetheB1Tile).toHaveCSS("opacity", "0.5");
  await expect(goetheB1Tile.getByRole("listitem")).toHaveCount(0);
  await expect(goetheB1Tile).toBeDisabled();
  await expect(goetheB1Tile).not.toHaveAttribute("href");
  await goetheB1Tile.focus();
  await expect(goetheB1Tile).not.toBeFocused();
  const goetheA1Tile = tile(page, "Goethe A1");
  await expect(goetheA1Tile).toBeEnabled();
  await expect(goetheA1Tile).toHaveAttribute("href", "/sources/goethe-a1/study");

  // A disabled link takes no click of its own, so the click is forced onto it.
  await goetheB1Tile.click({ force: true });

  await expect(page).toHaveURL("/");
  await expect(welcome(page)).toBeVisible();
  await expect(goetheB1Tile).toBeVisible();
});

test("counts are current when returning home after studying", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({ id: "bleiben-maradni", frontText: "maradni", backText: "bleiben", state: "NEW", due: yesterday() });
  await createGoetheCard({
    id: "warten-varni",
    frontText: "várni",
    backText: "warten",
    state: "NEW",
    due: new Date(yesterday().getTime() + 1000),
  });
  await page.goto("/");
  await expect(count(page, "Goethe A1", "New")).toHaveText("2");

  await tile(page, "Goethe A1").click();
  await startButton(page).click();
  await gradeCorrect(page, "maradni");
  // "várni" is due before "maradni" comes back, so it is set aside to show "maradni" again.
  await skip(page, "várni");
  await gradeCorrect(page, "maradni");
  await expect(flashcard(page)).toContainText("várni");
  await page.getByRole("link", { name: "Learn language", exact: true }).click();

  await expect(welcome(page)).toBeVisible();
  await expect(count(page, "Goethe A1", "New")).toHaveText("1");
  await expect(tile(page, "Goethe A1").getByRole("listitem")).toHaveCount(1);
});

test("counts today's session of one source without changing another's", async ({ page }) => {
  await createSource(goetheA1);
  await createSource(goetheA2);
  for (const id of ["a1-new-1", "a1-new-2", "a1-new-3"]) {
    await createGoetheCard({ id, state: "NEW", due: yesterday() });
  }
  await createStudySession({
    id: "a1-today",
    sourceId: "goethe-a1",
    createdAt: new Date(),
    cardIds: ["a1-new-1", "a1-new-2", "a1-new-3"],
  });
  for (const [id, state] of [
    ["a2-new-1", "NEW"],
    ["a2-new-2", "NEW"],
    ["a2-review-1", "REVIEW"],
  ]) {
    await createCard({ id, sourceId: "goethe-a2", readiness: "READY", frontText: id, backText: id, state, due: yesterday() });
  }

  await page.goto("/");

  await expect(count(page, "Goethe A1", "New")).toHaveText("3");
  await expect(tile(page, "Goethe A1").getByRole("listitem")).toHaveCount(1);
  await expect(count(page, "Goethe A2", "New")).toHaveText("2");
  await expect(count(page, "Goethe A2", "Review")).toHaveText("1");
  await expect(tile(page, "Goethe A2").getByRole("listitem")).toHaveCount(2);
});

test("counts a graded session card under its new state", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({ id: "bleiben-maradni", frontText: "maradni", backText: "bleiben", state: "NEW", due: yesterday() });
  await createGoetheCard({
    id: "warten-varni",
    frontText: "várni",
    backText: "warten",
    state: "NEW",
    due: new Date(yesterday().getTime() + 1000),
  });
  await page.goto("/sources/goethe-a1/study");
  await startButton(page).click();
  await gradeCorrect(page, "maradni");
  await expect(flashcard(page)).toContainText("várni");

  await page.goto("/");

  await expect(count(page, "Goethe A1", "New")).toHaveText("1");
  await expect(count(page, "Goethe A1", "Learning")).toHaveText("1");
  await expect(tile(page, "Goethe A1").getByRole("listitem")).toHaveCount(2);
});

test("does not count a card made ready after the session started", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({ id: "bleiben-maradni", frontText: "maradni", backText: "bleiben", state: "NEW", due: yesterday() });
  await createGoetheCard({
    id: "warten-varni",
    frontText: "várni",
    backText: "warten",
    readiness: "DRAFT",
    state: "NEW",
    due: yesterday(),
  });
  await createStudySession({ id: "today", sourceId: "goethe-a1", createdAt: new Date(), cardIds: ["bleiben-maradni"] });

  await setReadiness("warten-varni", "READY");
  await page.goto("/");

  await expect(count(page, "Goethe A1", "New")).toHaveText("1");
  await expect(tile(page, "Goethe A1").getByRole("listitem")).toHaveCount(1);
});

test("counts a card that joined the session", async ({ page }) => {
  await offerVoices(accountVoices);
  await answerSpeech();
  await createBothVoices();
  await createSource({ ...goetheA1, cardTypes: "VOCABULARY", cardLimit: 50, newCardLimit: 50 });
  await createWithAudio({ id: "lesen", word: "lesen", hungarian: "olvasni", state: "NEW", due: yesterday() });
  await createReviewed({ id: "verstehen", word: "verstehen", hungarian: "érteni", state: "NEW", due: yesterday() });
  await createTodaySession("goethe-a1", ["lesen"]);

  await generateAudio(page, 1);
  await expectSuccess(page, 1);
  await closeDialog(page);
  await page.getByRole("link", { name: "Learn language", exact: true }).click();

  await expect(count(page, "Goethe A1", "New")).toHaveText("2");
  await expect(tile(page, "Goethe A1").getByRole("listitem")).toHaveCount(1);
});

test("ignores a session of an earlier day", async ({ page }) => {
  await createSource(goetheA1);
  const twoDaysAgo = new Date(Date.now() - 2 * day);
  await createGoetheCard({ id: "new-1", state: "NEW", due: twoDaysAgo });
  await createGoetheCard({ id: "new-2", state: "NEW", due: twoDaysAgo });
  await createStudySession({ id: "yesterday", sourceId: "goethe-a1", createdAt: yesterday(), cardIds: ["new-1"] });

  await page.goto("/");

  await expect(count(page, "Goethe A1", "New")).toHaveText("2");
  await expect(tile(page, "Goethe A1").getByRole("listitem")).toHaveCount(1);
});
