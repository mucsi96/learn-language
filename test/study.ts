// Arranges study sessions: finished ones, and ones whose first turn has to be a certain person's.
import { expect, type Page } from "@playwright/test";
import { createCard, createReviewLog, createStudySession, deleteStudySessions } from "./db.ts";

const day = 24 * 60 * 60 * 1000;

/**
 * Opens the study page of `sourceId` and starts its session with `starter`
 * taking the first card. Who starts is drawn at random, so while it is someone
 * else the session is removed and started again.
 */
export async function startSessionWith(page: Page, sourceId: string, starter: string): Promise<void> {
  const turnIndicator = page.getByRole("status", { name: "Current turn", exact: true });
  for (let attempt = 0; attempt < 20; attempt++) {
    await deleteStudySessions(sourceId);
    await page.goto(`/sources/${sourceId}/study`);
    await page.getByRole("button", { name: "Start study session", exact: true }).click();
    await expect(turnIndicator).toHaveText(/\S/);
    if ((await turnIndicator.innerText()) === starter) return;
  }
  throw new Error(`${starter} started none of 20 sessions`);
}

/**
 * Adds a session of the source `sourceId`, by default studied alone and started
 * now, holding the graded cards, which exist already. The gradings are
 * remembered in the given order, by default all at the moment the session
 * started and the learner's. A rating of 1 is "Incorrect", 3 "Correct".
 */
export async function createSessionOf(
  {
    startedAt = new Date(),
    ...session
  }: { id: string; sourceId: string; studyMode?: string; startedAt?: Date },
  gradings: { cardId: string; rating: number; review?: Date; reviewDuration?: number; learningPartnerId?: number }[],
): Promise<void> {
  for (const { review = startedAt, ...grading } of gradings) {
    await createReviewLog({ ...grading, review, elapsedDays: 0, scheduledDays: 5, ...inReview(review) });
  }
  const cardIds = [...new Set(gradings.map(({ cardId }) => cardId))];
  await createStudySession({ ...session, createdAt: startedAt, cardIds });
}

/** The schedule of a card in review, due 5 days after `now`. */
const inReview = (now: Date) => ({
  state: "REVIEW",
  due: new Date(now.getTime() + 5 * day),
  stability: 10,
  difficulty: 5,
});

/**
 * Adds a session of the source `sourceId` finished today, by default studied
 * alone, with one simple card per grading, each graded once, by default by the
 * learner.
 */
export async function createFinishedSession(
  session: { id: string; sourceId: string; studyMode?: string },
  gradings: { rating: number; reviewDuration: number; learningPartnerId?: number }[],
): Promise<void> {
  const now = new Date();
  const cards = gradings.map((grading, index) => ({ cardId: `${session.sourceId}-${index + 1}`, ...grading }));
  for (const { cardId } of cards) {
    await createCard({
      id: cardId,
      sourceId: session.sourceId,
      readiness: "READY",
      frontText: `Question ${cardId}`,
      backText: `Answer ${cardId}`,
      reps: 4,
      lastReview: now,
      ...inReview(now),
    });
  }
  await createSessionOf(session, cards);
}

/** Adds a session of the source `sourceId` started now and studied alone, holding `cardIds` in that order. */
export async function createTodaySession(sourceId: string, cardIds: string[]): Promise<void> {
  await createStudySession({ id: `${sourceId}-today`, sourceId, createdAt: new Date(), cardIds });
}
