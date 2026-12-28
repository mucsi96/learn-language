import type { Page } from "@playwright/test";
import { tableColumns } from "../app.ts";
import { cardIds, createCard, createSource, createSourceGroup, getSource, sourceGroups } from "../db.ts";
import { expect, test } from "../fixtures.ts";

const address = "/settings/source-groups";
const description =
  "Group sources together to share known words. A word added to any source in a group is treated as already known across every source in the same group.";

/** A vocabulary card of the source goethe-a1. */
const lernen = {
  id: "lernen-tanulni",
  sourceId: "goethe-a1",
  readiness: "READY",
  type: "VOCABULARY",
  data: { word: "lernen", wordType: "VERB", translation: { hu: "tanulni" }, examples: [] },
};

test("opening the Source Groups page by its address shows its title, heading and description", async ({ page }) => {
  await page.goto(address);

  await expect(heading(page)).toBeVisible();
  await expect(page).toHaveTitle("Source Groups | Learn language");
  await expect(page.getByText(description, { exact: true })).toBeVisible();

  await page.reload();

  await expect(heading(page)).toBeVisible();
});

test("three placeholder rows stand in while the groups load", async ({ page }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/source-groups", async (route) => {
    await answering;
    await route.fallback();
  });

  await page.goto(address);

  await expect(placeholders(page).getByRole("listitem")).toHaveCount(3);
  await expect(page.getByText("Goethe", { exact: true })).toHaveCount(0);
  await expect(emptyState(page)).toHaveCount(0);

  answer();

  await expect(groupList(page).getByText("Goethe", { exact: true })).toBeVisible();
  await expect(placeholders(page)).toHaveCount(0);
});

test("shows the empty state without source groups", async ({ page }) => {
  await page.goto(address);

  await expect(heading(page)).toBeVisible();
  await expect(emptyState(page)).toBeVisible();
  await expect(page.getByText("Add a group to share known words between sources", { exact: true })).toBeVisible();
  await expect(groupList(page)).toHaveCount(0);
});

test("lists groups by name regardless of case", async ({ page }) => {
  await createSourceGroup({ id: "menschen", name: "Menschen" });
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await createSourceGroup({ id: "deutsch-aktuell", name: "deutsch aktuell" });

  await page.goto(address);

  await expect(groupEntries(page)).toHaveText(["deutsch aktuell", "Goethe", "Menschen"]);
  for (const name of ["deutsch aktuell", "Goethe", "Menschen"]) {
    await expect(groupEntries(page).filter({ hasText: name }).getByRole("button")).toHaveAccessibleName(
      `Delete ${name}`,
    );
  }
  await expect(emptyState(page)).toHaveCount(0);
});

test("adds a source group", async ({ page }) => {
  await page.goto(address);
  await expect(emptyState(page)).toBeVisible();
  await expect(nameField(page)).toHaveAttribute("placeholder", "Enter group name");
  await expect(addButton(page)).toHaveText("Add");

  await addGroup(page, "Goethe");

  await expect(groupEntries(page)).toHaveText(["Goethe"]);
  await expect(emptyState(page)).toHaveCount(0);
  await expect(nameField(page)).toHaveValue("");
  expect(await sourceGroups()).toEqual([{ id: "goethe", name: "Goethe" }]);
});

test("adds several source groups", async ({ page }) => {
  await page.goto(address);

  await addGroup(page, "Goethe");
  await expect(groupEntries(page)).toHaveText(["Goethe"]);
  await expect(nameField(page)).toHaveValue("");

  await addGroup(page, "Menschen");

  await expect(groupEntries(page)).toHaveText(["Goethe", "Menschen"]);
  expect(await sourceGroups()).toEqual([
    { id: "goethe", name: "Goethe" },
    { id: "menschen", name: "Menschen" },
  ]);
});

test("Enter adds the trimmed name and empties the field", async ({ page }) => {
  await page.goto(address);

  await nameField(page).fill("  Menschen  ");
  await nameField(page).press("Enter");

  await expect(groupEntries(page)).toHaveText(["Menschen"]);
  await expect(nameField(page)).toHaveValue("");
  expect(await sourceGroups()).toEqual([{ id: "menschen", name: "Menschen" }]);
});

test("Add group is enabled only with a name", async ({ page }) => {
  await page.goto(address);

  await expect(addButton(page)).toBeDisabled();

  await nameField(page).fill("   ");
  await expect(addButton(page)).toBeDisabled();

  await nameField(page).fill("Goethe");
  await expect(addButton(page)).toBeEnabled();
});

test("Enter with a blank name adds nothing", async ({ page }) => {
  await page.goto(address);
  await expect(emptyState(page)).toBeVisible();

  await nameField(page).fill("   ");
  await nameField(page).press("Enter");

  await expect(emptyState(page)).toBeVisible();
  await expect(errors(page)).toHaveCount(0);
  expect(await sourceGroups()).toEqual([]);
});

