// Regenerates reference-reviews.json with the scheduler the previous app ran in production:
//   npm i ts-fsrs@6.0.1 && node reference-reviews.mjs > reference-reviews.json
import { dateChrono, defineScheduler, State, Rating } from 'ts-fsrs';
import {
  schedulerDesiredRetentionMiddleware,
  schedulerFuzzingMiddleware,
  schedulerStatsMiddleware,
  schedulerScheduledDaysMiddleware,
  schedulerLearningStepsMiddleware,
  schedulerMaximumIntervalMiddleware,
  schedulerMonotonicIntervalMiddleware,
} from 'ts-fsrs/middlewares';
import { FSRS6Model, migrateFSRS6Parameters } from 'ts-fsrs/models/fsrs-6';

const definition = defineScheduler({ model: FSRS6Model, chrono: dateChrono }).use(
  schedulerDesiredRetentionMiddleware,
  schedulerFuzzingMiddleware,
  schedulerStatsMiddleware,
  schedulerScheduledDaysMiddleware,
  schedulerLearningStepsMiddleware,
  schedulerMaximumIntervalMiddleware,
  schedulerMonotonicIntervalMiddleware
);

const scheduler = definition.create({
  config: {
    weights: migrateFSRS6Parameters(),
    fractionalDays: false,
    enableShortTerm: true,
    numRelearningSteps: 1,
    desiredRetention: 0.9,
    learningSteps: ['1m', '10m'],
    relearningSteps: ['10m'],
    enableFuzz: false,
    maximumInterval: 36500,
    clearStatsOnForget: false,
  },
});

const STATE = { [State.New]: 'NEW', [State.Learning]: 'LEARNING', [State.Review]: 'REVIEW', [State.Relearning]: 'RELEARNING' };
const STATUS = { [State.New]: 'new', [State.Learning]: 'learning', [State.Review]: 'review', [State.Relearning]: 'learning' };
const FROM = Object.fromEntries(Object.entries(STATE).map(([k, v]) => [v, Number(k)]));

const toSchedulerCard = (c) => {
  const state = FROM[c.state];
  return definition.schema.card.parse({
    cardId: 'c1',
    dueAt: new Date(c.due),
    lastReviewAt: state === State.New ? null : (c.lastReview ? new Date(c.lastReview) : null),
    stability: c.stability,
    difficulty: c.difficulty,
    state,
    scheduleStatus: STATUS[state],
    scheduledDays: c.scheduledDays,
    learningStep: c.learningSteps,
    reps: c.reps,
    lapses: c.lapses,
  });
};

const toStored = (card) => ({
  state: STATE[card.state],
  learningSteps: card.learningStep,
  stability: +card.stability.toFixed(4),
  difficulty: +card.difficulty.toFixed(4),
  scheduledDays: card.scheduledDays,
  reps: card.reps,
  lapses: card.lapses,
  lastReview: card.lastReviewAt.toISOString(),
  due: card.dueAt.toISOString(),
});

const newCard = { state: 'NEW', learningSteps: 0, stability: 0, difficulty: 0, scheduledDays: 0, reps: 0, lapses: 0, lastReview: null, due: '2026-01-01T08:00:00.000Z' };

const review = (card, grade, now) => {
  const result = scheduler.review({ card: toSchedulerCard(card), now: new Date(now), grade: Rating[grade] });
  const elapsedDays = result.revlog.lastReviewAt === null ? 0 : scheduler.chrono.difference(result.revlog.lastReviewAt, result.revlog.reviewTime);
  return { ...toStored(result.card), elapsedDays };
};

const chains = [
  ['new card, Good x3', ['Good', '2026-01-01T08:00:00.000Z'], ['Good', '2026-01-01T08:01:00.000Z'], ['Good', '2026-01-01T08:11:00.000Z']],
  ['new card, Again then Good', ['Again', '2026-01-01T08:00:00.000Z'], ['Good', '2026-01-01T08:01:00.000Z']],
  ['new card, Hard, Easy', ['Hard', '2026-01-01T08:00:00.000Z'], ['Easy', '2026-01-01T08:06:00.000Z']],
  ['new card, Easy', ['Easy', '2026-01-01T08:00:00.000Z']],
  ['graduated card reviewed on time, then late, then forgotten, relearned',
    ['Good', '2026-01-01T08:00:00.000Z'], ['Good', '2026-01-01T08:01:00.000Z'], ['Good', '2026-01-01T08:11:00.000Z'],
    ['Good', '2026-01-04T21:00:00.000Z'], ['Good', '2026-02-10T07:00:00.000Z'],
    ['Again', '2026-06-01T12:00:00.000Z'], ['Good', '2026-06-01T12:10:00.000Z'], ['Good', '2026-06-02T12:00:00.000Z']],
  ['review card, Again twice same day', ['Good', '2026-01-01T08:00:00.000Z'], ['Good', '2026-01-01T08:01:00.000Z'], ['Good', '2026-01-01T08:11:00.000Z'],
    ['Again', '2026-01-05T23:59:00.000Z'], ['Again', '2026-01-06T00:05:00.000Z'], ['Hard', '2026-01-06T00:20:00.000Z']],
];

const out = chains.map(([name, ...steps]) => {
  const { reviews } = steps.reduce(({ card, reviews }, [grade, now]) => {
    const after = review(card, grade, now);
    return { card: after, reviews: [...reviews, { rating: grade, now, after }] };
  }, { card: newCard, reviews: [] });
  return { name, reviews };
});

console.log(JSON.stringify(out, null, 2));
