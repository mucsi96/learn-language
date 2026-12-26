import type { Locator, Page } from "@playwright/test";
import { edges, expectNoSidewaysScrolling, expectPageFillsScreen, keepScreenAreas, pictureColor } from "../app.ts";
import {
  createGrammarCard,
  createPictures,
  createSentenceCard,
  createVocabularyCard,
  greenPictureId,
  yellowPictureId,
} from "../cards.ts";
import { createCard, createExampleImage, createLearningPartner, createSource, getReviewLogs } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { largePicture, yellowPicture } from "../pictures.ts";
import { createFinishedSession } from "../study.ts";

// A session is continued on the learner's day it was started, so the browser
// has the day the test arranges it on.
test.use({ timezoneId: "UTC" });

const continueButton = (page: Page) => page.getByRole("button", { name: "Continue study session", exact: true });
const startButton = (page: Page) => page.getByRole("button", { name: "Start study session", exact: true });
const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });
/** The pictures on the flashcard; a grammar card's gaps are images too. */
const pictures = (page: Page) => flashcard(page).getByRole("img");
const incorrectButton = (page: Page) => page.getByRole("button", { name: "Incorrect", exact: true });
const correctButton = (page: Page) => page.getByRole("button", { name: "Correct", exact: true });
const cardActions = (page: Page) => page.getByRole("button", { name: "Card actions", exact: true });
const dueCards = (page: Page) => page.getByRole("group", { name: "Due cards", exact: true });
/** The dots of the cards left in the session, in their order. */
const dots = (page: Page) => dueCards(page).getByRole("listitem");
const profileMenu = (page: Page) => page.getByRole("button", { name: "Profile menu", exact: true });

/**
 * Starts studying the source Speech A1, which holds only a sentence card with
 * the front "Könyvet olvasok." and the back "Ich lese ein Buch.".
 */
async function studySentence(page: Page): Promise<void> {
  await createSource({ id: "speech-a1", name: "Speech A1", languageLevel: "A1", cardTypes: "SPEECH" });
  await createSentenceCard({ id: "buch-lesen", german: "Ich lese ein Buch.", hungarian: "Könyvet olvasok." });
  await page.goto("/sources/speech-a1/study");
  await startButton(page).click();
  await expect(flashcard(page)).toHaveText("Könyvet olvasok.");
  await expect(correctButton(page)).toHaveCount(0);
}

/** Reveals the sentence card of `studySentence`. */
async function revealSentence(page: Page): Promise<void> {
  await flashcard(page).click();
  await expect(flashcard(page)).toHaveText("Ich lese ein Buch.");
  await expect(correctButton(page)).toBeVisible();
}

/** Where the lowest of the grading controls ends, the area of the dots included. */
async function controlsBottom(page: Page): Promise<number> {
  const controls = [incorrectButton(page), correctButton(page), cardActions(page), dueCards(page)];
  const places = await Promise.all(controls.map(edges));
  return Math.max(...places.map(({ bottom }) => bottom));
}

test("long statistics scroll below the header on a small phone", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createSource({
    id: "goethe-a1",
    name: "Goethe A1",
    languageLevel: "A1",
    cardTypes: "VOCABULARY",
    learningPartnerId: alice,
  });
  await createFinishedSession(
    { id: "8e9f0a1b-2c3d-4e5f-8a6b-7c8d9e0f1a2b", sourceId: "goethe-a1", studyMode: "WITH_PARTNER" },
    [
      { rating: 3, reviewDuration: 4000 },
      { rating: 1, reviewDuration: 7000, learningPartnerId: alice },
    ],
  );
  await page.setViewportSize({ width: 390, height: 568 });
  await page.goto("/sources/goethe-a1/study");
  await continueButton(page).click();
  const accuracy = page
    .getByRole("group", { name: "Alice statistics", exact: true })
    .getByRole("group", { name: "Accuracy", exact: true });
  await expect(accuracy).toBeVisible();
  await expect(accuracy).not.toBeInViewport();
  await expect(profileMenu(page)).toBeInViewport({ ratio: 1 });
  const before = await profileMenu(page).boundingBox();

  await page.getByRole("main").hover();
  await page.mouse.wheel(0, 5000);

  await expect(accuracy).toBeInViewport({ ratio: 1 });
  await expect(profileMenu(page)).toBeInViewport({ ratio: 1 });
  expect(await profileMenu(page).boundingBox()).toEqual(before);
});

test("revealing a card does not change the flashcard's size", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await studySentence(page);
  const hidden = await edges(flashcard(page));

  await revealSentence(page);

  expect(await edges(flashcard(page))).toEqual(hidden);
});

test("the flashcard keeps its margins on each screen", async ({ page }) => {
  const screens = [
    { width: 1440, height: 900, margin: 136 },
    { width: 1024, height: 768, margin: 16 },
    { width: 768, height: 1024, margin: 16 },
    { width: 767, height: 1024, margin: 16 },
    { width: 390, height: 844, margin: 16 },
  ];
  await studySentence(page);

  for (const { width, height, margin } of screens) {
    await page.setViewportSize({ width, height });
    // The page takes a moment to lay itself out for another size.
    await expect(async () => {
      const card = await edges(flashcard(page));
      expect(card.left).toBeCloseTo(margin);
      expect(card.right).toBeCloseTo(width - margin);
      expect(card.top).toBeCloseTo((await edges(page.getByRole("banner"))).bottom + 16);
    }).toPass({ timeout: 5000 });
  }

  await revealSentence(page);

  for (const { width, height } of screens) {
    await page.setViewportSize({ width, height });
    await expect(async () => {
      expect(await controlsBottom(page)).toBeCloseTo(height - 16);
      const { top } = await edges(incorrectButton(page));
      expect(top).toBeCloseTo((await edges(flashcard(page))).bottom + 16);
    }).toPass({ timeout: 5000 });
  }
});

