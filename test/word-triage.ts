// Word triage sources and their Import Words page, which shows the word to decide on next or takes a word list.
import type { Locator, Page } from "@playwright/test";
import { edges } from "./app.ts";
import { createSource, enableModels } from "./db.ts";
import { openActions } from "./source-pages.ts";

/** Adds a word triage source at the level A1, by default in no source group. */
export const createWordTriage = (id: string, name: string, groupId: string | null = null) =>
  createSource({ id, name, languageLevel: "A1", sourceType: "WORD_TRIAGE", cardTypes: "VOCABULARY", groupId });

/** Adds the word triage source "Word Triage A1" with the identifier word-triage-a1. */
export const createWordTriageA1 = () => createWordTriage("word-triage-a1", "Word Triage A1");

/** Makes "gpt-5.6-sol" the only enabled and primary model of Translation. */
export const enableTranslation = () => enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION", primary: true }]);

/** The address of the Import Words page of the source with the identifier `id`. */
export const wordsPage = (id: string) => `/sources/${id}/words`;

export const chooseImportWords = (menu: Locator) =>
  menu.getByRole("menuitem", { name: "Import Words", exact: true }).click();

/** Loads the Sources page and chooses "Import Words" in the actions menu of the source named `name`. */
export async function openImportWords(page: Page, name: string): Promise<void> {
  await chooseImportWords(await openActions(page, name));
}

/** The row of the source named `name` on the Sources page. */
export const sourceRow = (page: Page, name: string) =>
  page.getByRole("table", { name: "Sources", exact: true }).getByRole("row", { name });
/** The link "<count> to triage" in that row. */
export const toTriageLink = (page: Page, name: string, count: number) =>
  sourceRow(page, name)
    .getByRole("link", { name: `${name}: ${count} words to triage`, exact: true })
    .filter({ hasText: new RegExp(`^${count} to triage$`) });

/** The name of the source, which the page shows below its main heading. */
export const sourceName = (page: Page, name: string) => page.getByRole("main").getByText(name, { exact: true });
export const backToSources = (page: Page) => page.getByRole("link", { name: "Back to sources", exact: true });
export const loadingWords = (page: Page) => page.getByRole("status", { name: "Loading word queue", exact: true });

export const mainHeading = (page: Page, name: string) => page.getByRole("heading", { level: 1, name, exact: true });
/** The heading below the main one: the word that is next, or what the page shows instead. */
export const subheading = (page: Page, name: string) => page.getByRole("heading", { level: 2, name, exact: true });
/** The flashcard with the word that is next. Clicking it turns it. */
export const flashcard = (page: Page) => page.getByRole("button", { name: "Flashcard", exact: true });
/** What the flashcard shows while it is dragged: what letting go decides, or would further on. */
export const swipeHint = (page: Page, hint: "Known" | "Learn") => page.getByText(hint, { exact: true });

/** A place on the flashcard: the middle of its word. */
export async function placeOnCard(page: Page): Promise<{ x: number; y: number }> {
  const { left, right, top, bottom } = await edges(page.getByRole("heading", { level: 2 }));
  return { x: (left + right) / 2, y: (top + bottom) / 2 };
}

/**
 * Presses the mouse button on the flashcard and moves the pointer to each of `offsets` in turn, in pixels to the right
 * of where it was pressed. `page.mouse.up()` lets go.
 */
export async function dragCard(page: Page, ...offsets: number[]): Promise<void> {
  const { x, y } = await placeOnCard(page);
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (const offset of offsets) await page.mouse.move(x + offset, y, { steps: 4 });
}

/** Drags the flashcard with the mouse by `offset` pixels to the right and lets go. */
export async function swipe(page: Page, offset: number): Promise<void> {
  await dragCard(page, offset);
  await page.mouse.up();
}

export const remaining = (page: Page, count: number) => page.getByText(`Remaining: ${count}`, { exact: true });

/** The number of words decided as known in the triage. */
export const known = (page: Page, count: number) => page.getByText(`Known: ${count}`, { exact: true });
/** The number of words decided as ones to learn in the triage. */
export const newCards = (page: Page, count: number) => page.getByText(`New cards: ${count}`, { exact: true });
/** How many of all decided and remaining words are decided, in percent. */
export const progress = (page: Page) => page.getByRole("progressbar", { name: "Triage progress", exact: true });
export const knowButton = (page: Page) => page.getByRole("button", { name: "I know this word", exact: true });
export const learnButton = (page: Page) => page.getByRole("button", { name: "Add as new card", exact: true });
/** Takes back the latest decision. */
export const undoButton = (page: Page) => page.getByRole("button", { name: "Undo last decision", exact: true });
/** The line below the buttons about swiping and keys. */
export const instructions =
  "Tap the card or press Enter to flip it. Swipe, or use ← / K for known, → / N for a new card, ⌫ to undo.";

