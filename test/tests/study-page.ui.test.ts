import { randomUUID } from "node:crypto";
import { expect, test } from "../fixtures.ts";
import type { Page } from "@playwright/test";
import {
  createCard,
  createCardsWithStates,
  createReviewLog,
  createStudySession,
  getCardFromDb,
  getCardSchedulingFromDb,
  getReviewLogs,
  getReviewLogsByCardId,
  query,
} from "../db.ts";
import { expectNoSidewaysScrolling, getImageColor, getImageContent } from "../app.ts";
import { whilePaused } from "../pod.ts";
import { blueImage, greenImage, redImage, uploadMockImage, yellowImage } from "../storage.ts";

(["NEW", "LEARNING", "REVIEW", "RELEARNING"] as const).forEach((state) => {
  (["Correct", "Incorrect"] as const).forEach((button) => {
    test(`v6 scheduling preserves stored ${state} progress when grading ${button}`, async ({ page }) => {
      const now = new Date();
      const lastReview = new Date(now.getTime() - 3 * 86400000);
      const cardId = `v6-${state}-${button}`;
      await createCard({
        cardId,
        sourceId: "goethe-a1",
        sourcePageNumber: 1,
        data: {
          word: "lernen",
          type: "VERB",
          translation: { en: "learn", hu: "tanulni", ch: "lerne" },
        },
        state,
        stability: state === "NEW" ? 0 : 10,
        difficulty: state === "NEW" ? 0 : 5,
        reps: state === "NEW" ? 0 : 3,
        lastReview,
        elapsedDays: 99,
        scheduledDays: 2,
        learningSteps: state === "LEARNING" ? 1 : 0,
      });

      await page.goto("/sources/goethe-a1/study");
      await expect(page.getByRole("button", { name: "Start study session" })).toBeVisible();
      await page.clock.setFixedTime(now);
      await page.getByRole("button", { name: "Start study session" }).click();
      await page.getByRole("article", { name: "Flashcard" }).getByRole("heading", { name: "tanulni" }).click();
      const saved = page.waitForResponse(
        (response) => response.url().includes(`/api/card/${cardId}`) && response.request().method() === "PUT",
      );
      await page.getByRole("button", { name: button, exact: true }).click();
      const response = await saved;
      expect(response.ok()).toBe(true);
      const payload = response.request().postDataJSON();
      expect(payload.elapsedDays).toBe(state === "NEW" ? 0 : 3);
      expect(payload.reps).toBe(state === "NEW" ? 1 : 4);
      expect(new Date(payload.lastReview).getTime()).toBe(now.getTime());
      expect(payload.rating).toBe(button === "Correct" ? 3 : 1);
      const expectedState =
        button === "Incorrect"
          ? state === "REVIEW" || state === "RELEARNING"
            ? "RELEARNING"
            : "LEARNING"
          : state === "NEW"
            ? "LEARNING"
            : "REVIEW";
      expect(payload.state).toBe(expectedState);
      const stored = await getCardFromDb(cardId);
      expect(stored.state).toBe(expectedState);
      expect(stored.reps).toBe(payload.reps);
      const logs = await getReviewLogsByCardId(cardId);
      expect(logs).toHaveLength(1);
      expect(logs[0]!.rating).toBe(payload.rating);
    });
  });
});

test("study page shows start button initially", async ({ page }) => {
  await page.goto("/sources/goethe-a1/study");

  await expect(page.getByRole("heading", { name: "Ready to study?" })).toBeVisible();
  await expect(page.getByText("Click start to begin your study session.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Start study session" })).toBeVisible();
});

test("study session shows continue button when returning same day", async ({ page }) => {
  await createCard({
    cardId: "bleiben-maradni",
    sourceId: "goethe-a1",
    sourcePageNumber: 5,
    data: {
      word: "bleiben",
      type: "VERB",
      translation: { en: "to stay", hu: "maradni", ch: "bliibe" },
    },
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });
  await expect(flashcard.getByRole("heading", { name: "maradni" })).toBeVisible();

  expect(page.url()).not.toContain("session=");

  await page.reload();

  await expect(page.getByRole("heading", { name: "Welcome back!" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue study session" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Start study session" })).not.toBeVisible();

  await page.getByRole("button", { name: "Continue study session" }).click();

  await expect(flashcard.getByRole("heading", { name: "maradni" })).toBeVisible();
});

test("study page initial state", async ({ page }) => {
  const image1 = uploadMockImage(yellowImage);
  const image2 = uploadMockImage(greenImage);
  await createCard({
    cardId: "abfahren-elindulni",
    sourceId: "goethe-a1",
    sourcePageNumber: 9,
    data: {
      word: "abfahren",
      type: "VERB",
      gender: "NEUTER",
      forms: ["fährt ab", "fuhr ab", "abgefahren"],
      translation: { en: "to leave", hu: "elindulni, elhagyni", ch: "abfahra, verlah" },
      examples: [
        {
          de: "Wir fahren um zwölf Uhr ab.",
          hu: "Tizenkét órakor indulunk.",
          en: "We leave at twelve o'clock.",
          ch: "Mir fahred am zwöufi ab.",
          images: [{ id: image1, isFavorite: true }],
        },
        {
          de: "Wann fährt der Zug ab?",
          hu: "Mikor indul a vonat?",
          en: "When does the train leave?",
          ch: "Wänn fahrt dr",
          isSelected: true,
          images: [{ id: image2, isFavorite: true }],
        },
      ],
    },
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });
  await expect(flashcard.getByRole("heading", { level: 2, name: "elindulni, elhagyni" })).toBeVisible();
  await expect(flashcard.getByRole("heading", { level: 2, name: "abfahren" })).not.toBeVisible();
  await expect(flashcard.getByLabel("Word type")).toHaveText("Ige");
  await expect(page.getByRole("listitem").first().getByLabel("State: New")).toBeVisible();
  await expect(flashcard.getByText("Gender: Neuter", { exact: true })).not.toBeVisible();
  await expect(flashcard.getByText("fährt ab")).not.toBeVisible();
  await expect(flashcard.getByText("fuhr ab")).not.toBeVisible();
  await expect(flashcard.getByText("abgefahren")).not.toBeVisible();
  await expect(flashcard.getByText("Tizenkét órakor indulunk.")).not.toBeVisible();
  await expect(flashcard.getByText("Mikor indul a vonat?")).toBeVisible();
  await expect(flashcard.getByRole("img", { name: "Wir fahren um zwölf Uhr ab." })).not.toBeVisible();
  await expect(flashcard.getByRole("img", { name: "Mikor indul a vonat?" })).toBeVisible();
  const imageContent = await getImageContent(flashcard.getByRole("img", { name: "Mikor indul a vonat?" }));
  expect(await getImageColor(page, imageContent)).toBe("green");
});

