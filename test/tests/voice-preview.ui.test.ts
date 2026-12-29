import type { Page } from "@playwright/test";
import { edges, textLines, themeColor } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { createCard, createSource, createVoices } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { testVoiceDe } from "../voices.ts";

const address = "/settings/voices";

const explanation = "No vocabulary cards with text available for preview";

const preview = (page: Page) => page.getByRole("region", { name: "Preview", exact: true });
/** What the preview shows in one language: "DE" or "HU". */
const part = (page: Page, label: "DE" | "HU") => preview(page).getByRole("group", { name: label, exact: true });
const wordHeading = (page: Page, word: string) => preview(page).getByRole("heading", { name: word, exact: true });
const position = (page: Page, text: string) => preview(page).getByText(text, { exact: true });
const moveButton = (page: Page, name: "Previous card" | "Next card") =>
  preview(page).getByRole("button", { name, exact: true });
const loadButton = (page: Page) => preview(page).getByRole("button", { name: "Load new cards", exact: true });
const placeholder = (page: Page) => preview(page).getByRole("status", { name: "Loading preview", exact: true });
const errorNotification = (page: Page) =>
  page
    .getByRole("region", { name: /^Notifications/ })
    .getByRole("listitem")
    .filter({ hasText: "An error occurred." });

/** Checks that the preview is at `place`, such as "1 / 2", with the card for the German `word`. */
async function expectCard(page: Page, place: string, word: string) {
  await expect(position(page, place)).toBeVisible();
  await expect(part(page, "DE").getByRole("heading")).toHaveText([word]);
}

/** The moment `days` days ago. */
const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

/** Holds back the preview's cards until the returned function is called. */
async function holdBackPreviewCards(page: Page): Promise<() => void> {
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/voices/preview-cards", async (route) => {
    await answering;
    await route.fallback();
  });
  return answer;
}

/** Makes loading the preview's cards fail with the reason "Service unavailable" until the returned function is called. */
async function refusePreviewCards(page: Page): Promise<() => Promise<void>> {
  const address = "**/api/voices/preview-cards";
  await page.route(address, (route) => route.fulfill({ status: 503, json: { error: "Service unavailable" } }));
  return () => page.unroute(address);
}

/** Grades the only card due in Goethe A1 as "Correct" on its study page. */
async function gradeDueCard(page: Page): Promise<void> {
  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session", exact: true }).click();
  await page.getByRole("region", { name: "Flashcard", exact: true }).click();
  await page.getByRole("button", { name: "Correct", exact: true }).click();
  await expect(page.getByText("All caught up!", { exact: true })).toBeVisible();
}

test.beforeEach(async () => {
  await createSource({
    id: "goethe-a1",
    name: "Goethe A1",
    languageLevel: "A1",
    cardTypes: "VOCABULARY,SIMPLE",
  });
});

test("shows a card beside the lists of voices", async ({ page }) => {
  await createVocabularyCard({
    id: "haus-haz",
    word: "Haus",
    hungarian: "ház",
    english: "house",
    examples: [{ german: "Das Haus ist groß.", hungarian: "A ház nagy.", chosen: true }],
  });
  await page.setViewportSize({ width: 1400, height: 900 });

  await page.goto(address);

  const emptyState = page.getByText("No voice configurations yet", { exact: true });
  await expect(emptyState).toBeVisible();
  const heading = page.getByRole("heading", { level: 2, name: "Preview", exact: true });
  await expect(heading).toBeVisible();
  const [headingEdges, emptyStateEdges] = [await edges(heading), await edges(emptyState)];
  expect(headingEdges.left).toBeGreaterThanOrEqual(emptyStateEdges.right);
  expect(headingEdges.top).toBeLessThan(emptyStateEdges.bottom);
  await expect(position(page, "1 / 1")).toBeVisible();
  await expect(wordHeading(page, "Haus")).toBeVisible();
  await expect(wordHeading(page, "ház")).toBeVisible();
  await expect(preview(page).getByText("Das Haus ist groß.", { exact: true })).toBeVisible();
});

test("shows the German and Hungarian texts of a card", async ({ page }) => {
  await createVocabularyCard({
    id: "haus-haz",
    word: "das Haus",
    wordType: "NOUN",
    gender: "NEUTER",
    forms: ["die Häuser", "des Hauses"],
    hungarian: "ház",
    english: "house",
    examples: [
      { german: "Wir kaufen ein Haus.", hungarian: "Házat veszünk." },
      { german: "Das Haus ist groß.", hungarian: "A ház nagy.", chosen: true },
    ],
  });

  await page.goto(address);

  await expect(wordHeading(page, "das Haus")).toHaveCSS("color", await themeColor(page, "--gender-neuter"));
  await expect(part(page, "DE").getByRole("heading")).toHaveText(["das Haus"]);
  expect(await textLines(part(page, "DE"))).toEqual([
    "DE",
    "das Haus",
    "Gender: Neuter",
    "die Häuser, des Hauses",
    "Das Haus ist groß.",
  ]);
  await expect(part(page, "HU").getByRole("heading")).toHaveText(["ház"]);
  expect(await textLines(part(page, "HU"))).toEqual(["HU", "ház", "A ház nagy."]);
  for (const text of ["house", "Wir kaufen ein Haus.", "Házat veszünk."]) {
    await expect(page.getByText(text)).toHaveCount(0);
  }
});

