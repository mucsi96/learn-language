import type { Page } from "@playwright/test";
import { createCard, createSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";

const startButton = (page: Page) => page.getByRole("button", { name: "Start study session", exact: true });
const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });
const loadingCard = (page: Page) => page.getByRole("status", { name: "Loading card", exact: true });
const gradingButtons = (page: Page) => page.getByRole("button", { name: /^(Incorrect|Correct)$/ });
const day = 24 * 60 * 60 * 1000;

const ckadPrep = { id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" };

/** Adds a simple card to CKAD Prep, by default ready, new and due now. */
async function createCkadCard(
  card: { id: string; frontText: string; backText?: string } & Partial<Parameters<typeof createCard>[0]>,
): Promise<void> {
  await createCard({
    sourceId: "ckad-prep",
    readiness: "READY",
    backText: "The smallest deployable unit.",
    ...card,
  });
}

/** Opens the study page of `sourceId` and starts a study session. */
async function startStudying(page: Page, sourceId: string): Promise<void> {
  await page.goto(`/sources/${sourceId}/study`);
  await startButton(page).click();
}

test("shows the start button before a session", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });

  await page.goto("/sources/goethe-a1/study");

  await expect(page.getByRole("heading", { name: "Ready to study?", exact: true })).toBeVisible();
  await expect(page.getByText("Click start to begin your study session.", { exact: true })).toBeVisible();
  await expect(startButton(page)).toBeVisible();
});

test("the study page keeps its title after a reload", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await page.goto("/sources/goethe-a1/study");
  await expect(startButton(page)).toBeVisible();

  await page.reload();

  await expect(page).toHaveTitle("Study | Learn language");
  await expect(startButton(page)).toBeVisible();
});

test("shows a placeholder while the next card is fetched", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({ id: "ckad-pod", frontText: "What is a Pod?" });
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/study/next-card?*", async (route) => {
    await answering;
    await route.fallback();
  });

  await startStudying(page, "ckad-prep");

  await expect(loadingCard(page)).toBeVisible();
  await expect(flashcard(page)).toHaveCount(0);
  await expect(gradingButtons(page)).toHaveCount(0);

  answer();

  await expect(flashcard(page)).toContainText("What is a Pod?");
  await expect(loadingCard(page)).toHaveCount(0);
  await expect(gradingButtons(page)).toHaveCount(0);
});

test("shows the earliest due card first", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({ id: "ckad-pod", frontText: "What is a Pod?", due: new Date(Date.now() - 2 * day) });
  await createCkadCard({ id: "ckad-service", frontText: "What is a Service?", due: new Date(Date.now() - day) });

  await startStudying(page, "ckad-prep");

  await expect(flashcard(page)).toContainText("What is a Pod?");
  await expect(page.getByText("What is a Service?")).toHaveCount(0);
});

test("does not study drafts", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({
    id: "ckad-draft",
    readiness: "DRAFT",
    frontText: "What is a Deployment?",
    due: new Date(Date.now() - day),
  });

  await startStudying(page, "ckad-prep");

  await expect(page.getByText("All caught up!", { exact: true })).toBeVisible();
  await expect(page.getByText("What is a Deployment?")).toHaveCount(0);
});

test("starting with nothing due shows that all is caught up", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({
    id: "ckad-pod",
    frontText: "What is a Pod?",
    state: "REVIEW",
    reps: 3,
    lastReview: new Date(Date.now() - 3 * day),
    due: new Date(Date.now() + 5 * day),
  });

  await startStudying(page, "ckad-prep");

  await expect(page.getByText("All caught up!", { exact: true })).toBeVisible();
  await expect(flashcard(page)).toHaveCount(0);
});

test("a card without category and topic shows only its front", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({
    id: "ckad-pod",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
  });

  await startStudying(page, "ckad-prep");

  await expect(flashcard(page)).toHaveText("What is a Pod?");
  await expect(flashcard(page).getByRole("term")).toHaveCount(0);
  await expect(page.getByText(/Topic|Category/)).toHaveCount(0);
});

test("clicking a revealed card hides the answer", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({
    id: "ckad-pod",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
  });
  await startStudying(page, "ckad-prep");
  await expect(flashcard(page)).toContainText("What is a Pod?");
  await expect(page.getByText("The smallest deployable unit.")).toHaveCount(0);
  await flashcard(page).click();
  await expect(flashcard(page).getByText("The smallest deployable unit.", { exact: true })).toBeVisible();
  await expect(flashcard(page).getByRole("separator")).toBeVisible();

  await flashcard(page).click();

  await expect(flashcard(page).getByText("What is a Pod?", { exact: true })).toBeVisible();
  await expect(page.getByText("The smallest deployable unit.")).toHaveCount(0);
  await expect(flashcard(page).getByRole("separator")).toHaveCount(0);
  await expect(gradingButtons(page)).toHaveCount(0);
});

test("renders front and back as Markdown", async ({ page }) => {
  await createSource({ id: "ckad-study", name: "CKAD Study", languageLevel: "A1" });
  await createCard({
    id: "ckad-pods-1",
    sourceId: "ckad-study",
    readiness: "READY",
    frontText: "What is a **Pod**?",
    backText: "A Pod is the smallest deployable unit.\n\n- holds containers\n- shares network",
    topic: "Pods",
    category: "Workloads",
  });

  await startStudying(page, "ckad-study");

  await expect(flashcard(page).getByText("What is a Pod?", { exact: true })).toBeVisible();
  await expect(flashcard(page).getByRole("strong")).toHaveText("Pod");
  await expect(flashcard(page).getByRole("term")).toHaveText(["Category", "Topic"]);
  await expect(flashcard(page).getByRole("definition")).toHaveText(["Workloads", "Pods"]);
  await expect(page.getByText("holds containers")).toHaveCount(0);
  await expect(flashcard(page).getByRole("textbox")).toHaveCount(0);

  await flashcard(page).click();

  await expect(flashcard(page).getByText("A Pod is the smallest deployable unit.", { exact: true })).toBeVisible();
  await expect(flashcard(page).getByRole("list").getByRole("listitem")).toHaveText([
    "holds containers",
    "shares network",
  ]);
});

test("highlights code blocks", async ({ page }) => {
  await createSource({ id: "ckad-code", name: "CKAD Code", languageLevel: "A1" });
  await createCard({
    id: "ckad-code-1",
    sourceId: "ckad-code",
    readiness: "READY",
    frontText: "How do you read a pod name in TypeScript?",
    backText: "Like this:\n\n```typescript\nconst podName: string = pod.metadata.name;\n```",
    topic: "Pods",
  });
  await startStudying(page, "ckad-code");
  await expect(flashcard(page).getByText("How do you read a pod name in TypeScript?", { exact: true })).toBeVisible();

  await flashcard(page).click();

  const code = flashcard(page).getByRole("code").filter({ hasText: "pod.metadata.name" });
  await expect(code).toBeVisible();
  await expect(code).toHaveClass(/language-typescript/);
  await expect(code.getByText("const", { exact: true })).toHaveClass(/hljs-keyword/);
});