test("everything is clear of the cutout on a phone held sideways", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await keepScreenAreas(page, { left: 47, right: 47, bottom: 21 });
  await studySentence(page);

  await revealSentence(page);

  const home = page.getByRole("link", { name: "Learn language", exact: true });
  for (const control of [home, profileMenu(page), incorrectButton(page), correctButton(page), cardActions(page)]) {
    const { left, right } = await edges(control);
    expect(left).toBeGreaterThanOrEqual(47);
    expect(right).toBeLessThanOrEqual(844 - 47);
  }
  const card = await edges(flashcard(page));
  expect(card.left).toBeCloseTo(63);
  expect(card.right).toBeCloseTo(844 - 63);
  expect(await controlsBottom(page)).toBeCloseTo(390 - 37);
});

test("the card and the dots stay in place when revealing and hiding", async ({ page }) => {
  await studySentence(page);

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1024, height: 768 },
  ]) {
    await page.setViewportSize(viewport);
    await expect.poll(async () => (await edges(flashcard(page))).right).toBeCloseTo(viewport.width - 16);
    const places = async () => ({ card: await edges(flashcard(page)), dots: await edges(dueCards(page)) });
    const hidden = await places();

    await revealSentence(page);
    expect(await places()).toEqual(hidden);

    await flashcard(page).click();
    await expect(flashcard(page)).toHaveText("Könyvet olvasok.");
    await expect(correctButton(page)).toHaveCount(0);
    expect(await places()).toEqual(hidden);
  }
});

/** The only card of the source Study layout: its type, how to add it, a text on its front, and whether it has a picture. */
type LayoutCard = { cardTypes: string; create: () => Promise<void>; front: string; pictured?: boolean };

/** For each card type, a card of the source Study layout, with a text on its back. */
const layoutCards: (LayoutCard & { type: string; back: string })[] = [
  {
    type: "vocabulary",
    cardTypes: "VOCABULARY",
    create: () => createVocabularyCard({ id: "layout-card", sourceId: "layout", word: "lesen", hungarian: "olvasni" }),
    front: "olvasni",
    back: "lesen",
  },
  {
    type: "sentence",
    cardTypes: "SPEECH",
    create: () =>
      createSentenceCard({
        id: "layout-card",
        sourceId: "layout",
        german: "Ich lese ein Buch.",
        hungarian: "Könyvet olvasok.",
      }),
    front: "Könyvet olvasok.",
    back: "Ich lese ein Buch.",
  },
  {
    type: "grammar",
    cardTypes: "GRAMMAR",
    create: () =>
      createGrammarCard({
        id: "layout-card",
        sourceId: "layout",
        german: "Ich [lese] ein Buch.",
        hungarian: "Könyvet olvasok.",
      }),
    front: "Könyvet olvasok.",
    back: "Ich lese ein Buch.",
  },
  {
    type: "simple",
    cardTypes: "SIMPLE",
    create: () =>
      createCard({
        id: "layout-card",
        sourceId: "layout",
        readiness: "READY",
        frontText: "What is a Pod?",
        backText: "The smallest deployable unit.",
      }),
    front: "What is a Pod?",
    back: "The smallest deployable unit.",
  },
];

/** Starts studying the source Study layout, whose only card is `card`. */
async function studyLayoutCard(page: Page, card: LayoutCard): Promise<void> {
  await createSource({ id: "layout", name: "Study layout", languageLevel: "A1", cardTypes: card.cardTypes });
  await card.create();
  await page.goto("/sources/layout/study");
  await startButton(page).click();
  await expect(flashcard(page)).toContainText(card.front);
  await expect(dots(page)).toHaveCount(1);
}

/** The browser places boxes on fractions of a pixel, so lengths match to a tenth of one. */
const tenth = 1;

/**
 * Resizes the page to `viewport`, reveals the hidden `card` and hides it again.
 * Returns where everything was while it was revealed, after checking that the
 * dots' area had not moved.
 */
async function placesWhenRevealed(
  page: Page,
  card: (typeof layoutCards)[number],
  viewport: { width: number; height: number },
) {
  await page.setViewportSize(viewport);
  // The page takes a moment to lay itself out for another size.
  await expect
    .poll(async () => {
      const { left, right } = await edges(flashcard(page));
      return left + right;
    })
    .toBeCloseTo(viewport.width);
  const hiddenDueCards = await edges(dueCards(page));

  await flashcard(page).click();
  await expect(flashcard(page)).toContainText(card.back);
  await expect(correctButton(page)).toBeVisible();

  const places = {
    card: await edges(flashcard(page)),
    incorrect: await edges(incorrectButton(page)),
    correct: await edges(correctButton(page)),
    actions: await edges(cardActions(page)),
    dueCards: await edges(dueCards(page)),
    firstDot: await edges(dots(page).first()),
  };
  expect(places.dueCards).toEqual(hiddenDueCards);
  await flashcard(page).click();
  await expect(correctButton(page)).toHaveCount(0);
  return places;
}

type Edges = Awaited<ReturnType<typeof edges>>;
const height = ({ top, bottom }: Edges) => bottom - top;
const middle = ({ top, bottom }: Edges) => (top + bottom) / 2;

/** Checks that both grading buttons have one size, at least `minHeight` pixels high. */
function expectSameSize(incorrect: Edges, correct: Edges, minHeight: number): void {
  expect(incorrect.width).toBeCloseTo(correct.width, tenth);
  expect(height(incorrect)).toBeCloseTo(height(correct), tenth);
  expect(height(incorrect)).toBeGreaterThanOrEqual(minHeight);
}

/**
 * Checks what holds on every screen: "Incorrect", "Correct" and "Card actions"
 * in one row 16 pixels below the card, up to its right edge, and the dots from
 * its left edge.
 */
