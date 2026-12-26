import type { Page } from "@playwright/test";
import { cardIds, createCard, createLearningPartner, createSource, getSource, learningPartners } from "../db.ts";
import { expect, test } from "../fixtures.ts";

const description =
  "Add learning partners who study with you. Assign a partner to a source to study together - cards will alternate between you and your partner.";

test("opening the Learning Partners page by its address shows its title, heading and description", async ({
  page,
}) => {
  await page.goto("/settings/learning-partners");

  await expect(heading(page)).toBeVisible();
  await expect(page).toHaveTitle("Learning Partners | Learn language");
  await expect(page.getByText(description, { exact: true })).toBeVisible();
});

test("three placeholder rows stand in while the partners load", async ({ page }) => {
  await createLearningPartner("Alice");
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/learning-partners", async (route) => {
    await answering;
    await route.fallback();
  });

  await page.goto("/settings/learning-partners");

  await expect(placeholders(page).getByRole("listitem")).toHaveCount(3);
  await expect(page.getByText("Alice", { exact: true })).toHaveCount(0);
  await expect(emptyState(page)).toHaveCount(0);

  answer();

  await expect(partnerList(page).getByText("Alice", { exact: true })).toBeVisible();
  await expect(placeholders(page)).toHaveCount(0);
});

test("shows the empty state without learning partners", async ({ page }) => {
  await page.goto("/settings/learning-partners");

  await expect(heading(page)).toBeVisible();
  await expect(emptyState(page)).toBeVisible();
  await expect(page.getByText("Add a partner to study together", { exact: true })).toBeVisible();
  await expect(partnerList(page)).toHaveCount(0);
});

test("adds a learning partner", async ({ page }) => {
  await page.goto("/settings/learning-partners");
  await expect(emptyState(page)).toBeVisible();

  await nameField(page).fill("Alice");
  await addButton(page).click();

  await expect(partnerList(page).getByRole("listitem")).toHaveText(["Alice"]);
  await expect(emptyState(page)).toHaveCount(0);
  await expect.poll(() => partnerNames()).toEqual(["Alice"]);
});

test("adds several learning partners", async ({ page }) => {
  await page.goto("/settings/learning-partners");

  await nameField(page).fill("Alice");
  await addButton(page).click();
  await expect(partnerList(page).getByText("Alice", { exact: true })).toBeVisible();

  await nameField(page).fill("Bob");
  await addButton(page).click();

  await expect(partnerList(page).getByText("Bob", { exact: true })).toBeVisible();
  await expect(partnerList(page).getByRole("listitem")).toHaveText(["Alice", "Bob"]);
  await expect.poll(() => partnerNames()).toEqual(["Alice", "Bob"]);
});

test("Enter adds the trimmed name and empties the field", async ({ page }) => {
  await page.goto("/settings/learning-partners");

  await nameField(page).fill("  Bob  ");
  await nameField(page).press("Enter");

  await expect(partnerList(page).getByRole("listitem")).toHaveText(["Bob"]);
  await expect(nameField(page)).toHaveValue("");
  await expect.poll(() => partnerNames()).toEqual(["Bob"]);
});

test("Add is enabled only with a name", async ({ page }) => {
  await page.goto("/settings/learning-partners");

  await expect(addButton(page)).toBeDisabled();

  await nameField(page).fill("   ");
  await expect(addButton(page)).toBeDisabled();

  await nameField(page).fill("Alice");
  await expect(addButton(page)).toBeEnabled();
});

test("lists partners in the order they were added", async ({ page }) => {
  await createLearningPartner("Bob");
  await createLearningPartner("Alice");

  await page.goto("/settings/learning-partners");

  await expect(partnerList(page).getByRole("listitem")).toHaveText(["Bob", "Alice"]);
  await expect(deleteButton(page, "Bob")).toBeVisible();
  await expect(deleteButton(page, "Alice")).toBeVisible();
  await expect(emptyState(page)).toHaveCount(0);
});

test("deletes a learning partner after confirmation", async ({ page }) => {
  await createLearningPartner("Alice");

  await page.goto("/settings/learning-partners");
  await expect(partnerList(page).getByText("Alice", { exact: true })).toBeVisible();

  await deleteButton(page, "Alice").click();

  const dialog = confirmation(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('Delete learning partner "Alice"?', { exact: true })).toBeVisible();

  await dialog.getByRole("button", { name: "Yes", exact: true }).click();

  await expect(emptyState(page)).toBeVisible();
  await expect(page.getByText("Alice", { exact: true })).toHaveCount(0);
  await expect.poll(() => learningPartners()).toEqual([]);
});

test("answering No keeps the partner", async ({ page }) => {
  await createLearningPartner("Alice");
  await page.goto("/settings/learning-partners");

  await deleteButton(page, "Alice").click();
  await confirmation(page).getByRole("button", { name: "No", exact: true }).click();

  await expect(confirmation(page)).toHaveCount(0);
  await expect(partnerList(page).getByText("Alice", { exact: true })).toBeVisible();
  expect(await partnerNames()).toEqual(["Alice"]);
});

test("deleting a partner leaves their sources without a partner", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createSource({
    id: "goethe-a1",
    name: "Goethe A1",
    languageLevel: "A1",
    cardTypes: "VOCABULARY",
    learningPartnerId: alice,
  });
  await createCard({
    id: "lernen-tanulni",
    sourceId: "goethe-a1",
    readiness: "READY",
    type: "VOCABULARY",
    data: { word: "lernen", wordType: "VERB", translation: { hu: "tanulni" }, examples: [] },
  });
  await page.goto("/settings/learning-partners");

  await deleteButton(page, "Alice").click();
  await confirmation(page).getByRole("button", { name: "Yes", exact: true }).click();

  await expect(emptyState(page)).toBeVisible();
  await expect.poll(async () => (await getSource("goethe-a1"))?.learningPartnerId).toBeNull();
  expect(await cardIds("goethe-a1")).toEqual(["lernen-tanulni"]);

  await page.goto("/sources");
  await page.getByRole("button", { name: "Actions for Goethe A1", exact: true }).click();
  await page.getByRole("menu").getByRole("menuitem", { name: "Edit", exact: true }).click();
  const editDialog = page.getByRole("dialog", { name: "Edit Source", exact: true });
  await expect(editDialog.getByRole("textbox", { name: "Name" })).toHaveValue("Goethe A1");

  await expect(editDialog.getByRole("combobox", { name: "Learning Partner", exact: true })).not.toContainText("Alice");
});

async function partnerNames(): Promise<string[]> {
  return (await learningPartners()).map((partner) => partner.name);
}

function heading(page: Page) {
  return page.getByRole("heading", { level: 1, name: "Learning Partners", exact: true });
}

function placeholders(page: Page) {
  return page.getByRole("list", { name: "Loading learning partners", exact: true });
}

function partnerList(page: Page) {
  return page.getByRole("list", { name: "Learning partners", exact: true });
}

function emptyState(page: Page) {
  return page.getByText("No learning partners yet", { exact: true });
}

function nameField(page: Page) {
  return page.getByRole("textbox", { name: "Partner name", exact: true });
}

function addButton(page: Page) {
  return page.getByRole("button", { name: "Add", exact: true });
}

function deleteButton(page: Page, name: string) {
  return partnerList(page).getByRole("button", { name: `Delete ${name}`, exact: true });
}

function confirmation(page: Page) {
  return page.getByRole("dialog", { name: "Confirmation", exact: true });
}
