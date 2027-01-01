import type { Page } from "@playwright/test";
import { createGrammarCard } from "../cards.ts";
import { createGrammarTopic, createSource, getCard, grammarTopics } from "../db.ts";
import { expect, test } from "../fixtures.ts";

const address = "/settings/grammar-topics";
const description =
  "Maintain the list of grammar topics. When creating grammar cards in bulk, you pick one of these topics so cards can later be grouped or filtered by topic.";

test("opening the Grammar Topics page by its address shows its title, heading and description", async ({ page }) => {
  await page.goto(address);

  await expect(heading(page)).toBeVisible();
  await expect(page).toHaveTitle("Grammar Topics | Learn language");
  await expect(page.getByText(description, { exact: true })).toBeVisible();

  await page.reload();

  await expect(heading(page)).toBeVisible();
});

test("three placeholder rows stand in while the topics load", async ({ page }) => {
  await createGrammarTopic("Akkusativ");
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/grammar-topics", async (route) => {
    await answering;
    await route.fallback();
  });

  await page.goto(address);

  await expect(placeholders(page).getByRole("listitem")).toHaveCount(3);
  await expect(page.getByText("Akkusativ", { exact: true })).toHaveCount(0);
  await expect(emptyState(page)).toHaveCount(0);

  answer();

  await expect(topicList(page).getByText("Akkusativ", { exact: true })).toBeVisible();
  await expect(placeholders(page)).toHaveCount(0);
});

test("shows the empty state without grammar topics", async ({ page }) => {
  await page.goto(address);

  await expect(heading(page)).toBeVisible();
  await expect(emptyState(page)).toBeVisible();
  await expect(page.getByText("Add a topic to group your grammar cards", { exact: true })).toBeVisible();
  await expect(topicList(page)).toHaveCount(0);
});

test("lists topics by name regardless of case and umlauts, each with its two buttons", async ({ page }) => {
  for (const name of ["Pronomen", "Präsens", "dativ", "Akkusativ"]) {
    await createGrammarTopic(name);
  }

  await page.goto(address);

  await expect(topicEntries(page)).toHaveText(["Akkusativ", "dativ", "Präsens", "Pronomen"]);
  for (const name of ["Akkusativ", "dativ", "Präsens", "Pronomen"]) {
    const buttons = topicEntries(page).filter({ hasText: name }).getByRole("button");
    await expect(buttons).toHaveCount(2);
    await expect(buttons.first()).toHaveAccessibleName(`Edit ${name}`);
    await expect(buttons.last()).toHaveAccessibleName(`Delete ${name}`);
  }
  await expect(emptyState(page)).toHaveCount(0);
});

test("pointing at the buttons explains them", async ({ page }) => {
  await createGrammarTopic("Akkusativ");
  await page.goto(address);

  await editButton(page, "Akkusativ").hover();

  await expect(page.getByText("Edit topic", { exact: true })).toBeVisible();

  await deleteButton(page, "Akkusativ").hover();

  await expect(page.getByText("Delete topic", { exact: true })).toBeVisible();
});

test("adds a grammar topic, then another one", async ({ page }) => {
  await page.goto(address);
  await expect(emptyState(page)).toBeVisible();
  await expect(nameField(page)).toHaveAttribute("placeholder", "Enter topic name");
  await expect(addButton(page)).toHaveText("Add");

  await addTopic(page, "Akkusativ");

  await expect(topicEntries(page)).toHaveText(["Akkusativ"]);
  await expect(emptyState(page)).toHaveCount(0);
  await expect(nameField(page)).toHaveValue("");
  expect(await grammarTopics()).toEqual(["Akkusativ"]);

  await addTopic(page, "Dativ");

  await expect(topicEntries(page)).toHaveText(["Akkusativ", "Dativ"]);
  expect(await grammarTopics()).toEqual(["Akkusativ", "Dativ"]);
});