function expectControlsInRow({
  card,
  incorrect,
  correct,
  actions,
  dueCards,
  firstDot,
}: Awaited<ReturnType<typeof placesWhenRevealed>>): void {
  expect(incorrect.top).toBeCloseTo(card.bottom + 16, tenth);
  expect(correct.top).toBeCloseTo(incorrect.top, tenth);
  expect(correct.left).toBeGreaterThan(incorrect.right);
  expect(actions.left).toBeGreaterThan(correct.right);
  expect(middle(actions)).toBeCloseTo(middle(correct), tenth);
  expect(actions.right).toBeCloseTo(card.right, tenth);
  expect(dueCards.left).toBeCloseTo(card.left, tenth);
  expect(firstDot.left).toBeCloseTo(card.left, tenth);
}

for (const card of layoutCards) {
  test(`the controls line up with the card on wide screens: ${card.type}`, async ({ page }) => {
    await studyLayoutCard(page, card);

    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 1024, height: 768 },
      { width: 768, height: 1024 },
    ]) {
      const places = await placesWhenRevealed(page, card, viewport);

      expectControlsInRow(places);
      expectSameSize(places.incorrect, places.correct, 48);
      expect(places.incorrect.left).toBeCloseTo(places.card.left + 0.55 * places.card.width + 16, tenth);
      expect(places.dueCards.right).toBeCloseTo(places.incorrect.left - 8, tenth);
      expect(middle(places.dueCards)).toBeCloseTo(middle(places.incorrect), tenth);
    }
  });

  test(`the controls line up with the card on narrow screens: ${card.type}`, async ({ page }) => {
    await studyLayoutCard(page, card);

    for (const viewport of [
      { width: 767, height: 1024 },
      { width: 390, height: 844 },
    ]) {
      const places = await placesWhenRevealed(page, card, viewport);

      expectControlsInRow(places);
      expectSameSize(places.incorrect, places.correct, 44);
      expect(places.incorrect.left).toBeCloseTo(places.card.left, tenth);
      expect(places.dueCards.top).toBeGreaterThanOrEqual(places.incorrect.bottom);
      expect(places.dueCards.width).toBeCloseTo(places.card.width, tenth);
    }
  });
}

test("the grading buttons are large enough to tap", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await studySentence(page);
  await revealSentence(page);

  expectSameSize(await edges(incorrectButton(page)), await edges(correctButton(page)), 44);

  await page.setViewportSize({ width: 768, height: 1024 });
  await expect(async () => {
    expect((await edges(flashcard(page))).right).toBeCloseTo(768 - 16);
    expectSameSize(await edges(incorrectButton(page)), await edges(correctButton(page)), 48);
  }).toPass({ timeout: 5000 });
});

/** A ready simple card of the source Study layout, new and due now, whose front shows `front`. */
function simpleLayoutCard({
  front,
  ...card
}: {
  id: string;
  front: string;
  frontText: string;
  backText: string;
  topic?: string;
  category?: string;
}): LayoutCard {
  return {
    cardTypes: "SIMPLE",
    create: () => createCard({ sourceId: "layout", readiness: "READY", ...card }),
    front,
  };
}

/** A ready grammar card of the source Study layout, new and due now, whose front shows `hungarian`. */
function grammarLayoutCard(card: Parameters<typeof createGrammarCard>[0] & { hungarian: string }): LayoutCard {
  return {
    cardTypes: "GRAMMAR",
    create: () => createGrammarCard({ sourceId: "layout", ...card }),
    front: card.hungarian,
  };
}

/**
 * A ready sentence card of the source Study layout, new and due now, whose
 * front shows `hungarian`, by default with a favourite yellow picture.
 */
function sentenceLayoutCard({
  pictures = [{ id: yellowPictureId, favourite: true }],
  ...card
}: Parameters<typeof createSentenceCard>[0] & { hungarian: string }): LayoutCard {
  return {
    cardTypes: "SPEECH",
    create: async () => {
      await createPictures();
      await createSentenceCard({ sourceId: "layout", pictures, ...card });
    },
    front: card.hungarian,
    pictured: true,
  };
}

const tableSentence = {
  id: "strategy-card",
  german: "Die Tabelle deckte das Thema nicht ab.",
  hungarian: "A táblázat nem fedte le a témát.",
};

/**
 * A ready vocabulary card of the source Study layout, new and due now, for the
 * verb "abdecken", whose example is `german` with a favourite yellow picture.
 */
function abdeckenLayoutCard({ id, german }: { id: string; german: string }): LayoutCard {
  return {
    cardTypes: "VOCABULARY",
    create: async () => {
      await createPictures();
      await createVocabularyCard({
        id,
        sourceId: "layout",
        word: "abdecken",
        wordType: "VERB",
        hungarian: "lefed, befed",
        english: "to cover",
        forms: ["deckt ab", "deckte ab", "hat abgedeckt"],
        examples: [
          {
            german,
            hungarian: "A táblázat nem fedte le a témát.",
            chosen: true,
            pictures: [{ id: yellowPictureId, favourite: true }],
          },
        ],
      });
    },
    front: "lefed, befed",
    pictured: true,
  };
}

/** Scrolls down by `distance` pixels with the pointer over the flashcard. */
async function scrollCard(page: Page, distance = 10_000): Promise<void> {
  await flashcard(page).hover();
  await page.mouse.wheel(0, distance);
}

/** Where the controls that never move are: the profile menu's button and "Correct". */
const fixedControls = async (page: Page) => ({
  profileMenu: await profileMenu(page).boundingBox(),
  correct: await correctButton(page).boundingBox(),
});

/** Presses "Correct" and checks that the card `cardId` was graded so, and that its answer is hidden. */
async function gradeCorrect(page: Page, cardId: string): Promise<void> {
  await correctButton(page).click();
  await expect(correctButton(page)).toHaveCount(0);
  expect(await getReviewLogs(cardId)).toEqual([expect.objectContaining({ rating: 3 })]);
}

/** The paragraphs "`text` 1" to "`text` 40", with `end` after each number. */
const paragraphs = (text: string, end = "") =>
  Array.from({ length: 40 }, (_, index) => `${text} ${index + 1}${end}`).join("\n\n");