export const savingDecisions = (page: Page) => page.getByText("Saving decisions…", { exact: true });
export const allSaved = (page: Page) => page.getByText("All decisions saved", { exact: true });
export const unsaved = (page: Page, count: number) =>
  page.getByRole("status").filter({ hasText: new RegExp(`^Unsaved decisions: ${count}$`) });

/** The address at which decisions on words are saved and forgotten, for `page.route` and `holdBack`. */
export const decisionsUrl = "**/api/word-triage/decisions?*";

/** The address at which a decision is undone, for `holdBack`. */
export const undoUrl = "**/api/word-triage/decisions/*?*";

/** Makes the next request to `url` fail with the reason "Service unavailable". */
const failNext = (page: Page, url: string) =>
  page.route(url, (route) => route.fulfill({ status: 503, json: { error: "Service unavailable" } }), { times: 1 });
/** Makes saving the next decision fail with the reason "Service unavailable". */
export const failDecision = (page: Page) => failNext(page, decisionsUrl);
/** Makes undoing the next decision fail with the reason "Service unavailable". */
export const failUndo = (page: Page) => failNext(page, undoUrl);
/** Makes finishing the triage fail once with the reason "Service unavailable", when no decision is left to save. */
export const failFinishing = (page: Page) => failNext(page, decisionsUrl);
/** Makes reading the words that wait fail once with the reason "Service unavailable". */
export const failReadingWords = (page: Page) => failNext(page, "**/api/word-triage?*");

const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");
/** The app's notifications that something failed. */
export const failures = (page: Page) => notifications(page).filter({ hasText: /^An error occurred\./ });
/** The notification that words are shown again, as deciding on them was not saved. */
export const wordsAreBack = (page: Page) =>
  notifications(page).filter({
    hasText: "Some decisions were not saved. The words still waiting are back in the deck.",
  });

/** The notification that the triage could not be finished. */
export const notFinished = (page: Page) =>
  notifications(page).filter({ hasText: /^Could not clear the import queue/ });

/** The heading that follows the last decision. */
export const completeHeading = (page: Page) => subheading(page, "Triage complete");
/** The sum of the decisions below that heading. */
export const decided = (page: Page, { known, drafts }: { known: number; drafts: number }) =>
  page.getByText(`Marked as known: ${known} · Draft cards created: ${drafts}`, { exact: true });
export const reviewDraftsLink = (page: Page) => page.getByRole("link", { name: "Review draft cards", exact: true });
export const importAnotherButton = (page: Page) =>
  page.getByRole("button", { name: "Import another list", exact: true });

/** The heading of the area for a word list, which shows while no words wait. */
export const dropHeading = (page: Page) => subheading(page, "Drop a word list");
export const dropArea = (page: Page) => page.getByRole("region", { name: "Drop a word list", exact: true });
export const chooseFile = (page: Page) => dropArea(page).getByRole("button", { name: "Choose JSON file", exact: true });
/** Shows while a file is checked and its words are uploaded. */
export const stagingWords = (page: Page) =>
  dropArea(page).getByRole("status", { name: "Staging words", exact: true });
/** The lines of the message about a file that is no word list. */
export const problems = (page: Page) => dropArea(page).getByRole("alert").getByRole("paragraph");

/** What became of the words of an uploaded list, in numbers. */
type Summary = { inFile: number; toTriage: number; known?: number; withCards?: number; duplicates?: number };

/** The summary of an upload. No words were left out for a reason that is not given. */
export const summary = (page: Page, { inFile, toTriage, known = 0, withCards = 0, duplicates = 0 }: Summary) =>
  page.getByText(
    `${inFile} words in file · ${toTriage} to triage · ${known} already known · ${withCards} already have cards · ${duplicates} duplicates`,
    { exact: true },
  );
/** The summary of any upload, whatever its numbers. */
export const anySummary = (page: Page) => page.getByText(/words in file/);

/** A file with the text `content`, or with anything else as JSON. */
type ListFile = { fileName: string; content: unknown };

/** The file as a file chooser or a drop gives it to the browser. */
const asUpload = ({ fileName, content }: ListFile) => ({
  name: fileName,
  mimeType: "application/octet-stream",
  buffer: Buffer.from(typeof content === "string" ? content : JSON.stringify(content)),
});

/** Picks a file with "Choose JSON file". */
export async function pickWordList(page: Page, content: unknown, fileName = "words.json"): Promise<void> {
  const choosing = page.waitForEvent("filechooser");
  await chooseFile(page).click();
  await (await choosing).setFiles(asUpload({ fileName, content }));
}

/** Drops files together on the area for a word list. */
export const dropFiles = (page: Page, ...files: ListFile[]) => dropArea(page).drop({ files: files.map(asUpload) });