test("Enter adds the trimmed name and empties the field", async ({ page }) => {
  await page.goto(address);

  await nameField(page).fill("  Dativ  ");
  await nameField(page).press("Enter");

  await expect(topicEntries(page)).toHaveText(["Dativ"]);
  await expect(nameField(page)).toHaveValue("");
  expect(await grammarTopics()).toEqual(["Dativ"]);
});

test("Add topic is enabled only with a name", async ({ page }) => {
  await page.goto(address);

  await expect(addButton(page)).toBeDisabled();

  await nameField(page).fill("   ");
  await expect(addButton(page)).toBeDisabled();

  await nameField(page).fill("Akkusativ");
  await expect(addButton(page)).toBeEnabled();
});

test("Add topic is disabled while a topic is being added", async ({ page }) => {
  let add = () => {};
  const adding = new Promise<void>((resolve) => (add = resolve));
  await page.route("**/api/grammar-topics", async (route) => {
    if (route.request().method() === "POST") {
      await adding;
    }
    await route.fallback();
  });
  await page.goto(address);

  await addTopic(page, "Akkusativ");

  await expect(addButton(page)).toBeDisabled();
  // The field keeps the name meanwhile, so the button is not disabled for want of one.
  await expect(nameField(page)).toHaveValue("Akkusativ");
  await expect(nameField(page)).not.toBeEditable();
  await nameField(page).press("Enter");

  add();

  await expect(topicEntries(page)).toHaveText(["Akkusativ"]);
  await expect(nameField(page)).toHaveValue("");
  await nameField(page).fill("Dativ");
  await expect(addButton(page)).toBeEnabled();
  expect(await grammarTopics()).toEqual(["Akkusativ"]);
});

test("Enter with a blank name adds nothing", async ({ page }) => {
  await page.goto(address);
  await expect(emptyState(page)).toBeVisible();

  await nameField(page).fill("   ");
  await nameField(page).press("Enter");

  await expect(emptyState(page)).toBeVisible();
  await expect(errors(page)).toHaveCount(0);
  expect(await grammarTopics()).toEqual([]);
});

test("the same name cannot be added twice", async ({ page }) => {
  await createGrammarTopic("Akkusativ");
  await page.goto(address);

  await addTopic(page, " Akkusativ ");

  await expect(errors(page)).toHaveText(/^An error occurred\.\s*Grammar topic already exists: Akkusativ$/);
  expect(await grammarTopics()).toEqual(["Akkusativ"]);
});

test("names differing in case are different topics", async ({ page }) => {
  await createGrammarTopic("Akkusativ");
  await page.goto(address);

  await addTopic(page, "akkusativ");

  await expect(topicEntries(page)).toHaveCount(2);
  expect(await grammarTopics()).toEqual(["Akkusativ", "akkusativ"]);
});