const longText = Array(40).fill("Das ist ein ausführliches Beispiel.").join(" ");

const busyboxCommand = "kubectl run busybox --image=busybox --rm -it --restart=Never -- wget -O- 192.0.2.10:80";

/** Every screen size a card has to fit. */
const everyScreen = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 767, height: 1024 },
  { width: 390, height: 844 },
];

/**
 * Studies `card`, stored as strategy-card, on a `screen` whose top and bottom
 * the device partly keeps for itself, and checks that the card, its controls
 * and its `answer` can be seen and used without scrolling the page.
 */
async function expectCardFitsScreen(
  page: Page,
  screen: { width: number; height: number },
  card: LayoutCard,
  answer: Locator,
): Promise<void> {
  await page.setViewportSize(screen);
  await keepScreenAreas(page, { top: 24, bottom: 20 });
  await studyLayoutCard(page, card);
  const front = flashcard(page).getByText(card.front);
  await expect(front).toBeInViewport({ ratio: 1 });
  await expect(flashcard(page)).toBeInViewport({ ratio: 1 });
  if (card.pictured) await expect(pictures(page)).toBeInViewport({ ratio: 1 });
  await expect(dots(page)).toHaveAccessibleName("State: New");
  await expect(dots(page)).toBeInViewport({ ratio: 1 });

  await front.click();

  for (const control of [incorrectButton(page), correctButton(page), cardActions(page)]) {
    await expect(control).toBeInViewport({ ratio: 1 });
    expect((await edges(control)).bottom).toBeLessThanOrEqual(screen.height - 20);
  }
  const before = await fixedControls(page);
  await scrollCard(page);
  await expect(answer).toBeInViewport({ ratio: 1 });
  await expectPageFillsScreen(page);
  expect(await fixedControls(page)).toEqual(before);

  await gradeCorrect(page, "strategy-card");
}

/**
 * Studies `card`, stored as long-card, on a phone, and checks that its long back
 * scrolls inside the card until the last line of `ending` is visible, while all
 * else stays.
 */
async function expectLongCardScrolls(page: Page, card: LayoutCard, ending: Locator): Promise<void> {
  await page.setViewportSize({ width: 390, height: 844 });
  await studyLayoutCard(page, card);
  await flashcard(page).getByText(card.front, { exact: true }).click();
  await expect(correctButton(page)).toBeInViewport({ ratio: 1 });
  if (card.pictured) expect(height(await edges(pictures(page)))).toBeGreaterThan(100);
  // How far the last line is above the card's bottom edge; negative while it is below.
  const roomBelowEnding = async () => (await edges(flashcard(page))).bottom - (await edges(ending)).bottom;
  await expect(ending).toBeVisible();
  expect(await roomBelowEnding()).toBeLessThan(0);
  const before = await fixedControls(page);

  await scrollCard(page);

  await expect.poll(roomBelowEnding).toBeGreaterThanOrEqual(0);
  await expect(ending).toBeInViewport();
  await expectPageFillsScreen(page);
  expect(await fixedControls(page)).toEqual(before);

  await gradeCorrect(page, "long-card");
}

for (const screen of everyScreen) {
  test(`a simple card fits the screen: ${screen.width} by ${screen.height}`, async ({ page }) => {
    const card = simpleLayoutCard({
      id: "strategy-card",
      category: "Core Concepts - 13%",
      front: "Run a temporary interactive busybox pod",
      frontText:
        "Run a **temporary** interactive busybox pod (deleted automatically when it exits) that runs `wget -O- 192.0.2.10:80`",
      backText: [
        `\`\`\`bash\n${busyboxCommand}\n\`\`\``,
        "`--rm` deletes the pod right after it exits; `-it` shows the output interactively; `--restart=Never` sets `restartPolicy: Never` so the pod actually terminates when the command finishes (needed for `--rm` to kick in). Ideal for one-off connectivity checks and throwaway commands, e.g. `-- /bin/sh -c 'echo hello world'`.",
        "[kubectl run reference](https://kubernetes.io/docs/reference/generated/kubectl/kubectl-commands#run)",
      ].join("\n\n"),
    });

    await expectCardFitsScreen(
      page,
      screen,
      card,
      flashcard(page).getByRole("link", { name: "kubectl run reference", exact: true }),
    );
  });

  test(`a grammar card fits the screen: ${screen.width} by ${screen.height}`, async ({ page }) => {
    const card = grammarLayoutCard({
      id: "strategy-card",
      german: "Er [würde] am liebsten nach Italien reisen.",
      hungarian: "Legszívesebben Olaszországba utazna.",
    });

    await expectCardFitsScreen(page, screen, card, flashcard(page).getByText("würde", { exact: true }));
  });

  test(`a sentence card fits the screen: ${screen.width} by ${screen.height}`, async ({ page }) => {
    await expectCardFitsScreen(
      page,
      screen,
      sentenceLayoutCard(tableSentence),
      flashcard(page).getByText(tableSentence.german, { exact: true }),
    );
  });

  test(`a vocabulary card fits the screen: ${screen.width} by ${screen.height}`, async ({ page }) => {
    await expectCardFitsScreen(
      page,
      screen,
      abdeckenLayoutCard(tableSentence),
      flashcard(page).getByRole("heading", { name: "abdecken", exact: true }),
    );
  });
}

test("a long simple card scrolls inside itself on a phone", async ({ page }) => {
  const card = simpleLayoutCard({
    id: "long-card",
    front: "Run a temporary interactive busybox pod",
    frontText: "Run a **temporary** interactive busybox pod",
    backText: `${longText}\n\nEnde.`,
  });

  await expectLongCardScrolls(page, card, flashcard(page).getByText("Ende.", { exact: true }));
});

test("a long grammar card scrolls inside itself on a phone", async ({ page }) => {
  const card = grammarLayoutCard({
    id: "long-card",
    german: `${longText} Ende.`,
    hungarian: "Legszívesebben Olaszországba utazna.",
  });

  await expectLongCardScrolls(page, card, flashcard(page).getByText(/ Ende\.$/));
});

