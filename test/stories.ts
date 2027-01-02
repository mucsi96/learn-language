// Audio collections, their Stories page, which lists the stories in the collection's folder, and the pages of the stories.
import { expect, type Locator, type Page } from "@playwright/test";
import { answerVocabulary } from "./ai.ts";
import { chooseOption } from "./app.ts";
import { createSource, createStory, enableModels, type SourceRow, type StoredStory, type StoryWord } from "./db.ts";
import { create, languageLevel, nameField, openAdd, sourceDialog, sourceType } from "./pdf-sources.ts";
import { openActions } from "./source-pages.ts";
import { storeFiles, storyFiles } from "./story-storage.ts";

/** Adds an audio collection at the level A2. */
export const createCollection = (source: Pick<SourceRow, "id" | "name" | "collectionPath"> & Partial<SourceRow>) =>
  createSource({ languageLevel: "A2", sourceType: "AUDIO_COLLECTION", cardTypes: "VOCABULARY", ...source });

/** Adds the audio collection "Other stories" with the folder "other-stories/", by default at the level A2. */
export const createOtherStories = (languageLevel: string | null = "A2") =>
  createCollection({
    id: "other-stories",
    name: "Other stories",
    languageLevel,
    collectionPath: "other-stories/",
  });

/** The audio collection that `createDeutschLernen` adds. */
export const deutschLernen = {
  id: "deutsch-lernen-durch-horen-a1-a2",
  name: "Deutsch lernen durch Hören A1–A2",
  collectionPath: "stories/deutsch-lernen-durch-hoeren-a1-a2/",
};

export const createDeutschLernen = () => createCollection(deutschLernen);

/** The field for the folder of an audio collection in either source dialog. */
export const collectionFolder = (page: Page) =>
  sourceDialog(page).getByRole("textbox", { name: "Collection folder", exact: true });

/** Adds an audio collection through the dialog, by default at the level A2, from the freshly loaded Sources page. */
export async function addCollection(
  page: Page,
  name: string,
  collectionPath: string,
  level = "A2 - Elementary",
): Promise<void> {
  await openAdd(page);
  await nameField(page).fill(name);
  await sourceType(page, "Audio Collection").check();
  await collectionFolder(page).fill(collectionPath);
  await chooseOption(page, languageLevel(page), level);
  await create(page);
}

/** What is told in every story of `storyText`. */
export const transcript = "Wir sehen ein Haus. Wir sehen ein Haus.";

/** The text of a story with the title `title`. */
export const storyText = (title: string) => `${title}\n\n${transcript}`;

/** Puts the complete story "Ein gutes Haus" into the folder of "Other stories", in a folder named as that of "Brezel" in its own. */
export const storeGutesHaus = () =>
  storeFiles(...storyFiles("other-stories/209-brezel/", storyText("Ein gutes Haus")));

/** Makes `text` the whole text of the story "Brezel", with its title. */
export const storeBrezel = (text: string) =>
  storeFiles(...storyFiles(`${deutschLernen.collectionPath}209-brezel/`, text));

/** Adds "Deutsch lernen durch Hören A1–A2" with the story "Brezel", which tells `text` and was never prepared. */
export async function createBrezel(text = transcript): Promise<void> {
  await createDeutschLernen();
  await storeBrezel(`Brezel\n\n${text}`);
}

const sentences = ["Wir sehen ein Haus."];
/** The words found in `transcript`, in the order of the story. */
export const foundWords: StoryWord[] = [
  { lemma: "sehen", wordType: "VERB", article: null, forms: ["sieht"], sentences, spellings: ["sehen"] },
  { lemma: "Haus", wordType: "NOUN", article: "das", forms: ["die Häuser"], sentences, spellings: ["Haus"] },
];

/** Remembers a story as prepared, by default with `transcript` and the words "sehen" and "Haus". Returns its identifier. */
export const createPreparedStory = ({
  words = foundWords,
  ...story
}: Omit<StoredStory, "status"> & { words?: StoryWord[] }) =>
  createStory({ ...story, status: "prepared", preparation: { transcript, words } });

/**
 * Remembers a story of "Deutsch lernen durch Hören A1–A2" as prepared by earlier rules from `text`, with these words.
 * The running product prepares it again within about a second. Returns its identifier.
 */
export const createOutdatedStory = (story: { folder: string; title: string; text: string; words: StoryWord[] }) =>
  createStory({
    collectionPath: deutschLernen.collectionPath,
    folder: story.folder,
    title: story.title,
    status: "prepared",
    preparation: { transcript: story.text, words: story.words },
    rulesVersion: 0,
  });