test("a group gets a readable identifier from its name", async ({ page }) => {
  await page.goto(address);

  await addGroup(page, "Goethe Zertifikat");

  await expect(groupEntries(page)).toHaveText(["Goethe Zertifikat"]);
  expect(await sourceGroups()).toEqual([{ id: "goethe-zertifikat", name: "Goethe Zertifikat" }]);
});

test("umlauts, ß and punctuation become a plain identifier", async ({ page }) => {
  await page.goto(address);

  await addGroup(page, "Größe & Übung: A1!");

  await expect(groupEntries(page)).toHaveText(["Größe & Übung: A1!"]);
  expect(await sourceGroups()).toEqual([{ id: "grosse-ubung-a1", name: "Größe & Übung: A1!" }]);
});

test("a long name gives a shortened identifier", async ({ page }) => {
  const name = "Deutsch lernen mit Spaß und Freude im Alltag und Beruf Teil 1";
  await page.goto(address);

  await addGroup(page, name);

  await expect(groupEntries(page)).toHaveText([name]);
  expect(await sourceGroups()).toEqual([{ id: "deutsch-lernen-mit-spass-und-freude-im-alltag-und", name }]);
});

test("a name without letters or digits is refused", async ({ page }) => {
  await page.goto(address);

  await addGroup(page, "!?");

  await expect(errors(page)).toHaveText(/^An error occurred\./);
  await expect(emptyState(page)).toBeVisible();
  expect(await sourceGroups()).toEqual([]);
});

test("another name with a taken identifier does not overwrite the group", async ({ page }) => {
  await page.goto(address);
  await addGroup(page, "Goethe A1");
  await expect(groupEntries(page)).toHaveText(["Goethe A1"]);
  await expect(nameField(page)).toHaveValue("");

  await addGroup(page, "Goethe A1!");

  await expect(errors(page)).toHaveText(/^An error occurred\.\s*Source group already exists: goethe-a1$/);
  await expect(groupEntries(page)).toHaveText(["Goethe A1"]);
  expect(await sourceGroups()).toEqual([{ id: "goethe-a1", name: "Goethe A1" }]);
});

test("the same name cannot be added twice", async ({ page }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await page.goto(address);

  await addGroup(page, "Goethe");

  await expect(errors(page)).toHaveText(/^An error occurred\.\s*Source group already exists: goethe$/);
  expect(await sourceGroups()).toEqual([{ id: "goethe", name: "Goethe" }]);
});

test("a failed addition keeps the name for another try", async ({ page }) => {
  let refuse = () => {};
  const refusing = new Promise<void>((resolve) => (refuse = resolve));
  let additions = 0;
  await page.route("**/api/source-groups", async (route) => {
    if (route.request().method() !== "POST" || ++additions > 1) {
      return route.fallback();
    }
    await refusing;
    await route.fulfill({ status: 503, json: { error: "Service unavailable" } });
  });
  await page.goto(address);

  await addGroup(page, "Goethe");
  await expect(addButton(page)).toBeDisabled();
  refuse();

  await expect(errors(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(nameField(page)).toHaveValue("Goethe");
  await expect(addButton(page)).toBeEnabled();
  await expect(emptyState(page)).toBeVisible();

  await addButton(page).click();

  await expect(groupEntries(page)).toHaveText(["Goethe"]);
  await expect(nameField(page)).toHaveValue("");
});

test("deletes a source group after confirmation", async ({ page }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });

  await page.goto(address);
  await expect(groupEntries(page)).toHaveText(["Goethe"]);

  await deleteButton(page, "Goethe").click();

  await expect(confirmation(page)).toBeVisible();
  await expect(confirmation(page).getByText('Delete source group "Goethe"?', { exact: true })).toBeVisible();

  await answer(page, "Yes");

  await expect(confirmation(page)).toHaveCount(0);
  await expect(emptyState(page)).toBeVisible();
  await expect(page.getByText("Goethe", { exact: true })).toHaveCount(0);
  expect(await sourceGroups()).toEqual([]);
});

test("deletes only the chosen group", async ({ page }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await createSourceGroup({ id: "menschen", name: "Menschen" });
  await page.goto(address);

  await deleteButton(page, "Goethe").click();
  await answer(page, "Yes");

  await expect(groupEntries(page)).toHaveText(["Menschen"]);
  expect(await sourceGroups()).toEqual([{ id: "menschen", name: "Menschen" }]);
});

test("answering No or pressing Escape keeps the group", async ({ page }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await page.goto(address);

  await deleteButton(page, "Goethe").click();
  await answer(page, "No");

  await expect(confirmation(page)).toHaveCount(0);
  await expect(groupEntries(page)).toHaveText(["Goethe"]);

  await deleteButton(page, "Goethe").click();
  await expect(confirmation(page)).toBeVisible();
  await page.keyboard.press("Escape");

  await expect(confirmation(page)).toHaveCount(0);
  await expect(groupEntries(page)).toHaveText(["Goethe"]);
  expect(await sourceGroups()).toEqual([{ id: "goethe", name: "Goethe" }]);
});