const longSentence = {
  id: "long-card",
  german: `${longText} Ende.`,
  hungarian: "A táblázat nem fedte le a témát.",
};

test("a long sentence card scrolls inside itself on a phone", async ({ page }) => {
  await expectLongCardScrolls(page, sentenceLayoutCard(longSentence), flashcard(page).getByText(/ Ende\.$/));
});

test("a long vocabulary card scrolls inside itself on a phone", async ({ page }) => {
  await expectLongCardScrolls(page, abdeckenLayoutCard(longSentence), flashcard(page).getByText(/ Ende\.$/));
});

const ckadScroll = { id: "ckad-scroll", name: "CKAD Scroll", languageLevel: "A1" };

test("a long front can be read before revealing", async ({ page }) => {
  await createSource(ckadScroll);
  await createCard({
    id: "multi-container-pods",
    sourceId: "ckad-scroll",
    readiness: "READY",
    topic: "Multi-container pods",
    category: "Workloads",
    frontText: `${paragraphs("Front line", " with descriptive explanatory text.")}\n\nEND_OF_FRONT_MARKER`,
    backText: "The answer.",
  });
  await page.setViewportSize({ width: 1000, height: 600 });
  await page.goto("/sources/ckad-scroll/study");
  await startButton(page).click();
  await expect(
    flashcard(page).getByText("Front line 1 with descriptive explanatory text.", { exact: true }),
  ).toBeInViewport({ ratio: 1 });
  const end = flashcard(page).getByText("END_OF_FRONT_MARKER", { exact: true });
  await expect(end).not.toBeInViewport();

  await scrollCard(page);

  await expect(end).toBeInViewport({ ratio: 1 });
  await expect(correctButton(page)).toHaveCount(0);
});

test("the next card starts at its top", async ({ page }) => {
  const hour = 60 * 60 * 1000;
  await createSource(ckadScroll);
  for (const { id, line, back, hoursAgo } of [
    { id: "ckad-pod", line: "Pod line", back: "The pod's answer.", hoursAgo: 2 },
    { id: "ckad-job", line: "Job line", back: "The job's answer.", hoursAgo: 1 },
  ]) {
    await createCard({
      id,
      sourceId: "ckad-scroll",
      readiness: "READY",
      frontText: paragraphs(line),
      backText: back,
      state: "REVIEW",
      reps: 3,
      stability: 10,
      difficulty: 5,
      lastReview: new Date(Date.now() - 240 * hour),
      due: new Date(Date.now() - hoursAgo * hour),
    });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/sources/ckad-scroll/study");
  await startButton(page).click();
  await flashcard(page).getByText("Pod line 1", { exact: true }).click();
  await expect(correctButton(page)).toBeVisible();
  await scrollCard(page);
  await expect(flashcard(page).getByText("The pod's answer.", { exact: true })).toBeInViewport({ ratio: 1 });

  await correctButton(page).click();

  await expect(flashcard(page).getByText("Job line 1", { exact: true })).toBeInViewport({ ratio: 1 });
});

/** Checks that nothing on the flashcard makes it scroll sideways. */
async function expectCardFitsSideways(page: Page): Promise<void> {
  await expect.poll(() => flashcard(page).evaluate((card) => card.scrollWidth - card.clientWidth)).toBe(0);
}

test("a long line of code scrolls inside its block", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await studyLayoutCard(
    page,
    simpleLayoutCard({
      id: "code-card",
      front: "Run busybox",
      frontText: "Run busybox",
      backText: `\`\`\`bash\n${busyboxCommand}\n\`\`\``,
    }),
  );
  await flashcard(page).click();
  const code = flashcard(page).getByRole("code");
  await expect(code).toHaveText(busyboxCommand);

  await expectPageFillsScreen(page);
  await expectNoSidewaysScrolling(page);
  await expectCardFitsSideways(page);
  // The line ends with "192.0.2.10:80", so that is in view once the line's end is.
  const { right } = await edges(flashcard(page));
  expect((await edges(code)).right).toBeGreaterThan(right);

  await code.hover();
  await page.mouse.wheel(10_000, 0);

  await expect.poll(async () => (await edges(code)).right).toBeLessThan(right);
  await expectCardFitsSideways(page);
});

test("long words wrap inside the card on a phone", async ({ page }) => {
  const longWord = "Rindfleischetikettierungsüberwachungsaufgabenübertragungsgesetz";
  await page.setViewportSize({ width: 390, height: 844 });
  await createSource({ id: "speech-a1", name: "Speech A1", languageLevel: "A1", cardTypes: "SPEECH" });
  await createSentenceCard({ id: "gesetz", german: `Das ${longWord} gilt.`, hungarian: "A törvény érvényes." });
  await page.goto("/sources/speech-a1/study");
  await startButton(page).click();
  await flashcard(page).click();
  await expect(flashcard(page)).toHaveText(`Das ${longWord} gilt.`);
  await expectCardFitsSideways(page);

  await studyLayoutCard(
    page,
    simpleLayoutCard({
      id: "gesetz-simple",
      category: longWord,
      topic: longWord,
      front: longWord,
      frontText: longWord,
      backText: "Ein Gesetz.",
    }),
  );
  await expect(flashcard(page).getByRole("definition")).toHaveText([longWord, longWord]);
  await expectCardFitsSideways(page);
});

test("a simple card's text starts at the top left", async ({ page }) => {
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" });
  await createCard({
    id: "ckad-pod",
    sourceId: "ckad-prep",
    readiness: "READY",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
  });
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/sources/ckad-prep/study");
  await startButton(page).click();

  const text = flashcard(page).getByText("What is a Pod?", { exact: true });
  await expect(text).toBeVisible();
  await expect(text).toHaveCSS("text-align", "start");
  const card = await edges(flashcard(page));
  const { left, top, right } = await edges(text);
  // The text has the whole card less the same padding on each side.
  expect(left - card.left).toBeCloseTo(24);
  expect(top - card.top).toBeCloseTo(24);
  expect(card.right - right).toBeCloseTo(24);
});