/** Checks that the question `prompt` for the words of a story asks to leave out all that is not worth learning. */
export function expectExclusions(prompt: string): void {
  for (const leftOut of [
    "proper names",
    "numbers, dates, times and symbols",
    "articles, pronouns, prepositions, conjunctions, question words, auxiliary and modal verbs, and particles",
    "interjections, fillers and greetings",
    'words that every learner meets in the first weeks at A1, such as "gut" and "gehen"',
    "anything garbled or not German",
  ]) {
    expect(prompt.split("Leave out:\n")[1]).toContain(`- ${leftOut}`);
  }
}

/** Makes "gpt-5.5" the only enabled and primary model of Extraction, which finds "sehen" and "Haus" in every story. */
export async function enableGptForStories(): Promise<void> {
  await enableModels([{ model: "gpt-5.5", task: "EXTRACTION", primary: true }]);
  await answerVocabulary(foundWords);
}

/** The address of the Stories page of the source with the identifier `id`. */
export const storiesPage = (id: string) => `/sources/${id}/stories`;

export const chooseStories = (menu: Locator) => menu.getByRole("menuitem", { name: "Stories", exact: true }).click();

/** Loads the Sources page and chooses "Stories" in the actions menu of the source named `name`. */
export async function openStories(page: Page, name: string): Promise<void> {
  await chooseStories(await openActions(page, name));
}

/** The main heading of the pages about the stories of the source named `name`. */
export const collectionHeading = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name, exact: true });

/** The address of the page of the story `storyId` at the source `sourceId`. */
export const storyPage = (sourceId: string, storyId: string) => `${storiesPage(sourceId)}/${storyId}`;

export const storyTable = (page: Page) => page.getByRole("table", { name: "Source content", exact: true });
export const storyLinks = (page: Page) => storyTable(page).getByRole("link");
export const storyLink = (page: Page, title: string) =>
  storyTable(page).getByRole("link", { name: title, exact: true });

/** Opens "Brezel" from the Stories page of its source. */
export async function openBrezel(page: Page): Promise<void> {
  await page.goto(storiesPage(deutschLernen.id));
  await storyLink(page, "Brezel").click();
}

export const searchContent = (page: Page) => page.getByRole("searchbox", { name: "Search content", exact: true });
/** The link `name` above the heading of the pages about a source's stories. */
export const contentLink = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Content navigation", exact: true }).getByRole("link", { name, exact: true });

export const refreshCatalogue = (page: Page) => page.getByRole("button", { name: "Refresh catalogue", exact: true });
export const discovering = (page: Page) => page.getByRole("status", { name: "Discovering content", exact: true });
export const discoveryFailed = (page: Page) =>
  page.getByRole("alert").filter({ hasText: /^Content discovery failed\. Please retry\.$/ });
export const retry = (page: Page) => page.getByRole("button", { name: "Retry", exact: true });

/** The heading of a story on its page. */
export const storyHeading = (page: Page, title: string) =>
  page.getByRole("heading", { level: 2, name: title, exact: true });
export const backToStories = (page: Page) => page.getByRole("link", { name: "Back to Stories", exact: true });
export const transcriptUsed = (page: Page) => page.getByText("Transcript used", { exact: true });
export const storyVocabulary = (page: Page) => page.getByRole("list", { name: "Story vocabulary", exact: true });
/** The words a story's page lists, each with its sentences. */
export const storyWords = (page: Page) => storyVocabulary(page).getByRole("listitem");
/** What the page of a prepared story without words says in place of its vocabulary. */
export const nothingToLearn = (page: Page) =>
  page.getByText("No words worth learning were found in this story.", { exact: true });
/** Checks that exactly the words "Haus" and "sehen" are shown, each with its sentence. */
export const expectHausAndSehen = (page: Page) =>
  expect(storyWords(page)).toHaveText(["Haus Wir sehen ein Haus.", "sehen Wir sehen ein Haus."], {
    useInnerText: true,
  });
/** The status a story's page shows while the story is being prepared. */
export const preparing = (page: Page) =>
  page.getByRole("status", { name: "Preparing transcript and vocabulary", exact: true });
/** The alert that preparing a story failed, for whatever reason. */
export const preparationFailed = (page: Page) => page.getByRole("alert").filter({ hasText: /^Preparation failed: / });
export const retryPreparation = (page: Page) => page.getByRole("button", { name: "Retry preparation", exact: true });
export const notRetrieved = (page: Page) =>
  page.getByRole("alert").filter({ hasText: /^Content could not be retrieved\.$/ });

/** The notification of a failure, which begins with "An error occurred.". */
export const failureNotification = (page: Page) =>
  page
    .getByRole("region", { name: /^Notifications/ })
    .getByRole("listitem")
    .filter({ hasText: /^An error occurred\./ });
