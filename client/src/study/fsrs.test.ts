import { describe, expect, it } from "vitest"
import { gradeCard, parseUtc } from "./fsrs"
import type { Card, CardState } from "./types"

const now = new Date("2026-12-23T12:00:00.000Z")
const lastReview = new Date(now.getTime() - 3 * 86400000)

/** The card of the legacy v6 scheduling test, in `state`. */
function storedCard(state: CardState): Card {
  const isNew = state === "NEW"
  return {
    id: `v6-${state}`,
    type: "vocabulary",
    data: {
      word: "lernen",
      type: "VERB",
      translation: { hu: "tanulni" },
      forms: null,
      examples: null,
    },
    due: new Date(now.getTime() - 86400000),
    stability: isNew ? 0 : 10,
    difficulty: isNew ? 0 : 5,
    elapsedDays: 99,
    scheduledDays: 2,
    learningSteps: state === "LEARNING" ? 1 : 0,
    reps: isNew ? 0 : 3,
    lapses: 0,
    state,
    lastReview,
  }
}

describe("gradeCard", () => {
  it.each([
    { state: "NEW", grade: "Good", next: "LEARNING" },
    { state: "NEW", grade: "Again", next: "LEARNING" },
    { state: "LEARNING", grade: "Good", next: "REVIEW" },
    { state: "LEARNING", grade: "Again", next: "LEARNING" },
    { state: "REVIEW", grade: "Good", next: "REVIEW" },
    { state: "REVIEW", grade: "Again", next: "RELEARNING" },
    { state: "RELEARNING", grade: "Good", next: "REVIEW" },
    { state: "RELEARNING", grade: "Again", next: "RELEARNING" },
  ] as const)(
    "$state graded $grade keeps the stored progress and becomes $next",
    ({ state, grade, next }) => {
      const result = gradeCard(storedCard(state), grade, now)

      expect(result.elapsedDays).toBe(state === "NEW" ? 0 : 3)
      expect(result.reps).toBe(state === "NEW" ? 1 : 4)
      expect(result.lastReview).toBe(now.toISOString())
      expect(result.rating).toBe(grade === "Good" ? 3 : 1)
      expect(result.state).toBe(next)
      expect(result.stability).toBeGreaterThan(0)
      expect(result.difficulty).toBeGreaterThan(0)
    }
  )

  it("a NEW card is scheduled from 1 and 10 minute learning steps", () => {
    const good = gradeCard(storedCard("NEW"), "Good", now)
    const again = gradeCard(storedCard("NEW"), "Again", now)

    expect(good.due).toBe("2026-12-23T12:10:00.000Z")
    expect(again.due).toBe("2026-12-23T12:01:00.000Z")
    expect(good.scheduledDays).toBe(0)
  })

  it("ignores the last review of a NEW card", () => {
    const withLastReview = gradeCard(storedCard("NEW"), "Good", now)
    const without = gradeCard(
      { ...storedCard("NEW"), lastReview: null },
      "Good",
      now
    )

    expect(withLastReview).toEqual(without)
  })
})

describe("parseUtc", () => {
  it("reads an offset-less date-time as UTC", () => {
    expect(parseUtc("2026-12-22T14:07:31.216789").toISOString()).toBe(
      "2026-12-22T14:07:31.216Z"
    )
  })

  it("keeps a date-time that already ends in Z", () => {
    expect(parseUtc("2026-12-22T14:07:31Z").toISOString()).toBe(
      "2026-12-22T14:07:31.000Z"
    )
  })
})