test("a grammar card's sentence is in the middle of the card", async ({ page }) => {
  await createSource({ id: "grammar-a1", name: "Grammar A1", languageLevel: "A1", cardTypes: "GRAMMAR" });
  await createGrammarCard({ id: "buch-lesen", german: "Ich [lese] ein Buch.", hungarian: "Könyvet olvasok." });
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/sources/grammar-a1/study");
  await startButton(page).click();

  const translation = flashcard(page).getByText("Könyvet olvasok.", { exact: true });
  const sentence = flashcard(page).getByRole("paragraph");
  await expect(translation).toBeVisible();
  const card = await edges(flashcard(page));

  const expectInMiddle = async () => {
    for (const text of [translation, sentence]) {
      await expect(text).toHaveCSS("text-align", "center");
      const { left, right } = await edges(text);
      expect((left + right) / 2).toBeCloseTo((card.left + card.right) / 2, tenth);
    }
    const { top } = await edges(translation);
    const { bottom } = await edges(sentence);
    expect((top + bottom) / 2).toBeCloseTo(middle(card), tenth);
  };
  await expectInMiddle();

  await flashcard(page).click();
  await expect(sentence).toHaveText("Ich lese ein Buch.");
  await expectInMiddle();
});

test("a grammar card's topic stays at the top of the card", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await studyLayoutCard(
    page,
    grammarLayoutCard({
      id: "topic-card",
      grammarTopic: "Präsens",
      hint: "lesen",
      german: "Ich [lese] ein Buch.",
      hungarian: "Könyvet olvasok.",
    }),
  );

  const card = await edges(flashcard(page));
  const topic = await edges(flashcard(page).getByText("Präsens", { exact: true }));
  const hint = await edges(flashcard(page).getByText("lesen", { exact: true }));
  const sentence = await edges(flashcard(page).getByRole("paragraph"));
  expect(topic.top - card.top).toBeCloseTo(24);
  // The other texts are in the middle of what is left 12 pixels below the topic.
  const roomAbove = hint.top - (topic.bottom + 12);
  expect(roomAbove).toBeGreaterThan(100);
  expect(roomAbove).toBeCloseTo(card.bottom - 24 - sentence.bottom, tenth);
});

test("a grammar card's long gap is no wider than the card on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await studyLayoutCard(
    page,
    grammarLayoutCard({
      id: "gap-card",
      german: "Er sagt, [dass er am liebsten sofort nach Italien reisen würde].",
      hungarian: "Azt mondja, hogy legszívesebben azonnal Olaszországba utazna.",
    }),
  );

  await expect(flashcard(page).getByRole("img", { name: "Gap", exact: true })).toBeVisible();
  await expectCardFitsSideways(page);
});

/** The share of the flashcard's width that pictures take on wide screens. */
const pictureShare = 0.55;

/** Checks that nothing on the flashcard, nor the flashcard itself, has more content than it shows without scrolling. */
async function expectNothingToScroll(page: Page): Promise<void> {
  await expect
    .poll(() =>
      flashcard(page).evaluate(
        (card) =>
          [card, ...card.querySelectorAll("*")].filter((element) => {
            const { overflowX, overflowY } = getComputedStyle(element);
            const scrolls = (overflow: string) => overflow === "auto" || overflow === "scroll";
            return (
              (scrolls(overflowX) && element.scrollWidth > element.clientWidth) ||
              (scrolls(overflowY) && element.scrollHeight > element.clientHeight)
            );
          }).length,
      ),
    )
    .toBe(0);
}

/** Checks that the flashcard's only picture fills the left part of the card up to its edges, undistorted. */
async function expectPictureFillsLeftPart(page: Page): Promise<void> {
  const card = await edges(flashcard(page));
  const picture = await edges(pictures(page));
  expect(picture.left).toBeCloseTo(card.left, tenth);
  expect(picture.top).toBeCloseTo(card.top, tenth);
  expect(height(picture)).toBeCloseTo(height(card), tenth);
  expect(picture.width).toBeCloseTo(pictureShare * card.width, tenth);
  await expect(pictures(page)).toHaveCSS("object-fit", "cover");
}

/**
 * Checks that `text` starts near the top of the area to the right of the
 * pictures, and is centred in it from left to right.
 */
async function expectNearTopOfTextArea(page: Page, text: Locator): Promise<void> {
  await expect(text).toBeVisible();
  await expect(text).toHaveCSS("text-align", "center");
  const card = await edges(flashcard(page));
  const { left, top, right } = await edges(text);
  const areaLeft = card.left + pictureShare * card.width;
  expect(left).toBeGreaterThanOrEqual(areaLeft);
  expect((left + right) / 2).toBeCloseTo((areaLeft + card.right) / 2, tenth);
  expect(top - card.top).toBeGreaterThanOrEqual(40);
  expect(top - card.top).toBeLessThanOrEqual(80);
}

/**
 * Checks on wide screens that the yellow picture of the revealed card fills its
 * left part, and that nothing on it needs scrolling.
 */
async function expectPictureBesideText(page: Page): Promise<void> {
  expect(await pictureColor(pictures(page))).toBe(yellowPicture.color);

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 768, height: 1024 },
  ]) {
    await page.setViewportSize(viewport);
    // The page takes a moment to lay itself out for another size.
    await expect(async () => {
      const { left, right } = await edges(flashcard(page));
      expect(left + right).toBeCloseTo(viewport.width);
      await expectPictureFillsLeftPart(page);
    }).toPass({ timeout: 5000 });
    await expectNothingToScroll(page);
  }
}

test("the picture fills the left part of a sentence card", async ({ page }) => {
  await studyLayoutCard(page, sentenceLayoutCard(tableSentence));
  await flashcard(page).click();
  await expect(flashcard(page)).toHaveText(tableSentence.german);

  await expectPictureBesideText(page);
});

