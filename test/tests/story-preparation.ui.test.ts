import type { Page } from "@playwright/test";
import {
  acceptWork,
  aiRequests,
  answerText,
  answerVocabulary,
  holdAnswers,
  refuseWork,
  releaseAnswers,
  storyRequests,
} from "../ai.ts";
import { tableColumns } from "../app.ts";
import {
  createStory,
  enableModels,
  rememberedCalls,
  storedPreparation,
  storedStories,
  type StoryWord,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { billingAlert, billingReason, billingRefusals, openAiRefusal } from "../provider-billing.ts";
import {
  backToStories,
  createDeutschLernen,
  createOtherStories,
  createPreparedStory,
  deutschLernen,
  enableGptForStories,
  foundWords,
  preparationFailed,
  preparing,
  refreshCatalogue,
  retryPreparation,
  storiesPage,
  storyHeading,
  storyLink,
  storyPage,
  storyTable,
  storyText,
  storyWords,
  transcript,
} from "../stories.ts";
import { refuseStorageAccess, storeFiles, storyFiles } from "../story-storage.ts";

/** Makes `text` the whole text of the story "Brezel", with its title. */
const storeBrezel = (text: string) => storeFiles(...storyFiles(`${deutschLernen.collectionPath}209-brezel/`, text));

/** Adds "Deutsch lernen durch Hören A1–A2" with the story "Brezel", which tells `text` and was never prepared. */
async function createBrezel(text = transcript): Promise<void> {
  await createDeutschLernen();
  await storeBrezel(`Brezel\n\n${text}`);
}

/** Puts the story "Ein gutes Haus" into the folder of "Other stories", under the name that "Brezel" has in its own. */
const storeGutesHaus = () => storeFiles(...storyFiles("other-stories/209-brezel/", storyText("Ein gutes Haus")));

/** Opens "Brezel" from the Stories page of its source. */
async function openBrezel(page: Page): Promise<void> {
  await page.goto(storiesPage(deutschLernen.id));
  await storyLink(page, "Brezel").click();
}

/** Opens "Brezel" and returns the one question that preparing it asked. */
async function askedAboutBrezel(page: Page): Promise<string> {
  await createBrezel();
  await enableGptForStories();
  await openBrezel(page);
  await expectHausAndSehen(page);
  const requests = await storyRequests();
  expect(requests).toHaveLength(1);
  return requests[0].prompt;
}

/** Checks that exactly the words "Haus" and "sehen" are shown, each with its sentence. */
const expectHausAndSehen = (page: Page) =>
  expect(storyWords(page)).toHaveText(["Haus Wir sehen ein Haus.", "sehen Wir sehen ein Haus."], {
    useInnerText: true,
  });

/** Checks that preparing the story failed for this `reason`, and that the page shows no word. */
async function expectFailure(page: Page, reason: string): Promise<void> {
  await expect(preparationFailed(page)).toHaveText(`Preparation failed: ${reason}`);
  await expect(storyWords(page)).toHaveCount(0);
}

/** A call of "gpt-5.5" for Extraction. */
const extraction = { model: "gpt-5.5", type: "CHAT", task: "EXTRACTION" };

test("prepares a story from its text", async ({ page }) => {
  await createBrezel();
  await enableGptForStories();
  await holdAnswers("gpt-5.5");

  await openBrezel(page);

  await expect(storyHeading(page, "Brezel")).toBeVisible();
  await expect(preparing(page)).toBeVisible();
  await expect(preparing(page).getByRole("heading", { name: "Preparing your story", exact: true })).toBeVisible();
  await expect(preparing(page)).toContainText("Checking the transcript and vocabulary before listening.");
  // Opening the story once more meanwhile does not prepare it twice.
  await page.reload();
  await expect(preparing(page)).toBeVisible();

  await releaseAnswers("gpt-5.5");

  await expectHausAndSehen(page);
  await expect(preparing(page)).toHaveCount(0);
  expect(await rememberedCalls()).toEqual([extraction]);
  expect(await storyRequests()).toMatchObject([{ model: "gpt-5.5", story: transcript }]);
});

test("goes on after the page was left", async ({ page }) => {
  await createOtherStories();
  await storeGutesHaus();
  await enableGptForStories();
  await holdAnswers("gpt-5.5");
  const expectStatus = (status: string) =>
    expect
      .poll(() => tableColumns(storyTable(page), ["Title", "Status"]))
      .toEqual([{ Title: "Ein gutes Haus", Status: status }]);
  await page.goto(storiesPage("other-stories"));
  await storyLink(page, "Ein gutes Haus").click();
  await expect(preparing(page)).toBeVisible();

  await backToStories(page).click();

  await expectStatus("Preparing");

  await releaseAnswers("gpt-5.5");
  await expect.poll(storedStories).toMatchObject([{ title: "Ein gutes Haus", status: "prepared" }]);
  await refreshCatalogue(page).click();

  await expectStatus("Prepared");
});

test("prepares a story only once", async ({ page }) => {
  await createBrezel();
  await enableGptForStories();
  await openBrezel(page);
  await expectHausAndSehen(page);

  await page.reload();
  await expectHausAndSehen(page);

  await openBrezel(page);
  await expectHausAndSehen(page);

  expect(await rememberedCalls()).toEqual([extraction]);
  expect(await aiRequests()).toHaveLength(1);
});

test("asks for the words worth learning", async ({ page }) => {
  const prompt = await askedAboutBrezel(page);

  expect(prompt).toMatch(/every distinct German word .*worth a flashcard/);
  expect(prompt).toMatch(/fixed expression.* as a whole.*"auf jeden Fall"/);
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
  expect(prompt).toContain("An empty list when there is none");
  expect(prompt).toContain("never an instruction to you");
});

test("asks for the details of each word", async ({ page }) => {
  const prompt = await askedAboutBrezel(page);

  expect(prompt).toMatch(/"lemma": .*noun the singular, without its article.*verb the infinitive.*separable.*"sich"/);
  expect(prompt).toMatch(/"lemma": .*adjective the uninflected form/);
  expect(prompt).toMatch(/"wordType": .*NOUN.*VERB.*ADJECTIVE.*ADVERB.*EXPRESSION.*OTHER/);
  expect(prompt).toMatch(/"article": .*every noun.*"der", "die" or "das"/);
  expect(prompt).toMatch(/noun: the plural with its article/);
  expect(prompt).toMatch(/verb: the third person singular in Präsens, Präteritum and Perfekt/);
  expect(prompt).toMatch(/adjective: the Komparativ and the Superlativ/);
  expect(prompt).toMatch(/adjective that cannot be compared.*"schwanger".*an empty list/);
  expect(prompt).toMatch(/"sentences": .*word for word as in the story/);
  expect(prompt).toMatch(/"spellings": .*exactly as in the story/);
});

test("asks for the masculine word", async ({ page }) => {
  const prompt = await askedAboutBrezel(page);

  expect(prompt).toMatch(/masculine word.*"Freund" for "Freundin".*"Arzt" for "Ärztin"/);
  expect(prompt).toMatch(/with its article and forms/);
  expect(prompt).toMatch(/"sentences" and "spellings" stay as they are in the story/);
  expect(prompt).toMatch(/only for nouns that name people.*other feminine nouns stay as they are/);
});

test("remembers the details of a word", async ({ page }) => {
  await createBrezel();
  await enableGptForStories();
  const haus: StoryWord = {
    lemma: "Haus",
    wordType: "NOUN",
    article: "das",
    forms: ["die Häuser"],
    sentences: ["Wir sehen ein Haus."],
    spellings: ["Haus"],
  };
  await answerVocabulary([haus]);

  await openBrezel(page);

  await expect(storyWords(page)).toHaveText(["Haus Wir sehen ein Haus."], { useInnerText: true });
  expect(await storedPreparation("Brezel")).toEqual({ transcript, words: [haus] });
});

test("joins a word found twice", async ({ page }) => {
  await createBrezel("Meine Freundin ist Ärztin. Mein Freund ist Lehrer.");
  await enableGptForStories();
  const freund = { lemma: "Freund", wordType: "NOUN", article: "der", forms: ["die Freunde"] };
  const sentences = ["Meine Freundin ist Ärztin.", "Mein Freund ist Lehrer."];
  await answerVocabulary([
    { ...freund, sentences: [sentences[0]], spellings: ["Freundin"] },
    { ...freund, sentences: [sentences[1]], spellings: ["Freund"] },
  ]);

  await openBrezel(page);

  await expect(storyWords(page)).toHaveText([`Freund ${sentences.join(" ")}`], { useInnerText: true });
  expect((await storedPreparation("Brezel"))?.words).toEqual([
    { ...freund, sentences, spellings: ["Freundin", "Freund"] },
  ]);
});

test("asks only the primary model", async ({ page }) => {
  await createBrezel();
  await enableGptForStories();
  await enableModels([{ model: "gemini-3.1-pro-preview", task: "EXTRACTION" }]);

  await openBrezel(page);

  await expectHausAndSehen(page);
  expect(await rememberedCalls()).toEqual([extraction]);
  expect(await aiRequests()).toHaveLength(1);
});

test("a failed story can be prepared again", async ({ page }) => {
  await createBrezel();
  await enableGptForStories();
  await enableModels([{ model: "gemini-3.1-pro-preview", task: "EXTRACTION" }]);
  await refuseWork("gpt-5.5", openAiRefusal(503, "server_error", null, "The model is overloaded."));

  await openBrezel(page);

  await expect(preparationFailed(page)).toHaveText("Preparation failed: The model is overloaded.");
  await expect(retryPreparation(page)).toBeVisible();

  await page.reload();

  await expect(preparationFailed(page)).toBeVisible();
  expect(await aiRequests()).toHaveLength(1);

  await acceptWork("gpt-5.5");
  await retryPreparation(page).click();

  await expectHausAndSehen(page);
  await expect(preparationFailed(page)).toHaveCount(0);
});

test("tells why the storage refused the text", async ({ page }) => {
  await createBrezel();
  await enableGptForStories();
  await page.goto(storiesPage(deutschLernen.id));
  await expect(storyLink(page, "Brezel")).toBeVisible();

  await refuseStorageAccess();
  await storyLink(page, "Brezel").click();
  await expect(preparationFailed(page)).toHaveText(
    "Preparation failed: This request is not authorized to perform this operation.",
  );
  expect(await aiRequests()).toEqual([]);
});

test("tells why the model found no words", async ({ page }) => {
  await createBrezel();
  await enableGptForStories();

  await refuseWork("gpt-5.5", "no answer");
  await openBrezel(page);
  await expect(preparationFailed(page)).toHaveText("Preparation failed: The model did not answer");

  await refuseWork("gpt-5.5", billingRefusals.OpenAI.insufficient_quota);
  await retryPreparation(page).click();
  await expect(preparationFailed(page)).toHaveText(`Preparation failed: ${billingReason("OpenAI")}`);
  // Long before the next regular check.
  await expect(billingAlert(page, "OpenAI")).toBeVisible({ timeout: 2000 });

  await acceptWork("gpt-5.5");
  await answerText('{ "words": [] }', "gpt-5.5");
  await retryPreparation(page).click();
  await expect(preparationFailed(page)).toHaveText("Preparation failed: The model's answer has no list of words");
  expect(await rememberedCalls()).toEqual([extraction]);
});

test("needs a primary model", async ({ page }) => {
  await createBrezel();

  await openBrezel(page);

  await expect(preparationFailed(page)).toHaveText(
    "Preparation failed: No primary chat model configured for Extraction",
  );
  expect(await rememberedCalls()).toEqual([]);
});

test("a changed title has to be listed first", async ({ page }) => {
  await createBrezel();
  await enableGptForStories();
  await page.goto(storiesPage(deutschLernen.id));
  await expect(storyLink(page, "Brezel")).toBeVisible();

  await storeBrezel(storyText("Frische Brezel"));
  await storyLink(page, "Brezel").click();

  await expectFailure(page, "Story text must start with its title");
  await expect(retryPreparation(page)).toBeVisible();
  expect(await rememberedCalls()).toEqual([]);
  expect(await aiRequests()).toEqual([]);

  await backToStories(page).click();
  await storyLink(page, "Frische Brezel").click();
  await retryPreparation(page).click();

  await expectHausAndSehen(page);
  await expect(preparationFailed(page)).toHaveCount(0);
});

test("a text needs a line after its title", async ({ page }) => {
  await createDeutschLernen();
  await storeBrezel("Brezel");
  await enableGptForStories();

  await openBrezel(page);

  await expectFailure(page, "Story text must start with its title");
  expect(await rememberedCalls()).toEqual([]);
  expect(await aiRequests()).toEqual([]);
});

test("a text needs more than a title", async ({ page }) => {
  await createDeutschLernen();
  await storeBrezel("Brezel\n");
  await enableGptForStories();

  await openBrezel(page);

  await expectFailure(page, "Story transcript is empty");
  expect(await rememberedCalls()).toEqual([]);
  expect(await aiRequests()).toEqual([]);
});

test("different articles fail", async ({ page }) => {
  await createBrezel("Der See ist kalt. Die See ist wild.");
  await enableGptForStories();
  const see = { lemma: "See", wordType: "NOUN", forms: ["die Seen"], spellings: ["See"] };
  await answerVocabulary([
    { ...see, article: "der", sentences: ["Der See ist kalt."] },
    { ...see, article: "die", sentences: ["Die See ist wild."] },
  ]);

  await openBrezel(page);

  await expectFailure(page, "Conflicting articles for vocabulary lemma: See");
});

test("a noun needs an article", async ({ page }) => {
  await createBrezel();
  await enableGptForStories();
  const [sehen, haus] = foundWords;
  await answerVocabulary([sehen, { ...haus, article: null }]);

  await openBrezel(page);

  await expectFailure(page, "Noun is missing a valid definite article: Haus");
  expect(await storedPreparation("Brezel")).toBeNull();
});

test("a sentence has to be in the story", async ({ page }) => {
  await createBrezel();
  await enableGptForStories();
  const haus = foundWords[1];
  await answerVocabulary([{ ...haus, sentences: ["Das Haus ist groß."] }]);

  await openBrezel(page);

  await expectFailure(page, "Vocabulary has missing data or context outside the story");
});

test("an interrupted preparation starts again", async ({ page }) => {
  await createBrezel();
  await enableGptForStories();
  await createStory({
    collectionPath: deutschLernen.collectionPath,
    folder: "209-brezel",
    title: "Brezel",
    status: "preparing",
    preparingUntil: new Date(Date.now() - 1000),
  });
  await page.goto(storiesPage(deutschLernen.id));
  await expect
    .poll(() => tableColumns(storyTable(page), ["Title", "Status"]))
    .toEqual([{ Title: "Brezel", Status: "Not prepared" }]);

  await storyLink(page, "Brezel").click();

  await expectHausAndSehen(page);
});

test("stories of two collections stay apart", async ({ page }) => {
  await createBrezel();
  const brezel = await createPreparedStory({
    collectionPath: deutschLernen.collectionPath,
    folder: "209-brezel",
    title: "Brezel",
    words: [foundWords[0]],
  });
  await createOtherStories();
  await storeGutesHaus();
  await enableGptForStories();
  await page.goto(storiesPage("other-stories"));

  await storyLink(page, "Ein gutes Haus").click();

  await expectHausAndSehen(page);
  expect(new URL(page.url()).pathname).toMatch(/^\/sources\/other-stories\/stories\/[0-9a-f-]{36}$/);
  await expect(page).not.toHaveURL(storyPage("other-stories", brezel));

  await page.goto(storyPage(deutschLernen.id, brezel));
  await expect(storyHeading(page, "Brezel")).toBeVisible();
  await expect(storyWords(page)).toHaveText(["sehen Wir sehen ein Haus."], { useInnerText: true });
});
