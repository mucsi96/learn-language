import type { Locator, Page } from "@playwright/test";
import { edges, expectNoSidewaysScrolling, expectNoSidewaysScrollingIn, goWithinApp } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { createCard, createSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";

// Cards graded today come back before the learner's midnight, so the browser's
// day must have hours left: UTC, or twelve hours behind it late in the UTC day.
test.use({ timezoneId: new Date().getUTCHours() >= 23 ? "Etc/GMT+12" : "UTC" });

const hour = 60 * 60 * 1000;
const day = 24 * hour;

const startButton = (page: Page) => page.getByRole("button", { name: "Start study session", exact: true });
const continueButton = (page: Page) => page.getByRole("button", { name: "Continue study session", exact: true });
const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });
const correctButton = (page: Page) => page.getByRole("button", { name: "Correct", exact: true });
/** The field the answer is typed into. */
const answerField = (page: Page) => flashcard(page).getByRole("textbox", { name: "Your answer", exact: true });
/** The typed answer with its label, as shown after the reveal. */
const typedAnswer = (page: Page) => flashcard(page).getByRole("group", { name: "Your answer", exact: true });
/** The text of the typed answer alone. */
const typedText = (page: Page) => typedAnswer(page).getByRole("paragraph");
const expectedAnswer = (page: Page) => page.getByText("The smallest deployable unit.", { exact: true });

/** How a card in the review state has been learned so far. */
const inReview = {
  state: "REVIEW",
  stability: 10,
  difficulty: 5,
  reps: 3,
  lastReview: new Date(Date.now() - 10 * day),
};

/** Adds the source CKAD Typing with typing practice, holding only the card ckad-typing-pod, in review and due now. */
async function createCkadTyping(card: { frontText?: string; backText?: string } = {}): Promise<void> {
  await createSource({ id: "ckad-typing", name: "CKAD Typing", languageLevel: "A1", typingPractice: true });
  await createCard({
    id: "ckad-typing-pod",
    sourceId: "ckad-typing",
    readiness: "READY",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
    ...inReview,
    ...card,
  });
}

/** Opens the study page of `sourceId` and starts a study session. */
async function startStudying(page: Page, sourceId: string): Promise<void> {
  await page.goto(`/sources/${sourceId}/study`);
  await startButton(page).click();
}

/** Clicks into the field and types `text` on the keyboard. */
async function typeAnswer(page: Page, text: string): Promise<void> {
  await answerField(page).click();
  await page.keyboard.type(text);
}

/** Checks that `lower` starts below the end of `upper`. */
async function expectBelow(lower: Locator, upper: Locator): Promise<void> {
  expect((await edges(lower)).top).toBeGreaterThanOrEqual((await edges(upper)).bottom);
}

test("types the answer before revealing it", async ({ page }) => {
  await createCkadTyping({ frontText: "What is a **Pod**?" });

  await startStudying(page, "ckad-typing");

  const front = flashcard(page).getByText("What is a Pod?", { exact: true });
  await expect(front).toBeVisible();
  await expect(answerField(page)).toBeVisible();
  await expect(answerField(page)).toHaveValue("");
  await expectBelow(answerField(page), front);
  await expect(expectedAnswer(page)).toHaveCount(0);

  await answerField(page).click();

  await expect(answerField(page)).toBeFocused();
  await expect(expectedAnswer(page)).toHaveCount(0);

  await page.keyboard.type("The smallest unit in Kubernetes");
  await page.keyboard.press("Enter");

  await expect(expectedAnswer(page)).toBeVisible();
  await expect(typedText(page)).toHaveText("The smallest unit in Kubernetes");
  await expect(answerField(page)).toHaveCount(0);

  await correctButton(page).click();

  await expect(page.getByText("All caught up!", { exact: true })).toBeVisible();
});

test("only simple cards have the answer field", async ({ page }) => {
  await createSource({
    id: "mixed-deutsch",
    name: "Mixed Deutsch",
    languageLevel: "A1",
    cardTypes: "VOCABULARY,SIMPLE",
    typingPractice: true,
  });
  await createVocabularyCard({
    id: "haus-haz",
    sourceId: "mixed-deutsch",
    word: "Haus",
    hungarian: "ház",
    due: new Date(Date.now() - 2 * hour),
    ...inReview,
  });
  await createCard({
    id: "ckad-pod",
    sourceId: "mixed-deutsch",
    readiness: "READY",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
    due: new Date(Date.now() - hour),
    ...inReview,
  });

  await startStudying(page, "mixed-deutsch");

  await expect(flashcard(page)).toContainText("ház");
  await expect(answerField(page)).toHaveCount(0);

  await flashcard(page).click();
  await correctButton(page).click();

  await expect(flashcard(page)).toContainText("What is a Pod?");
  await expect(answerField(page)).toBeVisible();
});