test("leaves out what a card does not have", async ({ page }) => {
  await createVocabularyCard({
    id: "nur-deutsch",
    word: "Haus",
    examples: [{ german: "Das Haus ist groß." }],
  });

  await page.goto(address);

  await expect(wordHeading(page, "Haus")).toHaveCSS("color", await themeColor(page, "--card-foreground"));
  await expect(part(page, "DE").getByRole("heading")).toHaveText(["Haus"]);
  expect(await textLines(part(page, "DE"))).toEqual(["DE", "Haus"]);
  expect(await textLines(part(page, "HU"))).toEqual(["HU"]);
});

test("cards that cannot be used take no place", async ({ page }) => {
  for (let number = 1; number <= 11; number++) {
    await createCard({
      id: `simple-${number}`,
      sourceId: "goethe-a1",
      readiness: "READY",
      frontText: "Question",
      backText: "Answer",
      lastReview: new Date(),
    });
  }
  await createVocabularyCard({ id: "blank-word", word: "   ", hungarian: "szóköz", lastReview: new Date() });
  await createVocabularyCard({ id: "no-word", hungarian: "semmi", lastReview: new Date() });
  await createVocabularyCard({ id: "haus-haz", word: "Haus", hungarian: "ház", lastReview: daysAgo(5) });

  await page.goto(address);

  await expect(position(page, "1 / 1")).toBeVisible();
  await expect(wordHeading(page, "Haus")).toBeVisible();
  await expect(wordHeading(page, "ház")).toBeVisible();
});

test("offers ten cards, recently reviewed first", async ({ page }) => {
  await createVocabularyCard({ id: "birne-korte", word: "Birne" });
  await createVocabularyCard({ id: "apfel-alma", word: "Apfel" });
  await createVocabularyCard({ id: "zitrone-citrom", word: "Zitrone" });
  // From the one reviewed longest ago, so that neither order of adding is the expected one.
  for (const days of [9, 8, 7, 6, 5, 4, 3, 2, 1]) {
    await createVocabularyCard({ id: `wort-${days}`, word: `Wort ${days}`, lastReview: daysAgo(days) });
  }

  await page.goto(address);

  await expectCard(page, "1 / 10", "Wort 1");
  for (const [place, word] of [
    ["2 / 10", "Wort 2"],
    ["3 / 10", "Wort 3"],
    ["4 / 10", "Wort 4"],
    ["5 / 10", "Wort 5"],
    ["6 / 10", "Wort 6"],
    ["7 / 10", "Wort 7"],
    ["8 / 10", "Wort 8"],
    ["9 / 10", "Wort 9"],
    ["10 / 10", "Apfel"],
  ]) {
    await moveButton(page, "Next card").click();
    await expectCard(page, place, word);
  }
});

test("offers cards of every source and readiness", async ({ page }) => {
  await createSource({ id: "goethe-a2", name: "Goethe A2", languageLevel: "A2", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "d-pferd", word: "Pferd", sourceId: "goethe-a2", readiness: "KNOWN" });
  await createVocabularyCard({ id: "c-maus", word: "Maus", sourceId: "goethe-a2", readiness: "READY" });
  await createVocabularyCard({ id: "b-katze", word: "Katze", sourceId: "goethe-a1", readiness: "IN_REVIEW" });
  await createVocabularyCard({ id: "a-hund", word: "Hund", sourceId: "goethe-a1", readiness: "DRAFT" });

  await page.goto(address);

  await expectCard(page, "1 / 4", "Hund");
  await moveButton(page, "Next card").click();
  await expectCard(page, "2 / 4", "Katze");
  await moveButton(page, "Next card").click();
  await expectCard(page, "3 / 4", "Maus");
  await moveButton(page, "Next card").click();
  await expectCard(page, "4 / 4", "Pferd");
});

