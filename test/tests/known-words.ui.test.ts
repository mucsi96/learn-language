import type { Page } from "@playwright/test";
import { edges, expectPageFillsScreen, tableColumns, tableData } from "../app.ts";
import { createKnownWords, knownWords } from "../db.ts";
import { expect, test } from "../fixtures.ts";

const address = "/settings/known-words";

test("opening the Known Words page by its address shows its title and headings", async ({ page }) => {
  await page.goto(address);

  await expect(importHeading(page)).toBeVisible();
  await expect(listHeading(page, 0)).toBeVisible();
  await expect(page).toHaveTitle("Known Words | Learn language");

  await page.reload();

  await expect(importHeading(page)).toBeVisible();
});

test("a long list scrolls inside its own part", async ({ page }) => {
  const words = Array.from({ length: 200 }, (_, i) => `wort${String(i + 1).padStart(3, "0")}`);
  await createKnownWords(words.map((word) => ({ word })));
  await page.setViewportSize({ width: 1400, height: 900 });

  await page.goto(address);

  await expect(listHeading(page, 200)).toBeVisible();
  const importPlace = await edges(importHeading(page));
  const listPlace = await edges(listHeading(page, 200));
  expect(listPlace.top).toBe(importPlace.top);
  expect(listPlace.left).toBeGreaterThanOrEqual(importPlace.right);
  expect((await edges(wordTable(page))).width).toBeGreaterThan((await edges(wordsField(page))).width);
  await expect(wordCell(page, "wort001")).toBeInViewport();
  await expect(wordCell(page, "wort200")).not.toBeInViewport();
  await expectPageFillsScreen(page);

  await wordCell(page, "wort001").hover();
  await page.mouse.wheel(0, 100_000);

  await expect(wordCell(page, "wort200")).toBeInViewport();
  await expect(wordCell(page, "wort001")).not.toBeInViewport();
  await expectPageFillsScreen(page);
});

test("ten placeholder rows stand in while the words load", async ({ page }) => {
  await createKnownWords([{ word: "haus" }]);
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/known-words", async (route) => {
    await answering;
    await route.fallback();
  });

  await page.goto(address);

  await expect(placeholders(page).getByRole("columnheader")).toHaveText(["German", "Hungarian", "Actions"]);
  await expect(placeholders(page).getByRole("row").filter({ has: page.getByRole("cell") })).toHaveCount(10);
  await expect(page.getByText("haus", { exact: true })).toHaveCount(0);
  await expect(emptyState(page)).toHaveCount(0);
  await expect(clearButton(page)).toHaveCount(0);

  answer();

  await expect(wordCell(page, "haus")).toBeVisible();
  await expect(placeholders(page)).toHaveCount(0);
});