test("a failed addition keeps the name for another try", async ({ page }) => {
  let additions = 0;
  await page.route("**/api/grammar-topics", async (route) => {
    if (route.request().method() !== "POST" || ++additions > 1) {
      return route.fallback();
    }
    await route.fulfill({ status: 503, json: { error: "Service unavailable" } });
  });
  await page.goto(address);

  await addTopic(page, "Akkusativ");

  await expect(errors(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(nameField(page)).toHaveValue("Akkusativ");
  await expect(addButton(page)).toBeEnabled();
  await expect(emptyState(page)).toBeVisible();

  await addButton(page).click();

  await expect(topicEntries(page)).toHaveText(["Akkusativ"]);
  await expect(nameField(page)).toHaveValue("");
});

test("renames a grammar topic", async ({ page }) => {
  await createGrammarTopic("Akkusativ");
  await page.goto(address);
  await expect(topicEntries(page)).toHaveText(["Akkusativ"]);

  await editButton(page, "Akkusativ").click();

  await expect(editDialog(page)).toBeVisible();
  await expect(newName(page)).toHaveValue("Akkusativ");

  await newName(page).fill("Dativ");
  await saveButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect(topicEntries(page)).toHaveText(["Dativ"]);
  await expect(page.getByText("Akkusativ", { exact: true })).toHaveCount(0);
  expect(await grammarTopics()).toEqual(["Dativ"]);
});

test("Enter saves the trimmed name and moves the topic to its place", async ({ page }) => {
  await createGrammarTopic("Akkusativ");
  await createGrammarTopic("Dativ");
  await page.goto(address);

  await editButton(page, "Akkusativ").click();
  await newName(page).fill("  Genitiv  ");
  await newName(page).press("Enter");

  await expect(editDialog(page)).toHaveCount(0);
  await expect(topicEntries(page)).toHaveText(["Dativ", "Genitiv"]);
  expect(await grammarTopics()).toEqual(["Genitiv", "Dativ"]);
});

test("Cancel or Escape keeps the name", async ({ page }) => {
  await createGrammarTopic("Akkusativ");
  await page.goto(address);

  await editButton(page, "Akkusativ").click();
  await newName(page).fill("Dativ");
  await editDialog(page).getByRole("button", { name: "Cancel", exact: true }).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect(topicEntries(page)).toHaveText(["Akkusativ"]);

  await editButton(page, "Akkusativ").click();
  await expect(newName(page)).toHaveValue("Akkusativ");
  await newName(page).fill("Dativ");
  await newName(page).press("Escape");

  await expect(editDialog(page)).toHaveCount(0);
  await expect(topicEntries(page)).toHaveText(["Akkusativ"]);
  expect(await grammarTopics()).toEqual(["Akkusativ"]);
});

test("Save is enabled only with a new name", async ({ page }) => {
  await createGrammarTopic("Akkusativ");
  await page.goto(address);

  await editButton(page, "Akkusativ").click();
  await expect(saveButton(page)).toBeDisabled();

  for (const name of ["   ", " Akkusativ "]) {
    await newName(page).fill(name);
    await expect(saveButton(page)).toBeDisabled();
    await newName(page).press("Enter");
    await expect(newName(page)).toHaveValue(name);
  }
  await expect(editDialog(page)).toBeVisible();

  await newName(page).fill("Dativ");
  await expect(saveButton(page)).toBeEnabled();
});

test("no topic can be edited while a new name is being saved", async ({ page }) => {
  await createGrammarTopic("Akkusativ");
  await createGrammarTopic("Dativ");
  let save = () => {};
  const saving = new Promise<void>((resolve) => (save = resolve));
  await page.route("**/api/grammar-topics/*", async (route) => {
    await saving;
    await route.fallback();
  });
  await page.goto(address);

  await renameTopic(page, "Akkusativ", "Genitiv");

  await expect(editDialog(page)).toHaveCount(0);
  await expect(editButton(page, "Akkusativ")).toBeDisabled();
  // Disabled, it still takes the keyboard focus back from the dialog.
  await expect(editButton(page, "Akkusativ")).toBeFocused();
  await expect(editButton(page, "Dativ")).toBeDisabled();
  await editButton(page, "Dativ").click({ force: true });
  await editButton(page, "Dativ").press("Enter");
  await expect(editDialog(page)).toHaveCount(0);

  save();

  await expect(topicEntries(page)).toHaveText(["Dativ", "Genitiv"]);
  await expect(editButton(page, "Dativ")).toBeEnabled();
  await expect(editButton(page, "Genitiv")).toBeEnabled();
});

test("a failed rename keeps the name", async ({ page }) => {
  await createGrammarTopic("Akkusativ");
  await page.route("**/api/grammar-topics/*", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );
  await page.goto(address);

  await renameTopic(page, "Akkusativ", "Dativ");

  await expect(errors(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(topicEntries(page)).toHaveText(["Akkusativ"]);
  await expect(editButton(page, "Akkusativ")).toBeEnabled();
});

test("a topic cannot take the name of another", async ({ page }) => {
  await createGrammarTopic("Akkusativ");
  await createGrammarTopic("Dativ");
  await page.goto(address);

  await renameTopic(page, "Akkusativ", "Dativ");

  await expect(errors(page)).toHaveText(/^An error occurred\.\s*Grammar topic already exists: Dativ$/);
  await expect(topicEntries(page)).toHaveText(["Akkusativ", "Dativ"]);
  expect(await grammarTopics()).toEqual(["Akkusativ", "Dativ"]);
});

test("a topic that another tab deleted cannot be renamed", async ({ page: firstTab, context }) => {
  await createGrammarTopic("Akkusativ");
  await createGrammarTopic("Dativ");
  const secondTab = await context.newPage();
  for (const tab of [firstTab, secondTab]) {
    await tab.goto(address);
    await expect(topicEntries(tab)).toHaveText(["Akkusativ", "Dativ"]);
  }
  await deleteButton(firstTab, "Akkusativ").click();
  await answer(firstTab, "Yes");
  await expect(topicEntries(firstTab)).toHaveText(["Dativ"]);
  await expect(topicEntries(secondTab)).toHaveText(["Akkusativ", "Dativ"]);

  await renameTopic(secondTab, "Akkusativ", "Genitiv");

  await expect(errors(secondTab)).toHaveText(/^An error occurred\.\s*Grammar topic not found/);
  await expect(topicEntries(secondTab)).toHaveText(["Dativ"]);
  expect(await grammarTopics()).toEqual(["Dativ"]);
});

test("renaming and deleting a topic leave its cards unchanged", async ({ page }) => {
  await createGrammarTopic("Präsens");
  await createSource({ id: "grammar-a1", name: "Grammar A1", languageLevel: "A1", cardTypes: "GRAMMAR" });
  await createGrammarCard({
    id: "grammar-topic-card",
    grammarTopic: "Präsens",
    german: "Ich [gehe] nach Hause.",
    hungarian: "Hazamegyek.",
  });
  const card = await getCard("grammar-topic-card");
  await page.goto(address);

  await renameTopic(page, "Präsens", "Gegenwart");

  await expect(topicEntries(page)).toHaveText(["Gegenwart"]);
  expect(card?.data).toMatchObject({ grammarTopic: "Präsens" });
  expect(await getCard("grammar-topic-card")).toEqual(card);

  await deleteButton(page, "Gegenwart").click();
  await answer(page, "Yes");

  await expect(emptyState(page)).toBeVisible();

  await page.goto("/sources/grammar-a1/study");
  await page.getByRole("button", { name: "Start study session", exact: true }).click();

  await expect(
    page
      .getByRole("region", { name: "Flashcard", exact: true })
      .getByRole("group", { name: "Grammar topic", exact: true })
      .getByRole("definition"),
  ).toHaveText("Präsens");
});

test("deletes a grammar topic after confirmation", async ({ page }) => {
  await createGrammarTopic("Akkusativ");
  await page.goto(address);
  await expect(topicEntries(page)).toHaveText(["Akkusativ"]);

  await deleteButton(page, "Akkusativ").click();

  await expect(confirmation(page)).toBeVisible();
  await expect(confirmation(page).getByText('Delete grammar topic "Akkusativ"?', { exact: true })).toBeVisible();

  await answer(page, "Yes");

  await expect(confirmation(page)).toHaveCount(0);
  await expect(emptyState(page)).toBeVisible();
  await expect(page.getByText("Akkusativ", { exact: true })).toHaveCount(0);
  expect(await grammarTopics()).toEqual([]);
});

test("deletes only the chosen topic", async ({ page }) => {
  await createGrammarTopic("Akkusativ");
  await createGrammarTopic("Dativ");
  await page.goto(address);

  await deleteButton(page, "Akkusativ").click();
  await answer(page, "Yes");

  await expect(topicEntries(page)).toHaveText(["Dativ"]);
  expect(await grammarTopics()).toEqual(["Dativ"]);
});

test("answering No or pressing Escape keeps the topic", async ({ page }) => {
  await createGrammarTopic("Akkusativ");
  await page.goto(address);

  await deleteButton(page, "Akkusativ").click();
  await answer(page, "No");

  await expect(confirmation(page)).toHaveCount(0);
  await expect(topicEntries(page)).toHaveText(["Akkusativ"]);

  await deleteButton(page, "Akkusativ").click();
  await expect(confirmation(page)).toBeVisible();
  await page.keyboard.press("Escape");

  await expect(confirmation(page)).toHaveCount(0);
  await expect(topicEntries(page)).toHaveText(["Akkusativ"]);
  expect(await grammarTopics()).toEqual(["Akkusativ"]);
});

test("deleting a topic that another tab already deleted shows no error", async ({ page: firstTab, context }) => {
  await createGrammarTopic("Akkusativ");
  await createGrammarTopic("Dativ");
  const secondTab = await context.newPage();
  for (const tab of [firstTab, secondTab]) {
    await tab.goto(address);
    await expect(topicEntries(tab)).toHaveText(["Akkusativ", "Dativ"]);
  }
  await deleteButton(firstTab, "Akkusativ").click();
  await answer(firstTab, "Yes");
  await expect(topicEntries(firstTab)).toHaveText(["Dativ"]);
  await expect(topicEntries(secondTab)).toHaveText(["Akkusativ", "Dativ"]);

  await deleteButton(secondTab, "Akkusativ").click();
  await answer(secondTab, "Yes");

  await expect(topicEntries(secondTab)).toHaveText(["Dativ"]);
  await expect(errors(secondTab)).toHaveCount(0);
  expect(await grammarTopics()).toEqual(["Dativ"]);
});

async function addTopic(page: Page, name: string) {
  await nameField(page).fill(name);
  await addButton(page).click();
}

/** Gives the topic `name` another name in the dialog. */
async function renameTopic(page: Page, name: string, to: string) {
  await editButton(page, name).click();
  await newName(page).fill(to);
  await saveButton(page).click();
}

function heading(page: Page) {
  return page.getByRole("heading", { level: 1, name: "Grammar Topics", exact: true });
}

function placeholders(page: Page) {
  return page.getByRole("list", { name: "Loading grammar topics", exact: true });
}

function topicList(page: Page) {
  return page.getByRole("list", { name: "Grammar topics", exact: true });
}

function topicEntries(page: Page) {
  return topicList(page).getByRole("listitem");
}

function emptyState(page: Page) {
  return page.getByText("No grammar topics yet", { exact: true });
}

function nameField(page: Page) {
  return page.getByRole("textbox", { name: "Topic name", exact: true });
}

function addButton(page: Page) {
  return page.getByRole("button", { name: "Add topic", exact: true });
}

function editButton(page: Page, name: string) {
  return topicList(page).getByRole("button", { name: `Edit ${name}`, exact: true });
}

function editDialog(page: Page) {
  return page.getByRole("dialog", { name: "Edit Grammar Topic", exact: true });
}

/** The name field of the open edit dialog. */
function newName(page: Page) {
  return editDialog(page).getByRole("textbox", { name: "Topic name", exact: true });
}

function saveButton(page: Page) {
  return editDialog(page).getByRole("button", { name: "Save", exact: true });
}

function deleteButton(page: Page, name: string) {
  return topicList(page).getByRole("button", { name: `Delete ${name}`, exact: true });
}

function confirmation(page: Page) {
  return page.getByRole("dialog", { name: "Confirmation", exact: true });
}

/** Answers the open confirmation dialog. */
async function answer(page: Page, choice: "Yes" | "No") {
  await confirmation(page).getByRole("button", { name: choice, exact: true }).click();
}

/** The app's error notifications. */
function errors(page: Page) {
  return page
    .getByRole("region", { name: /^Notifications/ })
    .getByRole("listitem")
    .filter({ hasText: "An error occurred." });
}
