# Proposal

## Why

Migrate backlog item **F04 `card-study` (new)** from `openspec/migration/FEATURES.md` from the
legacy application, keeping its behavior: starting a study session on `/sources/{sourceId}/study`
shows a vocabulary flashcard (Hungarian front, German back with its example image), the learner
reveals it and grades it Correct or Incorrect, the card is rescheduled with FSRS-6 exactly as the
legacy client computes it, the card and a review log are stored, and "All caught up!" is shown when
nothing is due. It is the core study loop every later study item builds on, and it brings the
legacy card, review log and study session tables into the target database.

## What Changes

- New page `/sources/{sourceId}/study` (document title "Study | Learn language"): the start state
  "Ready to study?" with the "Start study session" button; the vocabulary flashcard (article
  "Flashcard"), revealed and hidden by clicking it; a labelled list of the session's due cards
  with their FSRS state ("State: New", ...); the "Incorrect" and "Correct" buttons, shown only
  when the card is revealed; and the "All caught up!" empty state.
- Grading runs the legacy FSRS-6 scheduler (same library version, parameters and middleware) in
  the browser and sends the new scheduling with the rating to `PUT /api/card/{cardId}`, which
  stores the card, writes a review log and moves the card behind the rest of today's session.
- New endpoints, in the legacy paths, roles and JSON formats: `POST /api/source/{sourceId}/study-session`
  (create or reuse today's session), `GET /api/source/{sourceId}/study-session/current-card`,
  `PUT /api/card/{cardId}` (scheduling and rating only) and `GET /api/image/{id}` (example images
  from file storage). The study endpoints use the browser's time zone from the `X-Timezone`
  header, which the client now sends with every API request, as legacy does.
- New Diesel migration creating `cards`, `review_logs`, `study_sessions` and
  `study_session_cards` with their legacy columns, constraints and indexes.
- The test pod gets the file storage directory the server reads images from, and the test helpers
  `createCard`, `getCardFromDb`, `getReviewLogsByCardId`, `uploadMockImage` and the image colour
  helpers with the legacy SQL and logic.
- Left to later items: "Welcome back!" continue state, skip and the ordering tests (F06),
  keyboard and source selector (F07), bounded dots layout (F08), celebration and stats (F09),
  responsive layout tests (F10), card limits (F13), card menu (F14, F19), partners (F37, F39),
  audio (F64), other card types (F69, F73, F80), Pomodoro (F89), new card introduction (F98).

## Capabilities

### New Capabilities

- `card-study`: studying a source's due cards: the study session of the day, the vocabulary
  flashcard and its reveal, FSRS grading with stored review logs, the empty state, and the study,
  card update and image APIs behind them.

### Modified Capabilities

None.

## Impact

- Legacy sources: `client/src/app/study/learn-card/`, `client/src/app/study/learn-vocabulary-card/`,
  `client/src/app/study/image-card.css`, `client/src/app/study/learn-card-skeleton/`,
  `client/src/app/study/session-dots/`, `client/src/app/shared/card-grading-buttons/`,
  `client/src/app/fsrs-grading.service.ts`, `client/src/app/shared/state/fsrs-scheduler.ts`,
  `client/src/app/shared/state/card-state.ts`, `client/src/app/study-session.service.ts`,
  `client/src/app/utils/date-mapping.util.ts`, `client/src/app/utils/fetchAsset.ts`,
  `client/src/app/utils/timezone.interceptor.ts`, `client/src/app/shared/word-type-translations.ts`,
  `client/src/app/shared/gender-translations.ts`, `client/src/app/app.routes.ts` (`sources/:sourceId/study`,
  title "Study"); `server/.../controller/StudySessionController.java`,
  `server/.../service/StudySessionService.java`, `server/.../controller/CardController.java`
  (`updateCard`), `server/.../controller/ImageController.java` (`getImage`),
  `server/.../service/FileStorageService.java`, `server/.../util/TimezoneUtils.java`, the entities
  `Card`, `ReviewLog`, `StudySession`, `StudySessionCard`, the models `CardResponse`, `CardData`,
  `ExampleData`, `ExampleImageData`, `AudioData`, `CardUpdateRequest`, `StudySessionResponse`,
  `StudySessionCardResponse`; `server/src/main/resources/db/changelog/db.changelog-master.yaml`
  (changesets 4, 7, 18, 19, 21, 21b, 24, 37); `test/utils.ts`, `test/fixtures.ts`.
- Legacy tests: `test/tests/study-page.spec.ts` › "v6 scheduling preserves stored ${state} progress
  when grading ${button}" (8 variants), "study page shows start button initially", "study page
  initial state", "study page revealed state", "grading buttons visibility after reveal",
  "incorrect button functionality", "correct button functionality", "grading card updates
  database", "grading card creates review log", "grading with no next card shows empty state".
- Target: new `server/migrations/<timestamp>_create_cards_and_study_sessions/`, `server/src/schema.rs`,
  new `server/src/study/`, `server/src/cards/`, `server/src/images.rs`, `server/src/timezone.rs`,
  `server/src/config.rs` (`STORAGE_DIRECTORY`), `server/src/lib.rs`, `server/Cargo.toml` (chrono,
  chrono-tz, serde_json, uuid); new `client/src/study/`, `client/src/App.tsx`,
  `client/src/lib/api.ts` (`X-Timezone`), `client/package.json` (`ts-fsrs` 6.0.1); `test/test-pod.yaml`
  (storage volume), `test/db.ts`, new `test/storage.ts`, `test/app.ts`, `test/fixtures.ts`, new test
  files in `test/tests/`.
- Database: four new tables in schema `learn_language`, copied from the legacy changelog. No
  deployment changes (the deployment already mounts `/app/storage` and sets `STORAGE_DIRECTORY`).
