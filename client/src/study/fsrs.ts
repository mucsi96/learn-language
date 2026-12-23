// The legacy FSRS-6 scheduler (`fsrs-scheduler.ts`, `card-state.ts` and the
// date mapping), ported as is: same `ts-fsrs` version, middlewares and config,
// so grading computes exactly the values legacy sends.
import { dateChrono, defineScheduler, Rating, State } from "ts-fsrs"
import {
  schedulerDesiredRetentionMiddleware,
  schedulerFuzzingMiddleware,
  schedulerLearningStepsMiddleware,
  schedulerMaximumIntervalMiddleware,
  schedulerMonotonicIntervalMiddleware,
  schedulerScheduledDaysMiddleware,
  schedulerStatsMiddleware,
} from "ts-fsrs/middlewares"
import { FSRS6Model, migrateFSRS6Parameters } from "ts-fsrs/models/fsrs-6"
import type { Card, CardState } from "./types"

const definition = defineScheduler({
  model: FSRS6Model,
  chrono: dateChrono,
}).use(
  schedulerDesiredRetentionMiddleware,
  schedulerFuzzingMiddleware,
  schedulerStatsMiddleware,
  schedulerScheduledDaysMiddleware,
  schedulerLearningStepsMiddleware,
  schedulerMaximumIntervalMiddleware,
  schedulerMonotonicIntervalMiddleware
)

const scheduler = definition.create({
  config: {
    weights: migrateFSRS6Parameters(),
    fractionalDays: false,
    enableShortTerm: true,
    numRelearningSteps: 1,
    desiredRetention: 0.9,
    learningSteps: ["1m", "10m"],
    relearningSteps: ["10m"],
    enableFuzz: false,
    maximumInterval: 36500,
    clearStatsOnForget: false,
  },
})

export type Grade = "Again" | "Good"

const toState: Record<CardState, State> = {
  NEW: State.New,
  LEARNING: State.Learning,
  REVIEW: State.Review,
  RELEARNING: State.Relearning,
}

const fromState: Record<State, CardState> = {
  [State.New]: "NEW",
  [State.Learning]: "LEARNING",
  [State.Review]: "REVIEW",
  [State.Relearning]: "RELEARNING",
}

const scheduleStatus = {
  [State.New]: "new",
  [State.Learning]: "learning",
  [State.Review]: "review",
  [State.Relearning]: "learning",
} as const

function toSchedulerCard(card: Card) {
  const state = toState[card.state]
  return definition.schema.card.parse({
    cardId: card.id,
    dueAt: card.due,
    lastReviewAt: state === State.New ? null : (card.lastReview ?? null),
    stability: card.stability,
    difficulty: card.difficulty,
    state,
    scheduleStatus: scheduleStatus[state],
    scheduledDays: card.scheduledDays,
    learningStep: card.learningSteps,
    reps: card.reps,
    lapses: card.lapses,
  })
}

/** The scheduling part of the `PUT /api/card/{id}` body, dates as ISO strings. */
export type CardScheduling = {
  due: string
  stability: number
  difficulty: number
  elapsedDays: number
  scheduledDays: number
  learningSteps: number
  reps: number
  lapses: number
  state: CardState
  /** Left out when the scheduler gives none, as legacy's `undefined`. */
  lastReview?: string
  rating: number
}

/** Grades a card at `now` with legacy's scheduler. */
export function gradeCard(card: Card, grade: Grade, now: Date): CardScheduling {
  const rating = Rating[grade]
  const { card: next, revlog } = scheduler.review({
    card: toSchedulerCard(card),
    now,
    grade: rating,
  })
  return {
    due: next.dueAt.toISOString(),
    stability: next.stability,
    difficulty: next.difficulty,
    elapsedDays:
      revlog.lastReviewAt === null
        ? 0
        : scheduler.chrono.difference(revlog.lastReviewAt, revlog.reviewTime),
    scheduledDays: next.scheduledDays,
    learningSteps: next.learningStep,
    reps: next.reps,
    lapses: next.lapses,
    state: fromState[next.state],
    lastReview: next.lastReviewAt?.toISOString(),
    rating,
  }
}

/** Reads the server's offset-less UTC date-times, as legacy appends `Z`. */
export function parseUtc(value: string): Date {
  return new Date(value.endsWith("Z") ? value : `${value}Z`)
}