test("turning typing practice off applies to a started session", async ({ page }) => {
  await createCkadTyping();
  await startStudying(page, "ckad-typing");
  await expect(answerField(page)).toBeVisible();
  // Leaving and returning within the app keeps what the app knows.
  await goWithinApp(page, "/sources");
  await page.getByRole("button", { name: "Actions for CKAD Typing", exact: true }).click();
  await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  const editDialog = page.getByRole("dialog", { name: "Edit Source", exact: true });
  await editDialog.getByRole("checkbox", { name: "Practice typing the answer" }).uncheck();
  await editDialog.getByRole("button", { name: "Update", exact: true }).click();
  await expect(editDialog).toHaveCount(0);
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/study/sessions/*/next-card?*", async (route) => {
    await answering;
    await route.fallback();
  });
  await page.goBack();
  await continueButton(page).click();

  // The card as it was before the change is not shown while it is fetched afresh.
  await expect(page.getByRole("status", { name: "Loading card", exact: true })).toBeVisible();
  await expect(flashcard(page)).toHaveCount(0);

  answer();

  await expect(flashcard(page)).toHaveText("What is a Pod?");
  await expect(answerField(page)).toHaveCount(0);
});

test("holding Enter in the answer field reveals only once", async ({ page }) => {
  await createCkadTyping();
  await startStudying(page, "ckad-typing");
  await typeAnswer(page, "A group of containers");

  await page.keyboard.down("Enter");
  await expect(expectedAnswer(page)).toBeVisible();
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");

  await expect(expectedAnswer(page)).toBeVisible();
  await expect(correctButton(page)).toBeVisible();
  await expect(typedText(page)).toHaveText("A group of containers");
});

test("clicking the card reveals it and keeps the typed answer", async ({ page }) => {
  await createCkadTyping();
  await startStudying(page, "ckad-typing");
  await typeAnswer(page, "A group of containers");

  await answerField(page).click();

  await expect(answerField(page)).toHaveValue("A group of containers");
  await expect(expectedAnswer(page)).toHaveCount(0);

  await flashcard(page).getByText("Your answer", { exact: true }).click();

  await expect(answerField(page)).toBeFocused();
  await expect(expectedAnswer(page)).toHaveCount(0);

  await flashcard(page).getByText("What is a Pod?", { exact: true }).click();

  await expect(expectedAnswer(page)).toBeVisible();
  await expect(typedText(page)).toHaveText("A group of containers");
});

test("spaces alone are no answer", async ({ page }) => {
  await createCkadTyping();
  await startStudying(page, "ckad-typing");
  await typeAnswer(page, "   ");
  await expect(answerField(page)).toHaveValue("   ");

  await page.keyboard.press("Enter");

  await expect(expectedAnswer(page)).toBeVisible();
  await expect(page.getByText("Your answer")).toHaveCount(0);
  await expect(answerField(page)).toHaveCount(0);
  await expect(typedAnswer(page)).toHaveCount(0);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("shows the answer exactly as typed", async ({ page }) => {
  await createCkadTyping({ frontText: "How do you list all pods?", backText: "Use kubectl." });
  await startStudying(page, "ckad-typing");
  await typeAnswer(page, "kubectl get pods  **-A**");

  await page.keyboard.press("Enter");

  const back = flashcard(page).getByText("Use kubectl.", { exact: true });
  await expect(back).toBeVisible();
  // `toHaveText` would take both spaces for one.
  await expect(typedText(page)).toHaveJSProperty("innerText", "kubectl get pods  **-A**");
  await expect(flashcard(page).getByRole("strong")).toHaveCount(0);
  await expectBelow(typedAnswer(page), flashcard(page).getByText("How do you list all pods?", { exact: true }));
  await expectBelow(back, typedAnswer(page));
});

test("a long typed answer wraps on a phone", async ({ page }) => {
  const command = "kubectl run busybox --image=busybox --rm -it --restart=Never -- wget -O- 192.0.2.10:80";
  await createCkadTyping({ frontText: "Run busybox", backText: "Use kubectl run." });
  await page.setViewportSize({ width: 390, height: 844 });
  await startStudying(page, "ckad-typing");
  await typeAnswer(page, command);

  await page.keyboard.press("Enter");

  await expect(typedText(page)).toHaveText(command);
  const lineHeight = await typedText(page).evaluate((text) => Number.parseFloat(getComputedStyle(text).lineHeight));
  const text = await edges(typedText(page));
  expect(text.bottom - text.top).toBeGreaterThanOrEqual(2 * lineHeight);
  const card = await edges(flashcard(page));
  expect(text.left).toBeGreaterThanOrEqual(card.left);
  expect(text.right).toBeLessThanOrEqual(card.right);
  expect(text.bottom).toBeLessThanOrEqual(card.bottom);
  await expectNoSidewaysScrolling(page);
  await expectNoSidewaysScrollingIn(flashcard(page));
});

/** The typeface, style, weight, size, line height and letter spacing of the text in `element`. */
async function typography(element: Locator) {
  return element.evaluate((element) => {
    const { fontFamily, fontStyle, fontWeight, fontSize, lineHeight, letterSpacing } = getComputedStyle(element);
    return { fontFamily, fontStyle, fontWeight, fontSize, lineHeight, letterSpacing };
  });
}

test("typed text looks like a code block", async ({ page }) => {
  await createSource({ id: "ckad-typing-font", name: "CKAD Typing Font", languageLevel: "A1", typingPractice: true });
  await createCard({
    id: "ckad-typing-font-pod",
    sourceId: "ckad-typing-font",
    readiness: "READY",
    frontText: "Explain this command:\n\n```sh\nkubectl get pods\n```",
    backText: "Lists the pods.",
  });

  await startStudying(page, "ckad-typing-font");

  const code = flashcard(page).getByRole("code").filter({ hasText: "kubectl get pods" });
  await expect(code).toBeVisible();
  expect(await typography(answerField(page))).toEqual(await typography(code));

  await typeAnswer(page, "Lists all pods");
  await page.keyboard.press("Enter");

  await expect(typedText(page)).toHaveText("Lists all pods");
  expect(await typography(typedText(page))).toEqual(await typography(code));
});