test("the name of a deleted group can be used again", async ({ page }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await page.goto(address);

  await deleteButton(page, "Goethe").click();
  await answer(page, "Yes");
  await expect(emptyState(page)).toBeVisible();
  await addGroup(page, "Goethe");

  await expect(groupEntries(page)).toHaveText(["Goethe"]);
  expect(await sourceGroups()).toEqual([{ id: "goethe", name: "Goethe" }]);
});

test("deleting a group keeps sources and their cards", async ({ page }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await createSource({
    id: "goethe-a1",
    name: "Goethe A1",
    languageLevel: "A1",
    cardTypes: "VOCABULARY",
    groupId: "goethe",
  });
  await createCard(lernen);
  await page.goto(address);

  await deleteButton(page, "Goethe").click();
  await answer(page, "Yes");
  await expect(emptyState(page)).toBeVisible();

  await page.goto("/sources");
  await expect
    .poll(() => tableColumns(page.getByRole("table"), ["Name", "Level"]))
    .toEqual([{ Name: "Goethe A1", Level: "A1" }]);
  expect(await cardIds("goethe-a1")).toEqual(["lernen-tanulni"]);
});

test("deleting a group leaves its sources ungrouped", async ({ page }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await createSourceGroup({ id: "menschen", name: "Menschen" });
  await createSource({
    id: "goethe-a1",
    name: "Goethe A1",
    languageLevel: "A1",
    cardTypes: "VOCABULARY",
    groupId: "goethe",
  });
  await createSource({ id: "menschen-a1", name: "Menschen A1", languageLevel: "A1", groupId: "menschen" });
  await createCard(lernen);
  await page.goto(address);

  await deleteButton(page, "Goethe").click();
  await answer(page, "Yes");
  await expect(groupEntries(page)).toHaveText(["Menschen"]);

  await page.goto("/sources");
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText(["Menschen", "Ungrouped"]);
  for (const { table, source } of [
    { table: "Menschen sources", source: { Name: "Menschen A1", Level: "A1" } },
    { table: "Ungrouped sources", source: { Name: "Goethe A1", Level: "A1" } },
  ]) {
    await expect
      .poll(() => tableColumns(page.getByRole("table", { name: table, exact: true }), ["Name", "Level"]))
      .toEqual([source]);
  }
  expect(await getSource("goethe-a1")).toMatchObject({ id: "goethe-a1", groupId: null });
  expect(await getSource("menschen-a1")).toMatchObject({ id: "menschen-a1", groupId: "menschen" });
  expect(await cardIds("goethe-a1")).toEqual(["lernen-tanulni"]);

  await page.goto(address);
  await addGroup(page, "Goethe");

  await expect(groupEntries(page)).toHaveText(["Goethe", "Menschen"]);
  expect(await getSource("goethe-a1")).toMatchObject({ id: "goethe-a1", groupId: null });
});

test("deleting a group that another tab already deleted shows no error", async ({ page: firstTab, context }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await createSourceGroup({ id: "menschen", name: "Menschen" });
  const secondTab = await context.newPage();
  for (const tab of [firstTab, secondTab]) {
    await tab.goto(address);
    await expect(groupEntries(tab)).toHaveText(["Goethe", "Menschen"]);
  }
  await deleteButton(firstTab, "Goethe").click();
  await answer(firstTab, "Yes");
  await expect(groupEntries(firstTab)).toHaveText(["Menschen"]);
  await expect(groupEntries(secondTab)).toHaveText(["Goethe", "Menschen"]);

  await deleteButton(secondTab, "Goethe").click();
  await answer(secondTab, "Yes");

  await expect(groupEntries(secondTab)).toHaveText(["Menschen"]);
  await expect(errors(secondTab)).toHaveCount(0);
  expect(await sourceGroups()).toEqual([{ id: "menschen", name: "Menschen" }]);
});

async function addGroup(page: Page, name: string) {
  await nameField(page).fill(name);
  await addButton(page).click();
}

function heading(page: Page) {
  return page.getByRole("heading", { level: 1, name: "Source Groups", exact: true });
}

function placeholders(page: Page) {
  return page.getByRole("list", { name: "Loading source groups", exact: true });
}

function groupList(page: Page) {
  return page.getByRole("list", { name: "Source groups", exact: true });
}

function groupEntries(page: Page) {
  return groupList(page).getByRole("listitem");
}

function emptyState(page: Page) {
  return page.getByText("No source groups yet", { exact: true });
}

function nameField(page: Page) {
  return page.getByRole("textbox", { name: "Group name", exact: true });
}

function addButton(page: Page) {
  return page.getByRole("button", { name: "Add group", exact: true });
}

function deleteButton(page: Page, name: string) {
  return groupList(page).getByRole("button", { name: `Delete ${name}`, exact: true });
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