test("shows the empty state without known words", async ({ page }) => {
  await page.goto(address);

  await expect(listHeading(page, 0)).toBeVisible();
  await expect(emptyState(page)).toBeVisible();
  await expect(
    page.getByText("Import words from other applications to skip them during card creation", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect(clearButton(page)).toHaveCount(0);
});

test("the form explains what to paste", async ({ page }) => {
  await page.goto(address);

  await expect(
    page.getByText(
      "Paste CSV data with German words and Hungarian translations. Each line should have format: german word, hungarian translation",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(page.getByText("Words to import (CSV)", { exact: true })).toBeVisible();
  await expect(wordsField(page)).toHaveValue("");
  await expect(wordsField(page)).toHaveAttribute("placeholder", "Haus, ház\nBaum, fa\nWasser, víz");
  await expect(importButton(page)).toBeVisible();
  await expect(importButton(page)).toHaveText("Import");
});

test("imports German words with Hungarian translations", async ({ page }) => {
  await page.goto(address);

  await importLines(page, ["Haus, ház", "Baum, fa", "Wasser, víz"]);

  await expect(importMessage(page)).toHaveText("3 new words imported");
  await expect(listHeading(page, 3)).toBeVisible();
  await expect.poll(() => listedWords(page)).toEqual(["baum", "haus", "wasser"]);
  expect(await knownWords()).toEqual([
    { word: "baum", hungarianTranslation: "fa" },
    { word: "haus", hungarianTranslation: "ház" },
    { word: "wasser", hungarianTranslation: "víz" },
  ]);
});

test("imports words without translations", async ({ page }) => {
  await page.goto(address);

  await importLines(page, ["apple", "banana", "cherry"]);

  await expect(importMessage(page)).toHaveText("3 new words imported");
  expect(await knownWords()).toEqual([
    { word: "apple", hungarianTranslation: null },
    { word: "banana", hungarianTranslation: null },
    { word: "cherry", hungarianTranslation: null },
  ]);
});

test("empties the field after an import", async ({ page }) => {
  await page.goto(address);

  await importLines(page, ["test, teszt"]);

  await expect(importMessage(page)).toHaveText("1 new words imported");
  await expect(wordsField(page)).toHaveValue("");
});

test("reads commas, spaces and incomplete lines", async ({ page }) => {
  await page.goto(address);

  await importLines(page, ["  gehen ,  menni, járni  ", "", ", semmi", "Tisch,", "der Hund, kutya"]);

  await expect(importMessage(page)).toHaveText("3 new words imported");
  expect(await knownWords()).toEqual([
    { word: "der hund", hungarianTranslation: "kutya" },
    { word: "gehen", hungarianTranslation: "menni, járni" },
    { word: "tisch", hungarianTranslation: null },
  ]);
});

test("keeps words in lowercase", async ({ page }) => {
  await page.goto(address);

  await importLines(page, ["HAUS, ház", "Baum, fa", "wasser, víz"]);

  await expect(importMessage(page)).toHaveText("3 new words imported");
  expect(await knownWords()).toEqual([
    { word: "baum", hungarianTranslation: "fa" },
    { word: "haus", hungarianTranslation: "ház" },
    { word: "wasser", hungarianTranslation: "víz" },
  ]);
});

test("umlauts become lowercase and translations keep their case", async ({ page }) => {
  await page.goto(address);

  await importLines(page, ["ÄRZTIN, Orvosnő"]);

  await expect(importMessage(page)).toHaveText("1 new words imported");
  expect(await knownWords()).toEqual([{ word: "ärztin", hungarianTranslation: "Orvosnő" }]);
});

test("skips words that are already known", async ({ page }) => {
  await createKnownWords([{ word: "existing", hungarianTranslation: "meglévő" }]);
  await page.goto(address);

  await importLines(page, ["existing, új", "new1, új1", "new2, új2"]);

  await expect(importMessage(page)).toHaveText("2 new words imported");
  expect(await knownWords()).toEqual([
    { word: "existing", hungarianTranslation: "meglévő" },
    { word: "new1", hungarianTranslation: "új1" },
    { word: "new2", hungarianTranslation: "új2" },
  ]);
});

test("the first of repeated lines counts", async ({ page }) => {
  await page.goto(address);

  await importLines(page, ["Bank, bank", "bank, pad", "BANK"]);

  await expect(importMessage(page)).toHaveText("1 new words imported");
  expect(await knownWords()).toEqual([{ word: "bank", hungarianTranslation: "bank" }]);
});

test("importing only known words adds nothing", async ({ page }) => {
  await createKnownWords([{ word: "haus" }]);
  await page.goto(address);

  await importLines(page, ["Haus, ház"]);

  await expect(importMessage(page)).toHaveText("0 new words imported");
  await expect(wordsField(page)).toHaveValue("");
  expect(await knownWords()).toEqual([{ word: "haus", hungarianTranslation: null }]);
});

test("Import is enabled only with text", async ({ page }) => {
  await page.goto(address);

  await expect(importButton(page)).toBeDisabled();

  await wordsField(page).fill("   ");
  await expect(importButton(page)).toBeDisabled();

  await wordsField(page).fill("word, szó");
  await expect(importButton(page)).toBeEnabled();
});

test("Import is disabled while an import is running", async ({ page }) => {
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/known-words", async (route) => {
    if (route.request().method() === "POST") await answering;
    await route.fallback();
  });
  await page.goto(address);

  await importLines(page, ["Haus, ház"]);

  await expect(importButton(page)).toBeDisabled();
  await expect(wordsField(page)).toHaveValue("Haus, ház");
  await expect(importMessage(page)).toHaveText("");

  answer();

  await expect(importMessage(page)).toHaveText("1 new words imported");
  await wordsField(page).fill("Baum, fa");
  await expect(importButton(page)).toBeEnabled();
});

test("a word that is too long stops the whole import", async ({ page }) => {
  const lines = ["Haus, ház", "a".repeat(256)];
  await page.goto(address);

  await importLines(page, lines);

  await expect(errors(page)).toHaveText(/^An error occurred\./);
  await expect(wordsField(page)).toHaveValue(lines.join("\n"));
  await expect(importMessage(page)).toHaveText("");
  await expect(importButton(page)).toBeEnabled();
  expect(await knownWords()).toEqual([]);
});

test("a failed import keeps the text for another try", async ({ page }) => {
  await page.goto(address);
  await importLines(page, ["Baum, fa"]);
  await expect(importMessage(page)).toHaveText("1 new words imported");
  let failed = false;
  await page.route("**/api/known-words", async (route) => {
    if (route.request().method() !== "POST" || failed) return route.fallback();
    failed = true;
    await route.fulfill({ status: 503, json: { error: "Service unavailable" } });
  });

  await importLines(page, ["Haus, ház"]);

  await expect(errors(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(importMessage(page)).toHaveText("");
  await expect(wordsField(page)).toHaveValue("Haus, ház");
  await expect(importButton(page)).toBeEnabled();

  await importButton(page).click();

  await expect(importMessage(page)).toHaveText("1 new words imported");
  await expect(listHeading(page, 2)).toBeVisible();
});

test("lists the known words with their translations", async ({ page }) => {
  await createKnownWords([
    { word: "hello", hungarianTranslation: "helló" },
    { word: "world", hungarianTranslation: "világ" },
    { word: "test", hungarianTranslation: "teszt" },
  ]);

  await page.goto(address);

  await expect(listHeading(page, 3)).toBeVisible();
  await expect
    .poll(() => tableData(wordTable(page)))
    .toEqual([
      { German: "hello", Hungarian: "helló", Actions: "" },
      { German: "test", Hungarian: "teszt", Actions: "" },
      { German: "world", Hungarian: "világ", Actions: "" },
    ]);
  for (const word of ["hello", "test", "world"]) {
    await expect(wordRow(page, word).getByRole("cell").last().getByRole("button")).toHaveAccessibleName("Delete word");
  }
});

test("shows a dash for a missing translation", async ({ page }) => {
  await createKnownWords([{ word: "apple" }]);

  await page.goto(address);

  await expect.poll(() => tableData(wordTable(page))).toEqual([{ German: "apple", Hungarian: "-", Actions: "" }]);
});

test("words starting with an umlaut come after z", async ({ page }) => {
  await createKnownWords([{ word: "zug" }, { word: "apfel" }, { word: "übung" }, { word: "ärztin" }]);

  await page.goto(address);

  await expect.poll(() => listedWords(page)).toEqual(["apfel", "zug", "ärztin", "übung"]);
});

test("deletes a single word", async ({ page }) => {
  await createKnownWords([
    { word: "remove", hungarianTranslation: "eltávolít" },
    { word: "keep", hungarianTranslation: "tart" },
  ]);
  await page.goto(address);
  await expect(listHeading(page, 2)).toBeVisible();

  await deleteButton(page, "remove").click();

  await expect(listHeading(page, 1)).toBeVisible();
  await expect.poll(() => listedWords(page)).toEqual(["keep"]);
  expect(await knownWords()).toEqual([{ word: "keep", hungarianTranslation: "tart" }]);
});

test("deletes the last word with special characters", async ({ page }) => {
  await createKnownWords([{ word: "und/oder 100 %?" }]);
  await page.goto(address);

  await deleteButton(page, "und/oder 100 %?").click();

  await expect(listHeading(page, 0)).toBeVisible();
  await expect(emptyState(page)).toBeVisible();
  expect(await knownWords()).toEqual([]);
});

test("deleting a word that another tab already deleted shows no error", async ({ page, context }) => {
  await createKnownWords([{ word: "haus" }, { word: "baum" }]);
  const secondTab = await context.newPage();
  for (const tab of [page, secondTab]) {
    await tab.goto(address);
    await expect.poll(() => listedWords(tab)).toEqual(["baum", "haus"]);
  }
  await deleteButton(page, "haus").click();
  await expect.poll(() => listedWords(page)).toEqual(["baum"]);
  await expect.poll(() => listedWords(secondTab)).toEqual(["baum", "haus"]);

  await deleteButton(secondTab, "haus").click();

  await expect.poll(() => listedWords(secondTab)).toEqual(["baum"]);
  await expect(errors(secondTab)).toHaveCount(0);
});

test("clears all words after confirmation", async ({ page }) => {
  await createKnownWords([
    { word: "one", hungarianTranslation: "egy" },
    { word: "two", hungarianTranslation: "kettő" },
    { word: "three", hungarianTranslation: "három" },
  ]);
  await page.goto(address);
  await expect(listHeading(page, 3)).toBeVisible();

  await clearButton(page).click();

  await expect(confirmation(page).getByText("Delete all 3 known words?", { exact: true })).toBeVisible();

  await answerConfirmation(page, "Yes");

  await expect(confirmation(page)).toHaveCount(0);
  await expect(listHeading(page, 0)).toBeVisible();
  await expect(emptyState(page)).toBeVisible();
  expect(await knownWords()).toEqual([]);
});

test("clearing removes the message of the last import", async ({ page }) => {
  await page.goto(address);
  await importLines(page, ["Haus, ház"]);
  await expect(importMessage(page)).toHaveText("1 new words imported");

  await clearButton(page).click();
  await answerConfirmation(page, "Yes");

  await expect(emptyState(page)).toBeVisible();
  await expect(importMessage(page)).toHaveText("");
});

test("answering No or pressing Escape keeps the words", async ({ page }) => {
  await createKnownWords([{ word: "haus" }, { word: "baum" }]);
  await page.goto(address);

  await clearButton(page).click();
  await answerConfirmation(page, "No");

  await expect(confirmation(page)).toHaveCount(0);
  await expect(listHeading(page, 2)).toBeVisible();

  await clearButton(page).click();
  await expect(confirmation(page)).toBeVisible();
  await page.keyboard.press("Escape");

  await expect(confirmation(page)).toHaveCount(0);
  await expect(listHeading(page, 2)).toBeVisible();
  expect(await knownWords()).toEqual([
    { word: "baum", hungarianTranslation: null },
    { word: "haus", hungarianTranslation: null },
  ]);
});

test("the words cannot be cleared while an import is running", async ({ page }) => {
  await createKnownWords([{ word: "baum" }]);
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/known-words", async (route) => {
    if (route.request().method() === "POST") await answering;
    await route.fallback();
  });
  await page.goto(address);
  await expect(clearButton(page)).toBeEnabled();

  await importLines(page, ["Haus, ház"]);

  await expect(clearButton(page)).toBeDisabled();

  answer();

  await expect(importMessage(page)).toHaveText("1 new words imported");
  await expect(clearButton(page)).toBeEnabled();
});

/** Enters `lines` as the words to import and clicks "Import". */
async function importLines(page: Page, lines: string[]) {
  await wordsField(page).fill(lines.join("\n"));
  await importButton(page).click();
}

function importHeading(page: Page) {
  return page.getByRole("heading", { level: 2, name: "Import Known Words", exact: true });
}

function listHeading(page: Page, count: number) {
  return page.getByRole("heading", { level: 2, name: `Known Words (${count})`, exact: true });
}

function wordsField(page: Page) {
  return page.getByRole("textbox", { name: "Words to import", exact: true });
}

function importButton(page: Page) {
  return page.getByRole("button", { name: "Import words", exact: true });
}

/** What the page says about the last import; empty when there is nothing to say. */
function importMessage(page: Page) {
  return page.getByRole("main").getByRole("status");
}

function placeholders(page: Page) {
  return page.getByRole("table", { name: "Loading known words", exact: true });
}

function wordTable(page: Page) {
  return page.getByRole("table", { name: "Known words", exact: true });
}

function wordCell(page: Page, word: string) {
  return wordTable(page).getByRole("cell", { name: word, exact: true });
}

function wordRow(page: Page, word: string) {
  return wordTable(page)
    .getByRole("row")
    .filter({ has: page.getByRole("cell", { name: word, exact: true }) });
}

function deleteButton(page: Page, word: string) {
  return wordRow(page, word).getByRole("button", { name: "Delete word", exact: true });
}

function clearButton(page: Page) {
  return page.getByRole("button", { name: "Clear all known words", exact: true });
}

function confirmation(page: Page) {
  return page.getByRole("dialog", { name: "Confirmation", exact: true });
}

async function answerConfirmation(page: Page, choice: "No" | "Yes") {
  await confirmation(page).getByRole("button", { name: choice, exact: true }).click();
}

/** The German words of the table, from top to bottom. */
async function listedWords(page: Page): Promise<string[]> {
  return (await tableColumns(wordTable(page), ["German"])).map(({ German }) => German);
}

function emptyState(page: Page) {
  return page.getByText("No known words yet", { exact: true });
}

/** The app's error notifications. */
function errors(page: Page) {
  return page
    .getByRole("region", { name: /^Notifications/ })
    .getByRole("listitem")
    .filter({ hasText: "An error occurred." });
}