test("moves between the cards in a circle", async ({ page }) => {
  await createVocabularyCard({ id: "test-card-1", word: "Haus", english: "house" });
  await createVocabularyCard({ id: "test-card-2", word: "Auto", english: "car" });

  await page.goto(address);

  await expectCard(page, "1 / 2", "Haus");
  await moveButton(page, "Next card").click();
  await expectCard(page, "2 / 2", "Auto");
  await moveButton(page, "Previous card").click();
  await expectCard(page, "1 / 2", "Haus");
  await moveButton(page, "Previous card").click();
  await expectCard(page, "2 / 2", "Auto");
  await moveButton(page, "Next card").click();
  await expectCard(page, "1 / 2", "Haus");
});

test("loading new cards puts a card reviewed meanwhile first", async ({ context, page }) => {
  const reviewed = { state: "REVIEW", reps: 4, stability: 10, difficulty: 5 };
  await createVocabularyCard({
    id: "test-card-1",
    word: "Haus",
    ...reviewed,
    lastReview: daysAgo(1),
    due: daysAgo(-5),
  });
  await createVocabularyCard({
    id: "test-card-2",
    word: "Auto",
    hungarian: "autó",
    ...reviewed,
    lastReview: daysAgo(2),
    due: daysAgo(1),
  });
  await page.goto(address);
  await expectCard(page, "1 / 2", "Haus");
  await moveButton(page, "Next card").click();
  await expectCard(page, "2 / 2", "Auto");

  await gradeDueCard(await context.newPage());
  await expectCard(page, "2 / 2", "Auto");
  await loadButton(page).click();

  await expectCard(page, "1 / 2", "Auto");
  await moveButton(page, "Next card").click();
  await expectCard(page, "2 / 2", "Haus");
});

test("loading again with nothing new shows the same card", async ({ page }) => {
  await createVocabularyCard({ id: "haus-haz", word: "Haus" });
  await page.goto(address);
  await expectCard(page, "1 / 1", "Haus");

  await loadButton(page).hover();
  await expect(page.getByText("Load new cards", { exact: true })).toBeVisible();
  const answered = page.waitForResponse("**/api/voices/preview-cards");
  await loadButton(page).click();
  await (await answered).finished();

  await expectCard(page, "1 / 1", "Haus");
});

test("explains why there is nothing to preview", async ({ page }) => {
  await createVoices([{ voiceId: testVoiceDe.id, model: "eleven_v4" }]);
  await createCard({
    id: "simple",
    sourceId: "goethe-a1",
    readiness: "READY",
    frontText: "Question",
    backText: "Answer",
  });

  await page.goto(address);

  await expect(preview(page).getByText(explanation, { exact: true })).toBeVisible();
  await expect(position(page, "0 / 0")).toBeVisible();
  await expect(moveButton(page, "Next card")).toBeDisabled();
  await expect(moveButton(page, "Previous card")).toBeDisabled();
  await expect(loadButton(page)).toBeEnabled();
});

test("a placeholder stands in while the cards load", async ({ page }) => {
  await createVoices([{ voiceId: testVoiceDe.id, displayName: "German Voice" }]);
  await createVocabularyCard({ id: "haus-haz", word: "Haus" });
  const answer = await holdBackPreviewCards(page);

  await page.goto(address);

  await expect(page.getByRole("cell", { name: "German Voice", exact: true })).toBeVisible();
  await expect(placeholder(page)).toBeVisible();
  await expect(page.getByText(explanation, { exact: true })).toHaveCount(0);

  answer();

  await expect(wordHeading(page, "Haus")).toBeVisible();
  await expect(placeholder(page)).toHaveCount(0);
});

test("reports that loading the cards failed and tries again", async ({ page }) => {
  await createVoices([{ voiceId: testVoiceDe.id, displayName: "German Voice" }]);
  await createVocabularyCard({ id: "haus-haz", word: "Haus" });
  const answerAgain = await refusePreviewCards(page);

  await page.goto(address);

  await expect(errorNotification(page)).toHaveText(/An error occurred\.\s*Service unavailable/);
  await expect(page.getByRole("cell", { name: "German Voice", exact: true })).toBeVisible();
  await expect(placeholder(page)).toHaveCount(0);
  await expect(page.getByText(explanation, { exact: true })).toHaveCount(0);

  await answerAgain();
  await loadButton(page).click();

  await expectCard(page, "1 / 1", "Haus");
});

test("shows no outdated card when loading new cards failed", async ({ page }) => {
  await createVocabularyCard({ id: "haus-haz", word: "Haus" });
  await page.goto(address);
  await expectCard(page, "1 / 1", "Haus");
  await refusePreviewCards(page);

  await loadButton(page).click();

  await expect(errorNotification(page)).toHaveText(/An error occurred\.\s*Service unavailable/);
  await expect(wordHeading(page, "Haus")).toHaveCount(0);
  await expect(position(page, "1 / 1")).toHaveCount(0);
  await expect(page.getByText(explanation, { exact: true })).toHaveCount(0);
});