test("the picture fills the left part of a vocabulary card", async ({ page }) => {
  await studyLayoutCard(page, abdeckenLayoutCard(tableSentence));
  await flashcard(page).click();
  await expect(flashcard(page).getByRole("heading", { name: "abdecken", exact: true })).toBeVisible();

  await expectPictureBesideText(page);
});

test("a long text scrolls beside its picture", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await studyLayoutCard(page, sentenceLayoutCard(longSentence));
  await flashcard(page).click();
  const sentence = flashcard(page).getByText(/ Ende\.$/);
  await expect(sentence).toBeVisible();
  const card = await edges(flashcard(page));
  const picture = await edges(pictures(page));
  expect((await edges(sentence)).bottom).toBeGreaterThan(card.bottom);

  await page.mouse.move(card.right - 100, middle(card));
  await page.mouse.wheel(0, 10_000);

  // "Ende." is on the sentence's last line.
  await expect.poll(async () => (await edges(sentence)).bottom).toBeLessThanOrEqual(card.bottom);
  await expect(sentence).toBeInViewport();
  expect(await edges(pictures(page))).toEqual(picture);
  await expectPictureFillsLeftPart(page);
});

test("the sentence starts near the top on a wide screen", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await createSource({ id: "speech-a1", name: "Speech A1", languageLevel: "A1", cardTypes: "SPEECH" });
  await createPictures();
  await createSentenceCard({
    id: "buch-lesen",
    german: "Ich lese ein Buch.",
    hungarian: "Könyvet olvasok.",
    pictures: [{ id: yellowPictureId, favourite: true }],
  });
  await page.goto("/sources/speech-a1/study");
  await startButton(page).click();

  await expectNearTopOfTextArea(page, flashcard(page).getByText("Könyvet olvasok.", { exact: true }));

  await flashcard(page).click();

  await expectNearTopOfTextArea(page, flashcard(page).getByText("Ich lese ein Buch.", { exact: true }));
});

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" };

test("the word starts near the top on a wide screen", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await createSource(goetheA1);
  await createPictures();
  await createVocabularyCard({
    id: "bleiben-maradni",
    word: "bleiben",
    wordType: "VERB",
    hungarian: "maradni",
    examples: [
      {
        german: "Wir bleiben zu Hause.",
        hungarian: "Otthon maradunk.",
        chosen: true,
        pictures: [{ id: yellowPictureId, favourite: true }],
      },
    ],
  });
  await page.goto("/sources/goethe-a1/study");
  await startButton(page).click();

  const wordType = flashcard(page).getByText("Ige", { exact: true });
  const front = flashcard(page).getByRole("heading", { name: "maradni", exact: true });
  await expectNearTopOfTextArea(page, front);
  expect((await edges(wordType)).top).toBeGreaterThanOrEqual((await edges(front)).bottom);

  await flashcard(page).click();

  const back = flashcard(page).getByRole("heading", { name: "bleiben", exact: true });
  await expectNearTopOfTextArea(page, back);
  expect((await edges(wordType)).top).toBeGreaterThanOrEqual((await edges(back)).bottom);
});

/**
 * Starts studying the source Goethe A1 on a `screen` whose top and bottom the
 * device partly keeps for itself. Its only card is `id` for "die Entscheidung",
 * whose example is `german` with a favourite picture as large as a photo.
 */
async function studyEntscheidung(
  page: Page,
  screen: { width: number; height: number },
  { id, german }: { id: string; german: string },
): Promise<void> {
  const pictureId = "c3d4e5f6-1a2b-4c3d-9e8f-7a6b5c4d3e2f";
  await page.setViewportSize(screen);
  await keepScreenAreas(page, { top: 24, bottom: 20 });
  await createSource(goetheA1);
  await createExampleImage({ id: pictureId, png: largePicture.png });
  await createVocabularyCard({
    id,
    sourcePageNumber: 1,
    word: "die Entscheidung",
    wordType: "NOUN",
    gender: "FEMININE",
    hungarian: "döntés",
    english: "decision",
    forms: ["die Entscheidungen"],
    examples: [
      {
        german,
        hungarian: "Ma egy fontos döntést kell hoznunk.",
        chosen: true,
        pictures: [{ id: pictureId, favourite: true }],
      },
    ],
  });
  await page.goto("/sources/goethe-a1/study");
  await startButton(page).click();
  // The picture's own size counts only once it is loaded.
  expect(await pictureColor(pictures(page))).toBe(largePicture.color);
}

const meaning = (page: Page) => flashcard(page).getByRole("heading", { name: "döntés", exact: true });
const decision = "Wir müssen heute eine wichtige Entscheidung treffen.";

for (const screen of [
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
]) {
  test(`vocabulary study fits between the status bar and the home bar: ${screen.width} by ${screen.height}`, async ({
    page,
  }) => {
    /** Checks that `texts` and the picture are entirely visible without scrolling the card or the page. */
    const expectAllVisible = async (texts: Locator[]) => {
      for (const part of [...texts, pictures(page)]) await expect(part).toBeInViewport({ ratio: 1 });
      await expectNothingToScroll(page);
      await expectPageFillsScreen(page);
    };
    await studyEntscheidung(page, screen, { id: "layout-card", german: decision });
    await expectAllVisible([
      meaning(page),
      flashcard(page).getByText("Főnév", { exact: true }),
      flashcard(page).getByText("Ma egy fontos döntést kell hoznunk.", { exact: true }),
    ]);

    await meaning(page).click();

    await expectAllVisible([
      flashcard(page).getByRole("heading", { name: "die Entscheidung", exact: true }),
      flashcard(page).getByText("Főnév", { exact: true }),
      flashcard(page).getByText("die Entscheidungen", { exact: true }),
      flashcard(page).getByText(decision, { exact: true }),
    ]);
    await expect(correctButton(page)).toBeInViewport({ ratio: 1 });
    expect((await edges(correctButton(page))).bottom).toBeLessThanOrEqual(screen.height - 20);

    await scrollCard(page);

    await expectPageFillsScreen(page);
    expect((await edges(profileMenu(page))).top).toBeGreaterThanOrEqual(24);

    await profileMenu(page).click();

    await expect(page.getByRole("menuitem", { name: "Settings", exact: true })).toBeVisible();
  });
}

