# Tasks

UI tests go in `test/tests/session-statistics.ui.test.ts`, with the titles from design.md "Scenario
coverage". Each checkbox is done when its tests and the existing suites pass.

## 1. Celebrate with confetti

- [x] 1.1 Let confetti fall when all is caught up. Client: `AllCaughtUp` in its own file, `Confetti.tsx` and its keyframes in `index.css` (fixed layer without clicks, hidden from assistive technology, theme colours, gone after 5 s, standing still with reduced motion). Also covers the test "with reduced motion the confetti stands still". Scenarios: Confetti celebration appears when all cards are caught up; The page can be used while the confetti falls.

## 2. Statistics of the session

- [x] 2.1 Show how many cards went well. Server: `statistics.rs` with results, good, struggled and accuracy and its unit tests, `store::session_statistics`, and `GET /api/study/sessions/{session_id}/statistics?dayStart=` answering one entry with `who: null`, for sessions studied alone and together alike. Client: `useSessionStatistics` and `SessionStatistics.tsx` with the groups "Good reviews", "Struggled reviews" and "Accuracy" with its bar, below the texts of `AllCaughtUp`. Scenarios: The statistics are shown again when returning the same day; A card graded several times counts once; One wrong answer makes a card struggled; Accuracy is rounded to a whole percent; Failed statistics leave the celebration in place; Session statistics require permission to read decks (`card-study.api.test.ts`).
- [x] 2.2 Show how long it took. Server: `totalTimeMs` and `averageTimeMs` from each result's first grading, with their unit tests. Client: the groups "Total time" and "Average per card" before the others, and `formatTime`. Tests: `reviewDuration` in `createReviewLog`. Scenarios: Session statistics appear after completing all cards; Statistics of a session in which nothing was graded; Each figure has its label; Only today's gradings of the session's cards count; Only the first time a card is answered counts; Times of a minute or more show minutes and seconds; Full minutes and more than an hour.

## 3. Statistics per person

- [ ] 3.1 Show each person's figures after a session studied together. Server: figures per person in `statistics.rs` with their unit tests, the partners' names in `store::session_statistics`, and `who` in the answer. Client: `usePersonName` taken out of `TurnIndicator`, and a group "<name> statistics" with a heading per person, side by side from 640 px and stacked below that. Tests: `studyMode` in `createStudySession`; tests that depend on the starter run once per starter. Scenarios: Session statistics show each person when studying with a partner; A card that changed hands counts for both people; A person who graded nothing has no figures; Nobody graded a card in a session studied together; A deleted partner's results count for the learner; Each person's figures carry their name; Two people's statistics on a desktop and on a phone.