test("study page revealed state", async ({ page }) => {
  const image1 = uploadMockImage(yellowImage);
  const image2 = uploadMockImage(greenImage);
  await createCard({
    cardId: "abfahren-elindulni",
    sourceId: "goethe-a1",
    sourcePageNumber: 9,
    data: {
      word: "abfahren",
      type: "VERB",
      gender: "NEUTER",
      forms: ["fährt ab", "fuhr ab", "abgefahren"],
      translation: { en: "to leave", hu: "elindulni, elhagyni", ch: "abfahra, verlah" },
      examples: [
        {
          de: "Wir fahren um zwölf Uhr ab.",
          hu: "Tizenkét órakor indulunk.",
          en: "We leave at twelve o'clock.",
          ch: "Mir fahred am zwöufi ab.",
          images: [{ id: image1, isFavorite: true }],
        },
        {
          de: "Wann fährt der Zug ab?",
          hu: "Mikor indul a vonat?",
          en: "When does the train leave?",
          ch: "Wänn fahrt dr",
          isSelected: true,
          images: [{ id: image2, isFavorite: true }],
        },
      ],
    },
    state: "LEARNING",
  });

  // Navigate to study page
  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });
  await flashcard.getByText("elindulni, elhagyni", { exact: true }).click();

  await expect(flashcard.getByText("abfahren", { exact: true })).toBeVisible();
  await expect(flashcard.getByText("elindulni, elhagyni")).not.toBeVisible();
  await expect(flashcard.getByText("abfahra, verlah")).not.toBeVisible();
  await expect(flashcard.getByLabel("Word type")).toHaveText("Ige");
  await expect(page.getByRole("listitem").first().getByLabel("State: Learning")).toBeVisible();
  await expect(flashcard.getByText("Gender: Neuter", { exact: true })).toBeVisible();
  await expect(flashcard.getByText("fährt ab")).toBeVisible();
  await expect(flashcard.getByText("fuhr ab")).toBeVisible();
  await expect(flashcard.getByText("abgefahren")).toBeVisible();
  await expect(flashcard.getByText("Wir fahren um zwölf Uhr ab.")).not.toBeVisible();
  await expect(flashcard.getByText("Wann fährt der Zug ab?")).toBeVisible();
  await expect(flashcard.getByText("Mikor indul a vonat?")).not.toBeVisible();

  const imageContent = await getImageContent(flashcard.getByRole("img", { name: "Wann fährt der Zug ab?" }));
  expect(await getImageColor(page, imageContent)).toBe("green");
  await expect(page.getByRole("button", { name: "Incorrect" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Correct", exact: true })).toBeVisible();
});

test("grading buttons visibility after reveal", async ({ page }) => {
  await createCard({
    cardId: "bewerten-ertekelni",
    sourceId: "goethe-a1",
    sourcePageNumber: 40,
    data: {
      word: "bewerten",
      type: "VERB",
      forms: ["bewertet", "bewertete", "bewertet"],
      translation: { en: "to grade", hu: "értékelni", ch: "bewerte" },
      examples: [
        {
          de: "Ich bewerte die Karte.",
          hu: "Értékelem a kártyát.",
          en: "I grade the card.",
          ch: "Ich bewerte d'Charte.",
          isSelected: true,
        },
      ],
    },
    state: "LEARNING",
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });

  // Initially grading buttons should not be visible
  await expect(page.getByRole("button", { name: "Incorrect" })).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Correct", exact: true })).not.toBeVisible();

  // Click to reveal the card
  await flashcard.getByRole("heading", { name: "értékelni" }).click();

  // Now grading buttons should be visible
  await expect(page.getByRole("button", { name: "Incorrect" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Correct", exact: true })).toBeVisible();
});

test("incorrect button functionality", async ({ page }) => {
  // Create two cards for testing
  await createCard({
    cardId: "wiederholen-ismetelni",
    sourceId: "goethe-a1",
    sourcePageNumber: 42,
    data: {
      word: "wiederholen",
      type: "VERB",
      forms: ["wiederholt", "wiederholte", "wiederholt"],
      translation: { en: "to repeat", hu: "ismételni", ch: "widerhole" },
      examples: [
        {
          de: "Ich wiederhole das Wort.",
          hu: "Ismételem a szót.",
          en: "I repeat the word.",
          ch: "Ich widerhole s'Wort.",
          isSelected: true,
        },
      ],
    },
  });

  await createCard({
    cardId: "nachste-kovetkezo",
    sourceId: "goethe-a1",
    sourcePageNumber: 43,
    data: {
      word: "nächste",
      type: "ADJECTIVE",
      translation: { en: "next", hu: "következő", ch: "nöchsti" },
      examples: [
        {
          de: "Die nächste Karte.",
          hu: "A következő kártya.",
          en: "The next card.",
          ch: "Di nöchsti Charte.",
          isSelected: true,
        },
      ],
    },
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });

  // Verify first card is showing
  await expect(flashcard.getByRole("heading", { name: "ismételni" })).toBeVisible();

  // Reveal the card
  await flashcard.getByRole("heading", { name: "ismételni" }).click();

  // Click Incorrect button
  await page.getByRole("button", { name: "Incorrect" }).click();

  // Verify next card is loaded and card is no longer revealed
  await expect(flashcard.getByRole("heading", { name: "következő" })).toBeVisible();
  await expect(flashcard.getByRole("heading", { name: "ismételni" })).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Incorrect" })).not.toBeVisible();

  const reviewLogs = await getReviewLogsByCardId("wiederholen-ismetelni");
  expect(reviewLogs).toEqual([expect.objectContaining({ cardId: "wiederholen-ismetelni", rating: 1 })]);
});

test("correct button functionality", async ({ page }) => {
  await createCard({
    cardId: "gut-jo",
    sourceId: "goethe-a1",
    sourcePageNumber: 46,
    data: {
      word: "gut",
      type: "ADJECTIVE",
      translation: { en: "good", hu: "jó", ch: "guet" },
      examples: [
        {
          de: "Das ist gut.",
          hu: "Ez jó.",
          en: "This is good.",
          ch: "Das isch guet.",
          isSelected: true,
        },
      ],
    },
  });

  await createCard({
    cardId: "dritte-harmadik",
    sourceId: "goethe-a1",
    sourcePageNumber: 47,
    data: {
      word: "dritte",
      type: "ADJECTIVE",
      translation: { en: "third", hu: "harmadik", ch: "dritti" },
      examples: [
        {
          de: "Die dritte Karte.",
          hu: "A harmadik kártya.",
          en: "The third card.",
          ch: "Di dritti Charte.",
          isSelected: true,
        },
      ],
    },
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });

  // Verify first card is showing
  await expect(flashcard.getByRole("heading", { name: "jó" })).toBeVisible();

  // Reveal the card
  await flashcard.getByRole("heading", { name: "jó" }).click();

  // Click Correct button
  await page.getByRole("button", { name: "Correct", exact: true }).click();

  // Verify next card is loaded
  await expect(flashcard.getByRole("heading", { name: "harmadik" })).toBeVisible();
  await expect(flashcard.getByRole("heading", { name: "jó" })).not.toBeVisible();

  const reviewLogs = await getReviewLogsByCardId("gut-jo");
  expect(reviewLogs).toEqual([expect.objectContaining({ cardId: "gut-jo", rating: 3 })]);
});

test("grading card updates database", async ({ page }) => {
  await createCard({
    cardId: "datenbank-adatbazis",
    sourceId: "goethe-a1",
    sourcePageNumber: 50,
    data: {
      word: "datenbank",
      type: "NOUN",
      gender: "FEMININE",
      translation: { en: "database", hu: "adatbázis", ch: "Datebank" },
      examples: [
        {
          de: "Die Datenbank wird aktualisiert.",
          hu: "Az adatbázis frissül.",
          en: "The database is updated.",
          ch: "D'Datebank wird aktualisiert.",
          isSelected: true,
        },
      ],
    },
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });

  // Reveal the card
  await flashcard.getByRole("heading", { name: "adatbázis" }).click();

  // Click Correct button
  await page.getByRole("button", { name: "Correct", exact: true }).click();

  await expect(async () => {
    const card = await getCardFromDb("datenbank-adatbazis");
    expect(card.state).toBe("LEARNING");
    expect(card.reps).toBe(1);
    expect(card.stability).toBeGreaterThan(0.0);
    expect(card.difficulty).toBeGreaterThan(0.0);
  }).toPass();
});

test("grading card creates review log", async ({ page }) => {
  await createCard({
    cardId: "protokoll-naplo",
    sourceId: "goethe-a1",
    sourcePageNumber: 52,
    data: {
      word: "protokoll",
      type: "NOUN",
      gender: "NEUTER",
      translation: { en: "log", hu: "napló", ch: "Protokoll" },
      examples: [
        {
          de: "Das Protokoll wird erstellt.",
          hu: "A napló létrejön.",
          en: "The log is created.",
          ch: "S'Protokoll wird erstellt.",
          isSelected: true,
        },
      ],
    },
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });

  await flashcard.getByRole("heading", { name: "napló" }).click();
  await page.getByRole("button", { name: "Correct", exact: true }).click();

  await expect(async () => {
    const reviewLogs = await getReviewLogsByCardId("protokoll-naplo");
    expect(reviewLogs).toHaveLength(1);
    expect(reviewLogs[0]!.cardId).toBe("protokoll-naplo");
    expect(reviewLogs[0]!.rating).toBe(3);
    expect(reviewLogs[0]!.state).toBe("LEARNING");
    expect(reviewLogs[0]!.stability).toBeGreaterThan(0.0);
    expect(reviewLogs[0]!.difficulty).toBeGreaterThan(0.0);
    expect(reviewLogs[0]!.learningPartnerId).toBeNull();
  }).toPass();
});

test("grading with no next card shows empty state", async ({ page }) => {
  await createCard({
    cardId: "letzte-utolso",
    sourceId: "goethe-a1",
    sourcePageNumber: 51,
    data: {
      word: "letzte",
      type: "ADJECTIVE",
      translation: { en: "last", hu: "utolsó", ch: "letscht" },
      examples: [
        {
          de: "Die letzte Karte.",
          hu: "Az utolsó kártya.",
          en: "The last card.",
          ch: "Di letscht Charte.",
          isSelected: true,
        },
      ],
    },
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });

  await expect(page.getByRole("listitem").first().getByLabel("State: New")).toBeVisible();
  await flashcard.getByRole("heading", { name: "utolsó" }).click();
  await page.getByRole("button", { name: "Correct", exact: true }).click();

  await expect(page.getByRole("listitem").first().getByLabel("State: Learning")).toBeVisible();
  await flashcard.getByRole("heading", { name: "utolsó" }).click();
  await page.getByRole("button", { name: "Correct", exact: true }).click();

  // Should show empty state
  await expect(page.getByText("All caught up!")).toBeVisible();
  await expect(page.getByText("No cards are due for review right now.")).toBeVisible();
  await expect(page.getByText("Great job keeping up with your studies! 🎉")).toBeVisible();
});

test("cards with in review readiness not shown on study page", async ({ page }) => {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 86400000);

  // Create a card that has IN_REVIEW readiness status
  await createCard({
    cardId: randomUUID(),
    sourceId: "goethe-a1",
    data: {
      word: "verstehen",
      type: "VERB",
      translation: { en: "to understand", hu: "érteni", ch: "verstah" },
    },
    due: yesterday,
    readiness: "IN_REVIEW",
  });

  // Create a card that is ready for review
  await createCard({
    cardId: randomUUID(),
    sourceId: "goethe-a1",
    data: {
      word: "lernen",
      type: "VERB",
      translation: { en: "to learn", hu: "tanulni", ch: "lerne" },
    },
    state: "REVIEW",
    due: yesterday,
  });

  // Navigate to the study page
  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const progress = page.getByRole("group", { name: "Due cards", exact: true });
  await expect(progress.getByRole("img", { name: "State: Review", exact: true })).toHaveCount(1);
  await expect(progress.getByRole("img", { name: "State: New", exact: true })).toHaveCount(0);
  await expect(page.getByRole("listitem").first().getByLabel("State: Review")).toBeVisible();
});

// Legacy's "today" is the test code's local day, which the browser shares on
// the legacy suite's UTC runners; the test code runs in UTC (playwright.config.ts).
test.describe(() => {
  test.use({ timezoneId: "UTC" });

  test("cards due later today are included but cards due tomorrow are not", async ({ page }) => {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 86400000);
    const endOfToday = new Date(now);
    endOfToday.setHours(23, 59, 0, 0);
    const tomorrow = new Date(now.getTime() + 86400000);

    await createCard({
      cardId: "jetzt-most",
      sourceId: "goethe-a1",
      sourcePageNumber: 60,
      data: {
        word: "jetzt",
        type: "ADVERB",
        translation: { en: "now", hu: "most", ch: "jetzt" },
      },
      due: yesterday,
    });

    await createCard({
      cardId: "spater-kesobb",
      sourceId: "goethe-a1",
      sourcePageNumber: 61,
      data: {
        word: "später",
        type: "ADVERB",
        translation: { en: "later", hu: "később", ch: "spöter" },
      },
      due: endOfToday,
    });

    await createCard({
      cardId: "morgen-holnap",
      sourceId: "goethe-a1",
      sourcePageNumber: 62,
      data: {
        word: "morgen",
        type: "ADVERB",
        translation: { en: "tomorrow", hu: "holnap", ch: "morn" },
      },
      due: tomorrow,
    });

    // Grading a NEW card Correct schedules it 10 minutes ahead on the browser
    // clock. Near midnight that lands in tomorrow, after the server's day
    // cutoff, and the card drops out of the queue. Hold the browser clock at
    // least 30 minutes before the day ends so the grades stay within today.
    const startOfTomorrow = new Date(now);
    startOfTomorrow.setHours(24, 0, 0, 0);
    await page.clock.setFixedTime(new Date(Math.min(now.getTime(), startOfTomorrow.getTime() - 30 * 60000)));

    await page.goto("/sources/goethe-a1/study");
    await page.getByRole("button", { name: "Start study session" }).click();

    const flashcard = page.getByRole("article", { name: "Flashcard" });

    await expect(flashcard.getByRole("heading", { name: "most" })).toBeVisible();
    await flashcard.getByRole("heading", { name: "most" }).click();
    await page.getByRole("button", { name: "Correct", exact: true }).click();

    await expect(flashcard.getByRole("heading", { name: "később" })).toBeVisible();
    await flashcard.getByRole("heading", { name: "később" }).click();
    await page.getByRole("button", { name: "Correct", exact: true }).click();

    await expect(flashcard.getByRole("heading", { name: "most" })).toBeVisible();
    await flashcard.getByRole("heading", { name: "most" }).click();
    await page.getByRole("button", { name: "Correct", exact: true }).click();

    await expect(flashcard.getByRole("heading", { name: "később" })).toBeVisible();
    await flashcard.getByRole("heading", { name: "később" }).click();
    await page.getByRole("button", { name: "Correct", exact: true }).click();

    await expect(page.getByText("All caught up!")).toBeVisible();
    await expect(flashcard.getByRole("heading", { name: "holnap" })).not.toBeVisible();
  });
});

test("most recently reviewed card moves to back of queue", async ({ page }) => {
  const now = new Date();
  const threeDaysAgo = new Date(now.getTime() - 3 * 86400000);
  const twoDaysAgo = new Date(now.getTime() - 2 * 86400000);
  const yesterday = new Date(now.getTime() - 86400000);

  await createCard({
    cardId: "erste-elso2",
    sourceId: "goethe-a1",
    sourcePageNumber: 62,
    data: {
      word: "erste",
      type: "ADJECTIVE",
      translation: { en: "first", hu: "első", ch: "erschti" },
    },
    state: "LEARNING",
    due: threeDaysAgo,
    stability: 0.4,
    difficulty: 5.0,
    learningSteps: 1,
    lastReview: threeDaysAgo,
  });

  await createCard({
    cardId: "zweite-masodik3",
    sourceId: "goethe-a1",
    sourcePageNumber: 63,
    data: {
      word: "zweite",
      type: "ADJECTIVE",
      translation: { en: "second", hu: "második", ch: "zwöiti" },
    },
    state: "LEARNING",
    due: twoDaysAgo,
    stability: 0.4,
    difficulty: 5.0,
    learningSteps: 1,
    lastReview: twoDaysAgo,
  });

  await createCard({
    cardId: "dritte-harmadik2",
    sourceId: "goethe-a1",
    sourcePageNumber: 64,
    data: {
      word: "dritte",
      type: "ADJECTIVE",
      translation: { en: "third", hu: "harmadik", ch: "dritti" },
    },
    state: "LEARNING",
    due: yesterday,
    stability: 0.4,
    difficulty: 5.0,
    learningSteps: 1,
    lastReview: yesterday,
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });

  await expect(flashcard.getByRole("heading", { name: "első" })).toBeVisible();

  await flashcard.getByRole("heading", { name: "első" }).click();
  await page.getByRole("button", { name: "Incorrect" }).click();

  await expect(flashcard.getByRole("heading", { name: "második" })).toBeVisible();

  await flashcard.getByRole("heading", { name: "második" }).click();
  await page.getByRole("button", { name: "Incorrect" }).click();

  await expect(flashcard.getByRole("heading", { name: "harmadik" })).toBeVisible();

  await flashcard.getByRole("heading", { name: "harmadik" }).click();
  await page.getByRole("button", { name: "Incorrect" }).click();

  await expect(flashcard.getByRole("heading", { name: "első" })).toBeVisible();
});

test("card graded with Incorrect reappears after other due cards", async ({ page }) => {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 86400000);

  await createCard({
    cardId: "wiederkommen-visszajonni",
    sourceId: "goethe-a1",
    sourcePageNumber: 65,
    data: {
      word: "wiederkommen",
      type: "VERB",
      translation: { en: "to come back", hu: "visszajönni", ch: "zruggcho" },
    },
    due: yesterday,
  });

  await createCard({
    cardId: "warten-varni",
    sourceId: "goethe-a1",
    sourcePageNumber: 66,
    data: {
      word: "warten",
      type: "VERB",
      translation: { en: "to wait", hu: "várni", ch: "warte" },
    },
    due: yesterday,
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });

  await expect(flashcard.getByRole("heading", { name: "visszajönni" })).toBeVisible();

  await flashcard.getByRole("heading", { name: "visszajönni" }).click();
  await page.getByRole("button", { name: "Incorrect" }).click();

  await expect(flashcard.getByRole("heading", { name: "várni" })).toBeVisible();

  await flashcard.getByRole("heading", { name: "várni" }).click();
  await page.getByRole("button", { name: "Correct", exact: true }).click();

  await expect(flashcard.getByRole("heading", { name: "visszajönni" })).toBeVisible();
});

/** Legacy "skip button moves card to back without grading", shared with its "@phone" variant. */
async function skipCardWithoutGrading(page: Page): Promise<void> {
  await createCard({
    cardId: "uberspringen-atugrani",
    sourceId: "goethe-a1",
    sourcePageNumber: 46,
    data: {
      word: "überspringen",
      type: "VERB",
      translation: { en: "to skip", hu: "átugrani", ch: "überspringe" },
      examples: [
        {
          de: "Ich überspringe die Frage.",
          hu: "Átugrom a kérdést.",
          en: "I skip the question.",
          ch: "Ich überspringe d Frag.",
          isSelected: true,
        },
      ],
    },
  });

  await createCard({
    cardId: "warten-varni2",
    sourceId: "goethe-a1",
    sourcePageNumber: 47,
    data: {
      word: "warten",
      type: "VERB",
      translation: { en: "to wait", hu: "várni", ch: "warte" },
      examples: [
        {
          de: "Ich warte hier.",
          hu: "Itt várok.",
          en: "I wait here.",
          ch: "Ich warte da.",
          isSelected: true,
        },
      ],
    },
  });
  const schedulingBefore = await getCardSchedulingFromDb("uberspringen-atugrani");

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });

  await expect(flashcard.getByRole("heading", { name: "átugrani" })).toBeVisible();

  await flashcard.getByRole("heading", { name: "átugrani" }).click();

  await page.getByRole("button", { name: "Card actions" }).click();
  await page.getByRole("menuitem", { name: "Skip Card" }).click();

  await expect(flashcard.getByRole("heading", { name: "várni" })).toBeVisible();
  await expect(flashcard.getByRole("heading", { name: "átugrani" })).not.toBeVisible();

  const reviewLogs = await getReviewLogsByCardId("uberspringen-atugrani");
  expect(reviewLogs).toEqual([]);

  const skippedCard = await getCardFromDb("uberspringen-atugrani");
  expect(skippedCard.state).toBe("NEW");
  expect(skippedCard.reps).toBe(0);
  expect((skippedCard as Record<string, unknown>).lapses).toBeUndefined();
  // Stricter than legacy: no scheduling column changed.
  expect(await getCardSchedulingFromDb("uberspringen-atugrani")).toEqual(schedulingBefore);

  await flashcard.getByRole("heading", { name: "várni" }).click();
  await page.getByRole("button", { name: "Correct", exact: true }).click();

  await expect(flashcard.getByRole("heading", { name: "átugrani" })).toBeVisible();
}