test("a long vocabulary card's picture scrolls with the text on a phone", async ({ page }) => {
  const german = Array(12).fill(decision).join(" ");
  await studyEntscheidung(page, { width: 390, height: 844 }, { id: "long-layout-card", german });
  await meaning(page).click();
  const sentence = flashcard(page).getByText(german, { exact: true });
  await expect(sentence).toBeVisible();
  await expect(pictures(page)).toBeInViewport({ ratio: 1 });
  const picture = await edges(pictures(page));
  expect(height(picture)).toBeGreaterThanOrEqual(160);
  const distanceToText = (await edges(sentence)).top - picture.top;
  const before = await fixedControls(page);

  await scrollCard(page);

  await expect(async () => {
    const { top } = await edges(pictures(page));
    expect(top).toBeLessThan(0);
    expect((await edges(sentence)).top - top).toBeCloseTo(distanceToText, tenth);
    expect((await edges(sentence)).bottom).toBeLessThanOrEqual((await edges(flashcard(page))).bottom);
  }).toPass({ timeout: 5000 });
  await expectPageFillsScreen(page);
  expect(await fixedControls(page)).toEqual(before);
  await expect(correctButton(page)).toBeInViewport({ ratio: 1 });

  await scrollCard(page, -10_000);

  await expect.poll(() => edges(pictures(page))).toEqual(picture);
  await expect(pictures(page)).toBeInViewport({ ratio: 1 });
});

/** Checks that `text` is the last thing on the flashcard, right above its bottom padding. */
async function expectAtBottomOfCard(page: Page, text: Locator): Promise<void> {
  const card = await edges(flashcard(page));
  const { top, bottom } = await edges(text);
  expect(card.bottom - bottom).toBeCloseTo(24, tenth);
  expect(top).toBeGreaterThan(middle(card));
}

test("a short text leaves the rest of the card to the picture on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await studyLayoutCard(page, sentenceLayoutCard(tableSentence));

  const sentence = flashcard(page).getByText(tableSentence.hungarian, { exact: true });
  const card = await edges(flashcard(page));
  const picture = await edges(pictures(page));
  expect(picture.top).toBeCloseTo(card.top, tenth);
  expect(picture.left).toBeCloseTo(card.left, tenth);
  expect(picture.width).toBeCloseTo(card.width, tenth);
  // Only the text's own padding is between the picture and the sentence.
  expect((await edges(sentence)).top - picture.bottom).toBeCloseTo(24, tenth);
  await expect(pictures(page)).toHaveCSS("object-fit", "cover");
  await expectAtBottomOfCard(page, sentence);
  await expectNothingToScroll(page);
});

test("a sentence without a picture keeps its place", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await createSource({ id: "speech-a1", name: "Speech A1", languageLevel: "A1", cardTypes: "SPEECH" });
  await createSentenceCard({ id: "guten-abend", german: "Guten Abend!", hungarian: "Jó estét!" });
  await page.goto("/sources/speech-a1/study");
  await startButton(page).click();

  const sentence = flashcard(page).getByText("Jó estét!", { exact: true });
  await expectNearTopOfTextArea(page, sentence);
  // The sentence is all there is on the card, so the rest of it is empty.
  await expect(flashcard(page)).toHaveText("Jó estét!");
  await expect(pictures(page)).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });

  await expect(() => expectAtBottomOfCard(page, sentence)).toPass({ timeout: 5000 });
  await expect(flashcard(page)).toHaveText("Jó estét!");
  await expect(pictures(page)).toHaveCount(0);
});

test("a sentence keeps its place while its picture is loading", async ({ page }) => {
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/images/*", async (route) => {
    await answering;
    await route.fallback();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await studyLayoutCard(page, sentenceLayoutCard(tableSentence));
  const sentence = flashcard(page).getByText(tableSentence.hungarian, { exact: true });
  const whileLoading = await edges(sentence);
  await expectAtBottomOfCard(page, sentence);

  answer();

  expect(await pictureColor(pictures(page))).toBe(yellowPicture.color);
  expect(await edges(sentence)).toEqual(whileLoading);
});

test("several pictures share the picture's place equally", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await studyLayoutCard(
    page,
    sentenceLayoutCard({
      ...tableSentence,
      pictures: [
        { id: yellowPictureId, favourite: true },
        { id: greenPictureId, favourite: true },
      ],
    }),
  );
  await expect(pictures(page)).toHaveCount(2);
  const places = async () => ({
    card: await edges(flashcard(page)),
    first: await edges(pictures(page).first()),
    second: await edges(pictures(page).last()),
  });

  // One below the other beside the text.
  const wide = await places();
  for (const picture of [wide.first, wide.second]) {
    expect(picture.left).toBeCloseTo(wide.card.left, tenth);
    expect(picture.width).toBeCloseTo(pictureShare * wide.card.width, tenth);
    expect(height(picture)).toBeCloseTo(height(wide.card) / 2, tenth);
  }
  expect(wide.second.top).toBeCloseTo(wide.first.bottom, tenth);

  await page.setViewportSize({ width: 390, height: 844 });

  // Side by side above the text.
  await expect(async () => {
    const { card, first, second } = await places();
    for (const picture of [first, second]) {
      expect(picture.top).toBeCloseTo(card.top, tenth);
      expect(picture.width).toBeCloseTo(card.width / 2, tenth);
    }
    expect(second.left).toBeCloseTo(first.right, tenth);
    expect(height(second)).toBeCloseTo(height(first), tenth);
  }).toPass({ timeout: 5000 });
});