test("skip button moves card to back without grading", async ({ page }) => {
  await skipCardWithoutGrading(page);
});

// Target-only tests of spec scenarios no legacy test covers.

test("skip button moves card to back without grading @phone", async ({ page }) => {
  await skipCardWithoutGrading(page);
  await expectNoSidewaysScrolling(page);
});

test("card actions hidden until reveal", async ({ page }) => {
  await createCard({
    cardId: "bewerten-ertekelni",
    sourceId: "goethe-a1",
    data: { word: "bewerten", type: "VERB", translation: { hu: "értékelni" } },
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });
  await expect(flashcard.getByRole("heading", { name: "értékelni" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Card actions" })).not.toBeVisible();

  await flashcard.getByRole("heading", { name: "értékelni" }).click();
  await expect(page.getByRole("button", { name: "Card actions" })).toBeVisible();

  await page.getByRole("button", { name: "Card actions" }).click();
  await expect(page.getByRole("menuitem", { name: "Skip Card" })).toBeVisible();
  await expect(flashcard.getByRole("heading", { name: "bewerten" })).toBeVisible();
});

test("study page title", async ({ page }) => {
  await page.goto("/sources/goethe-a1/study");
  await expect(page).toHaveTitle("Study | Learn language");
});

test("start with nothing due shows all caught up", async ({ page }) => {
  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  await expect(page.getByRole("heading", { name: "All caught up!" })).toBeVisible();
  await expect(page.getByText("No cards are due for review right now.")).toBeVisible();
  await expect(page.getByText("Great job keeping up with your studies! 🎉")).toBeVisible();
  await expect(page.getByRole("article", { name: "Flashcard" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Correct", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Incorrect" })).toHaveCount(0);
});

test("continue shows the welcome back texts", async ({ page }) => {
  await createStudySession({ sourceId: "goethe-a1", cardIds: [] });

  await page.goto("/sources/goethe-a1/study");

  await expect(page.getByRole("heading", { name: "Welcome back!" })).toBeVisible();
  await expect(page.getByText("You have an ongoing study session from today.", { exact: true })).toBeVisible();
  const continueButton = page.getByRole("button", { name: "Continue study session" });
  await expect(continueButton).toBeVisible();
  await expect(continueButton).toHaveText("Continue");
  await expect(page.getByRole("heading", { name: "Ready to study?" })).toHaveCount(0);
});

test("a session of another source does not count", async ({ page }) => {
  await createStudySession({ sourceId: "goethe-a2", cardIds: [] });

  await page.goto("/sources/goethe-a1/study");

  await expect(page.getByRole("heading", { name: "Ready to study?" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Start study session" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Welcome back!" })).toHaveCount(0);
});

test("returning without reloading", async ({ page }) => {
  await createCard({
    cardId: "bleiben-maradni",
    sourceId: "goethe-a1",
    data: { word: "bleiben", type: "VERB", translation: { hu: "maradni" } },
  });
  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();
  await expect(page.getByRole("article", { name: "Flashcard" }).getByRole("heading", { name: "maradni" })).toBeVisible();

  await page.getByRole("link", { name: "Learn language" }).click();
  await expect(page).toHaveURL("/");
  await page.getByRole("group", { name: "Goethe A1", exact: true }).getByRole("link").click();

  await expect(page).toHaveURL("/sources/goethe-a1/study");
  await expect(page.getByRole("heading", { name: "Welcome back!" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue study session" })).toBeVisible();
});

test("check failure falls back to the start state", async ({ page }) => {
  await whilePaused("db", async () => {
    await page.goto("/sources/goethe-a1/study");

    // The server answers 503 once its database pool gives up waiting (5 s).
    await expect(page.getByRole("heading", { name: "Ready to study?" })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("button", { name: "Start study session" })).toBeVisible();
    await expect(page.getByText(/^An error occurred\. Http failure response for .*: 503 /)).toBeVisible();
  });
});

test("noun word type chip", async ({ page }) => {
  await createCard({
    cardId: "datenbank-adatbazis",
    sourceId: "goethe-a1",
    data: {
      word: "datenbank",
      type: "NOUN",
      gender: "FEMININE",
      translation: { en: "database", hu: "adatbázis", ch: "Datebank" },
      examples: [
        {
          de: "Die Datenbank wird aktualisiert.",
          hu: "Az adatbázis frissül.",
          isSelected: true,
        },
      ],
    },
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });
  await expect(flashcard.getByLabel("Word type")).toHaveText("Főnév");
  await expect(flashcard.getByText("Gender: Feminine")).toHaveCount(0);

  await flashcard.getByRole("heading", { name: "adatbázis" }).click();

  await expect(flashcard.getByRole("heading", { level: 2, name: "datenbank" })).toBeVisible();
  await expect(flashcard.getByLabel("Word type")).toHaveText("Főnév");
  await expect(flashcard.getByText("Gender: Feminine")).toHaveCount(1);
  await expect(flashcard.getByText("Die Datenbank wird aktualisiert.")).toBeVisible();
  await expect(flashcard.getByText("Az adatbázis frissül.")).not.toBeVisible();
});

test("queue of two new cards", async ({ page }) => {
  await createCard({
    cardId: "gut-jo",
    sourceId: "goethe-a1",
    data: { word: "gut", type: "ADJECTIVE", translation: { hu: "jó" } },
  });
  await createCard({
    cardId: "dritte-harmadik",
    sourceId: "goethe-a1",
    data: { word: "dritte", type: "ADJECTIVE", translation: { hu: "harmadik" } },
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const queue = page.getByRole("group", { name: "Due cards" }).getByRole("list", { name: "Study queue" });
  const items = queue.getByRole("listitem");
  await expect(items).toHaveCount(2);
  await expect(items.nth(0).getByRole("img", { name: "State: New" })).toBeVisible();
  await expect(items.nth(1).getByRole("img", { name: "State: New" })).toBeVisible();
  await expect(items.nth(0)).toHaveAttribute("aria-current", "step");
  await expect(items.nth(1)).not.toHaveAttribute("aria-current", "step");
});

test("large study queues keep all dots within a bounded grading area", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await createCardsWithStates("goethe-a1", [{ state: "NEW", count: 100, due_date: new Date(Date.now() - 86400000) }]);

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();
  const progress = page.getByRole("group", { name: "Due cards", exact: true });
  await expect(progress.getByRole("img", { name: "State: New", exact: true })).toHaveCount(50);
  const dimensions = await progress.evaluate((element) => ({
    width: element.clientWidth,
    height: element.clientHeight,
    scrollHeight: element.scrollHeight,
    scrollWidth: element.scrollWidth,
  }));
  expect(dimensions.width).toBeGreaterThan(200);
  expect(dimensions.height).toBeLessThanOrEqual(60);
  expect(dimensions.height).toBeGreaterThan(8);
  expect(dimensions.scrollHeight).toBeGreaterThanOrEqual(dimensions.height);
  expect(dimensions.scrollWidth).toBe(dimensions.width);
  await expect(page.getByRole("button", { name: "Goethe A1" })).toBeInViewport();
});

test("study grading area shows one labeled dot per due card in each state", async ({ page }) => {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 86400000);
  await createCardsWithStates("goethe-a1", [
    { state: "NEW", count: 3, due_date: yesterday },
    { state: "LEARNING", count: 2, due_date: yesterday },
    { state: "REVIEW", count: 1, due_date: yesterday },
    { state: "RELEARNING", count: 4, due_date: yesterday },
  ]);

  // Navigate to the study page
  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const progress = page.getByRole("group", { name: "Due cards", exact: true });
  await expect(progress.getByRole("img", { name: "State: New", exact: true })).toHaveCount(3);
  await expect(progress.getByRole("img", { name: "State: Learning", exact: true })).toHaveCount(2);
  await expect(progress.getByRole("img", { name: "State: Review", exact: true })).toHaveCount(1);
  await expect(progress.getByRole("img", { name: "State: Relearning", exact: true })).toHaveCount(4);
  await expect(progress).toHaveText("");
});

test("study dots update after changing source", async ({ page }) => {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 86400000);
  // Create cards in two different sources with different states
  await createCardsWithStates("goethe-a1", [
    { state: "NEW", count: 3, due_date: yesterday },
    { state: "LEARNING", count: 2, due_date: yesterday },
  ]);

  await createCardsWithStates("goethe-a2", [
    { state: "NEW", count: 1, due_date: yesterday },
    { state: "LEARNING", count: 4, due_date: yesterday },
  ]);

  // Navigate to the first source
  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const progress = page.getByRole("group", { name: "Due cards", exact: true });
  await expect(progress.getByRole("img", { name: "State: New", exact: true })).toHaveCount(3);
  await expect(progress.getByRole("img", { name: "State: Learning", exact: true })).toHaveCount(2);

  // Open the source selector dropdown
  await page.getByRole("button", { name: "Goethe A1" }).click();

  // Select the second source
  await page.getByRole("menuitem", { name: "Goethe A2" }).click();

  // Click start button for new source
  await page.getByRole("button", { name: "Start study session" }).click();

  await expect(progress.getByRole("img", { name: "State: New", exact: true })).toHaveCount(1);
  await expect(progress.getByRole("img", { name: "State: Learning", exact: true })).toHaveCount(4);
});

test("study progress dots disappear when the last review card is completed", async ({ page }) => {
  await createCard({
    cardId: "dot-progress-review",
    sourceId: "goethe-a1",
    state: "REVIEW",
    stability: 10,
    difficulty: 5,
    reps: 3,
    lastReview: new Date(Date.now() - 3 * 86400000),
    data: {
      word: "lernen",
      type: "VERB",
      translation: { en: "learn", hu: "tanulni", ch: "lerne" },
    },
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();
  const progress = page.getByRole("group", { name: "Due cards", exact: true });
  await expect(progress.getByRole("img", { name: "State: Review", exact: true })).toHaveCount(1);
  await page.getByRole("article", { name: "Flashcard" }).getByRole("heading", { name: "tanulni" }).click();
  await page.getByRole("button", { name: "Correct", exact: true }).click();
  await expect(page.getByRole("heading", { name: "All caught up!" })).toBeVisible();
  await expect(progress.getByRole("img")).toHaveCount(0);
});

test("only favorite images of the selected example", async ({ page }) => {
  const otherExampleImage = uploadMockImage(blueImage);
  const favorite1 = uploadMockImage(yellowImage);
  const notFavorite = uploadMockImage(redImage);
  const favorite2 = uploadMockImage(greenImage);
  await createCard({
    cardId: "abfahren-elindulni",
    sourceId: "goethe-a1",
    sourcePageNumber: 9,
    data: {
      word: "abfahren",
      type: "VERB",
      translation: { hu: "elindulni, elhagyni" },
      examples: [
        {
          de: "Wir fahren um zwölf Uhr ab.",
          hu: "Tizenkét órakor indulunk.",
          images: [{ id: otherExampleImage, isFavorite: true }],
        },
        {
          de: "Wann fährt der Zug ab?",
          hu: "Mikor indul a vonat?",
          isSelected: true,
          images: [
            { id: favorite1, isFavorite: true },
            { id: notFavorite },
            { id: favorite2, isFavorite: true },
          ],
        },
      ],
    },
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });
  const images = flashcard.getByRole("img");
  await expect(images).toHaveCount(2);
  await expect(flashcard.getByRole("img", { name: "Mikor indul a vonat?" })).toHaveCount(2);
  expect(await getImageColor(page, await getImageContent(images.nth(0)))).toBe("yellow");
  expect(await getImageColor(page, await getImageContent(images.nth(1)))).toBe("green");
});

test("study page revealed state @phone", async ({ page }) => {
  const image = uploadMockImage(greenImage);
  await createCard({
    cardId: "abfahren-elindulni",
    sourceId: "goethe-a1",
    sourcePageNumber: 9,
    data: {
      word: "abfahren",
      type: "VERB",
      gender: "NEUTER",
      forms: ["fährt ab", "fuhr ab", "abgefahren"],
      translation: { en: "to leave", hu: "elindulni, elhagyni", ch: "abfahra, verlah" },
      examples: [
        {
          de: "Wann fährt der Zug ab?",
          hu: "Mikor indul a vonat?",
          isSelected: true,
          images: [{ id: image, isFavorite: true }],
        },
      ],
    },
    state: "LEARNING",
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });
  await flashcard.getByText("elindulni, elhagyni", { exact: true }).click();

  await expect(flashcard.getByRole("heading", { level: 2, name: "abfahren" })).toBeVisible();
  await expect(flashcard.getByText("fährt ab, fuhr ab, abgefahren")).toBeVisible();
  await expect(flashcard.getByText("Wann fährt der Zug ab?")).toBeVisible();
  const imageContent = await getImageContent(flashcard.getByRole("img", { name: "Wann fährt der Zug ab?" }));
  expect(await getImageColor(page, imageContent)).toBe("green");
  await expect(page.getByRole("button", { name: "Incorrect" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Correct", exact: true })).toBeVisible();
  await expectNoSidewaysScrolling(page);
});

/** A TV remote's colour key: a `keydown` dispatched on the document, as in legacy. */
async function pressRemoteKey(page: Page, key: string) {
  await page.evaluate(
    (k) => document.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true })),
    key,
  );
}

test("Enter key reveals and unreveals card", async ({ page }) => {
  await createCard({
    cardId: "keyboard-reveal-test",
    sourceId: "goethe-a1",
    sourcePageNumber: 70,
    data: {
      word: "Tastatur",
      type: "NOUN",
      gender: "FEMININE",
      translation: { en: "keyboard", hu: "billentyűzet", ch: "Tastatur" },
      examples: [
        {
          de: "Ich benutze eine Tastatur.",
          hu: "Billentyűzetet használok.",
          en: "I use a keyboard.",
          isSelected: true,
        },
      ],
    },
    state: "LEARNING",
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });
  await expect(flashcard.getByRole("heading", { name: "billentyűzet" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Correct", exact: true })).not.toBeVisible();

  await page.keyboard.press("Enter");

  await expect(flashcard.getByText("Tastatur", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Correct", exact: true })).toBeVisible();

  await page.keyboard.press("Enter");

  await expect(flashcard.getByRole("heading", { name: "billentyűzet" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Correct", exact: true })).not.toBeVisible();
});

test("h and l toggle the card and j and k grade answers", async ({ page }) => {
  const now = Date.now();
  await createCard({
    cardId: "letter-keys-wrong",
    sourceId: "goethe-a1",
    sourcePageNumber: 71,
    data: {
      word: "rot",
      type: "ADJECTIVE",
      translation: { en: "red", hu: "piros", ch: "rot" },
    },
    state: "LEARNING",
    due: new Date(now - 4 * 3600000),
  });
  await createCard({
    cardId: "letter-keys-correct",
    sourceId: "goethe-a1",
    sourcePageNumber: 72,
    data: {
      word: "grün",
      type: "ADJECTIVE",
      translation: { en: "green", hu: "zöld", ch: "grüen" },
    },
    state: "LEARNING",
    due: new Date(now - 2 * 3600000),
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });
  const correct = page.getByRole("button", { name: "Correct", exact: true });
  await expect(flashcard.getByRole("heading", { name: "piros" })).toBeVisible();
  await page.keyboard.press("j");
  await page.keyboard.press("k");
  await page.keyboard.press("Control+h");
  await expect(correct).not.toBeVisible();
  expect(await getReviewLogs()).toHaveLength(0);

  await page.keyboard.press("h");
  await expect(correct).toBeVisible();
  await page.keyboard.press("h");
  await expect(correct).not.toBeVisible();
  await page.keyboard.press("l");
  await expect(correct).toBeVisible();
  await page.keyboard.press("l");
  await expect(correct).not.toBeVisible();
  await page.keyboard.press("h");
  await expect(correct).toBeVisible();
  await correct.focus();
  await page.keyboard.press("j");

  await expect(flashcard.getByRole("heading", { name: "zöld" })).toBeVisible();
  await page.keyboard.press("l");
  await expect(correct).toBeVisible();
  await page.keyboard.press("k");

  await expect(async () => {
    const reviewLogs = await getReviewLogs();
    expect(reviewLogs.map(({ cardId, rating }) => ({ cardId, rating }))).toEqual(
      expect.arrayContaining([
        { cardId: "letter-keys-wrong", rating: 1 },
        { cardId: "letter-keys-correct", rating: 3 },
      ]),
    );
  }).toPass();
});

test("Green color key grades card as Correct when revealed", async ({ page }) => {
  await createCard({
    cardId: "green-key-test-1",
    sourceId: "goethe-a1",
    sourcePageNumber: 71,
    data: {
      word: "Fernbedienung",
      type: "NOUN",
      gender: "FEMININE",
      translation: { en: "remote control", hu: "távirányító", ch: "Fernbediänig" },
      examples: [
        {
          de: "Wo ist die Fernbedienung?",
          hu: "Hol van a távirányító?",
          en: "Where is the remote control?",
          isSelected: true,
        },
      ],
    },
  });

  await createCard({
    cardId: "green-key-test-2",
    sourceId: "goethe-a1",
    sourcePageNumber: 72,
    data: {
      word: "Fernseher",
      type: "NOUN",
      gender: "MASCULINE",
      translation: { en: "television", hu: "televízió", ch: "Fernseh" },
      examples: [
        {
          de: "Der Fernseher ist an.",
          hu: "A televízió be van kapcsolva.",
          en: "The television is on.",
          isSelected: true,
        },
      ],
    },
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });
  await expect(flashcard.getByRole("heading", { name: "távirányító" })).toBeVisible();

  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Correct", exact: true })).toBeVisible();

  await pressRemoteKey(page, "Green");

  await expect(flashcard.getByRole("heading", { name: "televízió" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Correct", exact: true })).not.toBeVisible();
});

test("all color keys map to correct grades", async ({ page }) => {
  const now = new Date();
  const twoDaysAgo = new Date(now.getTime() - 2 * 86400000);

  const learningCardDefaults = {
    state: "LEARNING" as const,
    stability: 0.4,
    difficulty: 5.0,
    lastReview: twoDaysAgo,
    reps: 1,
    learningSteps: 1,
  };

  await createCard({
    cardId: "color-keys-card-1",
    sourceId: "goethe-a1",
    sourcePageNumber: 73,
    data: {
      word: "rot",
      type: "ADJECTIVE",
      translation: { en: "red", hu: "piros", ch: "rot" },
    },
    ...learningCardDefaults,
    due: new Date(now.getTime() - 4 * 3600000),
  });

  await createCard({
    cardId: "color-keys-card-3",
    sourceId: "goethe-a1",
    sourcePageNumber: 75,
    data: {
      word: "grün",
      type: "ADJECTIVE",
      translation: { en: "green", hu: "zöld", ch: "grüen" },
    },
    ...learningCardDefaults,
    due: new Date(now.getTime() - 2 * 3600000),
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });

  await expect(flashcard.getByRole("heading", { name: "piros" })).toBeVisible();
  await flashcard.getByRole("heading", { name: "piros" }).click();
  await expect(page.getByRole("button", { name: "Incorrect" })).toBeVisible();
  await pressRemoteKey(page, "Red");

  // Wait for grading buttons to disappear (card unreveals after grading)
  await expect(page.getByRole("button", { name: "Incorrect" })).not.toBeVisible();

  await expect(flashcard.getByRole("heading", { name: "zöld" })).toBeVisible();
  await flashcard.getByRole("heading", { name: "zöld" }).click();
  await expect(page.getByRole("button", { name: "Incorrect" })).toBeVisible();
  await pressRemoteKey(page, "Green");

  await expect(async () => {
    const reviewLogs = await getReviewLogs();
    const ratings = reviewLogs.map((log) => log.rating).sort();
    expect(ratings).toEqual([1, 3]);
  }).toPass();
});

test("color keys do not grade when card is not revealed", async ({ page }) => {
  await createCard({
    cardId: "no-grade-unrevealed",
    sourceId: "goethe-a1",
    sourcePageNumber: 77,
    data: {
      word: "Schutz",
      type: "NOUN",
      gender: "MASCULINE",
      translation: { en: "protection", hu: "védelem", ch: "Schutz" },
      examples: [
        {
          de: "Der Schutz ist wichtig.",
          hu: "A védelem fontos.",
          en: "Protection is important.",
          isSelected: true,
        },
      ],
    },
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });
  await expect(flashcard.getByRole("heading", { name: "védelem" })).toBeVisible();

  await pressRemoteKey(page, "Green");
  await pressRemoteKey(page, "Red");

  await expect(flashcard.getByRole("heading", { name: "védelem" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Correct", exact: true })).not.toBeVisible();
});

test("shortcuts before the session starts", async ({ page }) => {
  await createCard({
    cardId: "keys-before-start",
    sourceId: "goethe-a1",
    sourcePageNumber: 70,
    data: {
      word: "Tastatur",
      type: "NOUN",
      gender: "FEMININE",
      translation: { en: "keyboard", hu: "billentyűzet", ch: "Tastatur" },
    },
  });

  await page.goto("/sources/goethe-a1/study");
  await expect(page.getByRole("heading", { name: "Ready to study?" })).toBeVisible();
  await page.keyboard.press("h");
  await page.keyboard.press("j");
  await page.keyboard.press("k");

  await expect(page.getByRole("heading", { name: "Ready to study?" })).toBeVisible();
  expect(await getReviewLogs()).toHaveLength(0);
});

test("shortcut with a modifier", async ({ page }) => {
  await createCard({
    cardId: "keys-with-modifier",
    sourceId: "goethe-a1",
    sourcePageNumber: 70,
    data: {
      word: "Tastatur",
      type: "NOUN",
      gender: "FEMININE",
      translation: { en: "keyboard", hu: "billentyűzet", ch: "Tastatur" },
    },
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });
  const correct = page.getByRole("button", { name: "Correct", exact: true });
  await flashcard.getByRole("heading", { name: "billentyűzet" }).click();
  await expect(correct).toBeVisible();

  await page.keyboard.press("Control+k");
  await page.keyboard.press("Alt+j");

  await expect(flashcard.getByText("Tastatur", { exact: true })).toBeVisible();
  await expect(correct).toBeVisible();
  expect(await getReviewLogs()).toHaveLength(0);
});

async function createRoutingCards() {
  await createCard({
    cardId: "lernen-tanulni",
    sourceId: "goethe-a1",
    sourcePageNumber: 15,
    data: {
      word: "lernen",
      type: "VERB",
      forms: ["lernt", "lernte", "gelernt"],
      translation: { en: "to learn", hu: "tanulni" },
      examples: [
        {
          de: "Ich lerne Deutsch.",
          hu: "Németül tanulok.",
          en: "I learn German.",
          isSelected: true,
        },
      ],
    },
  });

  await createCard({
    cardId: "schreiben-irni",
    sourceId: "goethe-a2",
    sourcePageNumber: 10,
    data: {
      word: "schreiben",
      type: "VERB",
      forms: ["schreibt", "schrieb", "geschrieben"],
      translation: { en: "to write", hu: "írni" },
      examples: [
        {
          de: "Ich schreibe einen Brief.",
          hu: "Levelet írok.",
          en: "I am writing a letter.",
          isSelected: true,
        },
      ],
    },
  });
}

test("source selector routing works", async ({ page }) => {
  await createRoutingCards();

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();
  const flashcard = page.getByRole("article", { name: "Flashcard" });
  await expect(flashcard.getByRole("heading", { name: "tanulni" })).toBeVisible();

  await page.getByRole("button", { name: "Goethe A1" }).click();
  await page.getByRole("menuitem", { name: "Goethe A2" }).click();

  await expect(page).toHaveURL("/sources/goethe-a2/study");

  await page.getByRole("button", { name: "Start study session" }).click();

  await expect(flashcard.getByRole("heading", { name: "írni" })).toBeVisible();
  await expect(flashcard.getByRole("heading", { name: "tanulni" })).not.toBeVisible();
});

test("source selector dropdown shows stats", async ({ page }) => {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 86400000);
  await createCardsWithStates("goethe-a1", [
    { state: "NEW", count: 2, due_date: yesterday },
    { state: "LEARNING", count: 3, due_date: yesterday },
  ]);

  await createCardsWithStates("goethe-a2", [
    { state: "NEW", count: 5, due_date: yesterday },
    { state: "LEARNING", count: 1, due_date: yesterday },
  ]);

  // Navigate to the study page
  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();
  await expect(page.getByRole("article", { name: "Flashcard" })).toBeVisible();

  // Open the source selector dropdown
  await page.getByRole("button", { name: "Goethe A1" }).click();

  // Check that stats are displayed in the dropdown menu items
  const goetheA1MenuItem = page.getByRole("menuitem", { name: "Goethe A1" });
  const goetheA2MenuItem = page.getByRole("menuitem", { name: "Goethe A2" });

  await expect(goetheA1MenuItem.getByTitle("New", { exact: true })).toHaveText("2");
  await expect(goetheA1MenuItem.getByTitle("Learning", { exact: true })).toHaveText("3");
  await expect(goetheA2MenuItem.getByTitle("New", { exact: true })).toHaveText("5");
  await expect(goetheA2MenuItem.getByTitle("Learning", { exact: true })).toHaveText("1");
});

// Target-only tests of spec scenarios no legacy test covers.

test.describe(() => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("selector on a phone", async ({ page }) => {
    await createRoutingCards();

    await page.goto("/sources/goethe-a1/study");

    const selector = page.getByRole("button", { name: "Goethe A1" });
    await expect(selector).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "Profile menu" })).toBeInViewport({ ratio: 1 });
    await expectNoSidewaysScrolling(page);

    await selector.click();
    await page.getByRole("menuitem", { name: "Goethe A2" }).click();

    await expect(page).toHaveURL("/sources/goethe-a2/study");
    await expect(page.getByRole("button", { name: "Goethe A2" })).toBeVisible();
  });
});

test("source missing from the list", async ({ page }) => {
  await page.goto("/sources/nope/study");

  const selector = page.getByRole("button", { name: "Select source" });
  await expect(selector).toBeVisible();
  await selector.click();

  await expect(page.getByRole("menuitem")).toHaveText(["Goethe A1", "Goethe A2", "Goethe B1", "Grammar A1", "Speech A1"]);
});

test("placeholder while the due counts load", async ({ page }) => {
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/sources/due-cards-count", async (route) => {
    await held;
    // Falls back to the sign-in handler, which adds the token.
    await route.fallback();
  });

  await page.goto("/sources/goethe-a1/study");

  await expect(page.getByRole("button", { name: "Start study session" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Profile menu" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Goethe A1" })).not.toBeVisible();

  release();

  await expect(page.getByRole("button", { name: "Goethe A1" })).toBeVisible();
});

test("placeholder while the source list loads", async ({ page }) => {
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/sources", async (route) => {
    await held;
    // Falls back to the sign-in handler, which adds the token.
    await route.fallback();
  });

  await page.goto("/sources/goethe-a1/study");

  await expect(page.getByRole("button", { name: "Start study session" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Profile menu" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Select source" })).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Goethe A1" })).not.toBeVisible();

  release();

  await expect(page.getByRole("button", { name: "Goethe A1" })).toBeVisible();
});

test("counts follow grading", async ({ page }) => {
  const yesterday = new Date(Date.now() - 86400000);
  await createCardsWithStates("goethe-a1", [{ state: "NEW", count: 2, due_date: yesterday }]);

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();
  const flashcard = page.getByRole("article", { name: "Flashcard" });
  await flashcard.getByRole("heading", { name: "teszt_new_0" }).click();
  await page.getByRole("button", { name: "Correct", exact: true }).click();
  await expect(flashcard.getByRole("heading", { name: "teszt_new_1" })).toBeVisible();

  await page.getByRole("button", { name: "Goethe A1" }).click();

  const goetheA1MenuItem = page.getByRole("menuitem", { name: "Goethe A1" });
  await expect(goetheA1MenuItem.getByTitle("New", { exact: true })).toHaveText("1");
  await expect(goetheA1MenuItem.getByTitle("Learning", { exact: true })).toHaveText("1");
});

test("switching to a source with a session of today", async ({ page }) => {
  await createRoutingCards();
  await createStudySession({ sourceId: "goethe-a2", cardIds: [] });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();
  await expect(page.getByRole("article", { name: "Flashcard" }).getByRole("heading", { name: "tanulni" })).toBeVisible();

  await page.getByRole("button", { name: "Goethe A1" }).click();
  await page.getByRole("menuitem", { name: "Goethe A2" }).click();

  await expect(page.getByRole("heading", { name: "Welcome back!" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue study session" })).toBeVisible();
});

test.describe(() => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("Re-flow on a phone", async ({ page }) => {
    await createCardsWithStates("goethe-a1", [{ state: "NEW", count: 30, due_date: new Date(Date.now() - 86400000) }]);

    await page.goto("/sources/goethe-a1/study");
    await page.getByRole("button", { name: "Start study session" }).click();
    await page.getByRole("article", { name: "Flashcard" }).getByRole("heading", { name: "teszt_new_0" }).click();

    const progress = page.getByRole("group", { name: "Due cards", exact: true });
    await expect(progress.getByRole("img", { name: "State: New", exact: true })).toHaveCount(30);
    const correct = await page.getByRole("button", { name: "Correct", exact: true }).boundingBox();
    const box = await progress.boundingBox();
    expect(box!.y).toBeGreaterThanOrEqual(correct!.y + correct!.height);
    expect(box!.height).toBeLessThanOrEqual(60);
    const dimensions = await progress.evaluate((element) => ({
      width: element.clientWidth,
      scrollWidth: element.scrollWidth,
    }));
    expect(dimensions.scrollWidth).toBe(dimensions.width);
    await expectNoSidewaysScrolling(page);
  });
});

test("Reduced motion", async ({ page }) => {
  const yesterday = new Date(Date.now() - 86400000);
  // The LEARNING cards are due first, so Correct graduates the first card out of today's queue.
  await createCardsWithStates("goethe-a1", [
    { state: "LEARNING", count: 2, due_date: yesterday },
    { state: "NEW", count: 3, due_date: yesterday },
  ]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const animations: { name: string; duration: string }[] = [];
    (window as unknown as { dotAnimations: typeof animations }).dotAnimations = animations;
    document.addEventListener(
      "animationstart",
      (event) => {
        const target = event.target as HTMLElement;
        if (target.closest('[role="group"][aria-label="Due cards"]')) {
          animations.push({ name: event.animationName, duration: getComputedStyle(target).animationDuration });
        }
      },
      true,
    );
  });
  const dotAnimations = () =>
    page.evaluate(() => (window as unknown as { dotAnimations: { name: string; duration: string }[] }).dotAnimations);
  const queue = page.getByRole("group", { name: "Due cards", exact: true }).getByRole("list", { name: "Study queue" });
  const expectNoTransitions = async () => {
    for (const element of [...(await queue.getByRole("listitem").all()), ...(await queue.getByRole("img").all())]) {
      await expect(element).toHaveCSS("transition-property", "none");
    }
  };

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();
  await expect(queue.getByRole("img")).toHaveCount(5);
  await expectNoTransitions();

  await page.getByRole("article", { name: "Flashcard" }).getByRole("heading", { name: "teszt_learning_0" }).click();
  await page.getByRole("button", { name: "Correct", exact: true }).click();
  await expect(page.getByRole("article", { name: "Flashcard" }).getByRole("heading", { name: "teszt_learning_1" })).toBeVisible();
  await expect(queue.getByRole("img")).toHaveCount(4);
  await expectNoTransitions();

  const animations = await dotAnimations();
  expect(animations.filter(({ name }) => name === "queue-dot-appear").length).toBeGreaterThan(0);
  expect(animations.filter(({ name }) => name === "queue-dot-disappear").length).toBeGreaterThan(0);
  expect(animations.every(({ duration }) => duration === "0.001s")).toBe(true);
});

test("confetti celebration appears when all cards are caught up", async ({ page }) => {
  await createCard({
    cardId: "confetti-test-card",
    sourceId: "goethe-a1",
    sourcePageNumber: 51,
    data: {
      word: "feiern",
      type: "VERB",
      translation: { en: "to celebrate", hu: "ünnepelni", ch: "fiire" },
    },
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });

  await flashcard.getByRole("heading", { name: "ünnepelni" }).click();
  await page.getByRole("button", { name: "Correct", exact: true }).click();

  await flashcard.getByRole("heading", { name: "ünnepelni" }).click();
  await page.getByRole("button", { name: "Correct", exact: true }).click();

  await expect(page.getByText("All caught up!")).toBeVisible();
  await expect(page.getByTestId("confetti")).toBeVisible();
});

test("No confetti before the session ends", async ({ page }) => {
  await createCard({
    cardId: "feiern-unnepelni",
    sourceId: "goethe-a1",
    data: { word: "feiern", type: "VERB", translation: { hu: "ünnepelni" } },
  });

  await page.goto("/sources/goethe-a1/study");
  await expect(page.getByRole("button", { name: "Start study session" })).toBeVisible();
  await expect(page.getByTestId("confetti")).toHaveCount(0);

  await page.getByRole("button", { name: "Start study session" }).click();
  await expect(page.getByRole("article", { name: "Flashcard" }).getByRole("heading", { name: "ünnepelni" })).toBeVisible();
  await expect(page.getByTestId("confetti")).toHaveCount(0);
});

test("Confetti does not block the page", async ({ page }) => {
  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();
  await expect(page.getByRole("heading", { name: "All caught up!" })).toBeVisible();
  await expect(page.getByTestId("confetti")).toBeVisible();

  await page.getByRole("button", { name: "Goethe A1" }).click();

  await expect(page.getByRole("menu")).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Goethe A2" })).toBeVisible();
});

test("session stats appear on celebration page after completing all cards", async ({ page }) => {
  await createCard({
    cardId: "stats-test-card-1",
    sourceId: "goethe-a1",
    sourcePageNumber: 80,
    data: {
      word: "Statistik",
      type: "NOUN",
      gender: "FEMININE",
      translation: { en: "statistics", hu: "statisztika", ch: "Statistik" },
    },
    state: "REVIEW",
    stability: 10,
    difficulty: 5,
    reps: 3,
    lastReview: new Date(),
    elapsedDays: 1,
    scheduledDays: 10,
  });

  await createCard({
    cardId: "stats-test-card-2",
    sourceId: "goethe-a1",
    sourcePageNumber: 81,
    data: {
      word: "Ergebnis",
      type: "NOUN",
      gender: "NEUTER",
      translation: { en: "result", hu: "eredmény", ch: "Ergebnis" },
    },
    state: "REVIEW",
    stability: 10,
    difficulty: 5,
    reps: 3,
    lastReview: new Date(),
    elapsedDays: 1,
    scheduledDays: 10,
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });

  await flashcard.getByRole("heading", { name: "statisztika" }).click();
  await page.getByRole("button", { name: "Correct", exact: true }).click();

  await flashcard.getByRole("heading", { name: "eredmény" }).click();
  await page.getByRole("button", { name: "Incorrect" }).click();

  await flashcard.getByRole("heading", { name: "eredmény" }).click();
  await page.getByRole("button", { name: "Correct", exact: true }).click();

  await expect(page.getByText("All caught up!")).toBeVisible();

  const statsRegion = page.getByRole("region", { name: "Session statistics" });
  await expect(statsRegion).toBeVisible();

  await expect(statsRegion.getByRole("group", { name: "Total time" }).getByLabel("value")).toHaveText(/\d+s/);
  await expect(statsRegion.getByRole("group", { name: "Average per card" }).getByLabel("value")).toHaveText(/\d+s/);
  await expect(statsRegion.getByRole("group", { name: "Good reviews" }).getByLabel("value")).toHaveText("1");
  await expect(statsRegion.getByRole("group", { name: "Struggled reviews" }).getByLabel("value")).toHaveText("1");
  await expect(statsRegion.getByRole("group", { name: "Accuracy" })).toContainText("50%");
});

test("Durations of a minute and more", async ({ page }) => {
  const words = [
    { cardId: "minute-perc", word: "Minute", hu: "perc", duration: 83500 },
    { cardId: "sekunde-masodperc", word: "Sekunde", hu: "másodperc", duration: 0 },
  ];
  for (const { cardId, word, hu, duration } of words) {
    await createCard({
      cardId,
      sourceId: "goethe-a1",
      data: { word, type: "NOUN", gender: "FEMININE", translation: { hu } },
    });
    // An earlier review of today: the first log of each card, so its duration counts.
    const id = await createReviewLog({ cardId, rating: 3 });
    await query(
      `UPDATE learn_language.review_logs SET review = $2::timestamp, review_duration = $3 WHERE id = $1`,
      [id, new Date(Date.now() - 60_000).toISOString().replace("Z", ""), duration],
    );
  }

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });
  const caughtUp = page.getByRole("heading", { name: "All caught up!" });
  // NEW cards come back after their first "Correct"; grade until none is left.
  for (let graded = 0; graded < 8; graded++) {
    await expect(flashcard.or(caughtUp)).toBeVisible();
    if (await caughtUp.isVisible()) break;
    await flashcard.getByRole("heading", { name: /^(perc|másodperc)$/ }).click();
    await page.getByRole("button", { name: "Correct", exact: true }).click();
    await expect(page.getByRole("button", { name: "Correct", exact: true })).not.toBeVisible();
  }

  await expect(caughtUp).toBeVisible();
  const statsRegion = page.getByRole("region", { name: "Session statistics" });
  await expect(statsRegion.getByRole("group", { name: "Total time" }).getByLabel("value")).toHaveText("1m 24s");
  await expect(statsRegion.getByRole("group", { name: "Average per card" }).getByLabel("value")).toHaveText("42s");
  await expect(statsRegion.getByRole("group", { name: "Good reviews" }).getByLabel("value")).toHaveText("2");
  await expect(statsRegion.getByRole("group", { name: "Struggled reviews" }).getByLabel("value")).toHaveText("0");
  await expect(statsRegion.getByRole("group", { name: "Accuracy" })).toContainText("100%");
});

test("Stats loading fails", async ({ page }) => {
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  let requested!: () => void;
  const statsRequested = new Promise<void>((resolve) => (requested = resolve));
  await page.route("**/api/source/goethe-a1/study-session/stats", async (route) => {
    requested();
    await held;
    // Falls back to the sign-in handler and the real server.
    await route.fallback();
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();
  await expect(page.getByRole("heading", { name: "All caught up!" })).toBeVisible();
  await statsRequested;
  // Nothing is shown while the statistics are loading.
  await expect(page.getByRole("region", { name: "Session statistics" })).toHaveCount(0);

  await whilePaused("db", async () => {
    release();

    // The server answers 503 once its database pool gives up waiting (5 s).
    await expect(page.getByText(/^An error occurred\. Http failure response for .*\/study-session\/stats: 503 /)).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole("region", { name: "Session statistics" })).toHaveCount(0);
  });
  await expect(page.getByRole("heading", { name: "All caught up!" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Session statistics" })).toHaveCount(0);
});

test("Session without reviews", async ({ page }) => {
  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  await expect(page.getByRole("heading", { name: "All caught up!" })).toBeVisible();
  const statsRegion = page.getByRole("region", { name: "Session statistics" });
  await expect(statsRegion).toBeVisible();
  await expect(statsRegion.getByRole("group", { name: "Total time" }).getByLabel("value")).toHaveText("0s");
  await expect(statsRegion.getByRole("group", { name: "Average per card" }).getByLabel("value")).toHaveText("0s");
  await expect(statsRegion.getByRole("group", { name: "Good reviews" }).getByLabel("value")).toHaveText("0");
  await expect(statsRegion.getByRole("group", { name: "Struggled reviews" }).getByLabel("value")).toHaveText("0");
  await expect(statsRegion.getByRole("group", { name: "Accuracy" })).toContainText("0%");
  await expect(statsRegion.getByRole("group", { name: "Accuracy" }).getByLabel("value")).toHaveText("0%");
  await expect(statsRegion.getByRole("progressbar", { name: "Accuracy" })).toHaveAttribute("aria-valuenow", "0");
});

test("celebration marks all suggested words as known", async ({ page }) => {
  const futureDueDate = new Date(Date.now() + 2 * 86400000);
  const suggestedCards = [
    { id: "known-suggestion-hund", word: "Hund", translation: "kutya" },
    { id: "known-suggestion-katze", word: "Katze", translation: "macska" },
  ];

  await Promise.all([
    createCard({
      cardId: "celebration-completion-card",
      sourceId: "goethe-a1",
      sourcePageNumber: 51,
      data: {
        word: "lernen",
        type: "VERB",
        translation: { en: "to learn", hu: "tanulni", ch: "lerne" },
      },
    }),
    ...suggestedCards.map(({ id, word, translation }) =>
      createCard({
        cardId: id,
        sourceId: "goethe-a1",
        sourcePageNumber: 52,
        due: futureDueDate,
        data: {
          word,
          type: "NOUN",
          translation: { en: word, hu: translation, ch: word },
        },
        state: "REVIEW",
        stability: 50,
        reps: 8,
        lapses: 0,
      }),
    ),
  ]);

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });
  await flashcard.getByRole("heading", { name: "tanulni" }).click();
  await page.getByRole("button", { name: "Correct", exact: true }).click();
  await flashcard.getByRole("heading", { name: "tanulni" }).click();
  await page.getByRole("button", { name: "Correct", exact: true }).click();

  const markKnownButton = page.getByRole("button", {
    name: "Mark 2 words as known",
  });
  await expect(markKnownButton).toBeVisible();
  await markKnownButton.click();
  await expect(markKnownButton).not.toBeVisible();

  await expect(async () => {
    const cards = await Promise.all(suggestedCards.map(({ id }) => getCardFromDb(id)));
    expect(cards.map(({ readiness }) => readiness)).toEqual(["KNOWN", "KNOWN"]);
  }).toPass();
});

/** A REVIEW card the source list counts as suggested known (legacy `card_view.is_suggested_known`). */
async function createSuggestedKnownCard(cardId: string, word: string, hu: string): Promise<void> {
  await createCard({
    cardId,
    sourceId: "goethe-a1",
    sourcePageNumber: 52,
    due: new Date(Date.now() + 2 * 86400000),
    data: { word, type: "NOUN", translation: { en: word, hu, ch: word } },
    state: "REVIEW",
    stability: 50,
    reps: 8,
    lapses: 0,
  });
}

test("Success notification and one word", async ({ page }) => {
  await createSuggestedKnownCard("known-suggestion-hund", "Hund", "kutya");

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();
  await expect(page.getByRole("heading", { name: "All caught up!" })).toBeVisible();

  const markKnownButton = page.getByRole("button", { name: "Mark 1 word as known" });
  await expect(markKnownButton).toBeVisible();
  await markKnownButton.click();

  await expect(page.getByText("1 word marked as known", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Dismiss" })).toBeVisible();
  await expect(markKnownButton).not.toBeVisible();
  expect((await getCardFromDb("known-suggestion-hund")).readiness).toBe("KNOWN");
});

test("Nothing to suggest", async ({ page }) => {
  await createCard({
    cardId: "hund-kutya",
    sourceId: "goethe-a1",
    due: new Date(Date.now() + 2 * 86400000),
    data: { word: "Hund", type: "NOUN", translation: { hu: "kutya" } },
    state: "REVIEW",
    stability: 10,
    reps: 8,
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();
  await expect(page.getByRole("heading", { name: "All caught up!" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Session statistics" })).toBeVisible();

  await expect(page.getByRole("button", { name: /^Mark .* as known$/ })).toHaveCount(0);
});

test("Count out of date", async ({ page }) => {
  await createSuggestedKnownCard("known-suggestion-hund", "Hund", "kutya");
  const markRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/cards/mark-known")) markRequests.push(request.method());
  });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();
  const markKnownButton = page.getByRole("button", { name: "Mark 1 word as known" });
  await expect(markKnownButton).toBeVisible();

  await query(`UPDATE learn_language.cards SET readiness = 'KNOWN' WHERE id = $1`, ["known-suggestion-hund"]);
  const cardIds = page.waitForResponse((response) => response.url().includes("/api/source/goethe-a1/card-ids"));
  await markKnownButton.click();
  const response = await cardIds;
  expect(await response.json()).toEqual([]);

  await expect(markKnownButton).not.toBeVisible();
  await expect(page.getByText(/marked as known$/)).toHaveCount(0);
  expect(markRequests).toEqual([]);
});

test("Marking fails", async ({ page }) => {
  await createSuggestedKnownCard("known-suggestion-hund", "Hund", "kutya");
  await createSuggestedKnownCard("known-suggestion-katze", "Katze", "macska");

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session" }).click();
  await expect(page.getByRole("heading", { name: "All caught up!" })).toBeVisible();
  const markKnownButton = page.getByRole("button", { name: "Mark 2 words as known" });
  await expect(markKnownButton).toBeVisible();

  await whilePaused("db", async () => {
    await markKnownButton.click();
    await expect(markKnownButton).toBeDisabled();

    // The server answers 503 once its database pool gives up waiting (5 s).
    await expect(page.getByText(/^An error occurred\. Http failure response for .*\/card-ids\?suggestedKnown=true: 503 /)).toBeVisible({
      timeout: 15_000,
    });
    await expect(markKnownButton).toBeVisible();
    await expect(markKnownButton).toBeEnabled();
  });

  await expect(page.getByText(/marked as known$/)).toHaveCount(0);
  const cards = await Promise.all(["known-suggestion-hund", "known-suggestion-katze"].map((id) => getCardFromDb(id)));
  expect(cards.map(({ readiness }) => readiness)).toEqual(["READY", "READY"]);
});
