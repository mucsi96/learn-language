# Design

## Context

See proposal.md (Why) and `specs/card-study/spec.md` for the behavior. After F01-F03 and F99 the
target has the shell (`client/src/App.tsx` routing on `usePathname()`, `useDocumentTitle`,
`fetchApi` with the legacy error notification), the `ReadDecks` and `CreateDeck` extractors
(`server/src/auth.rs`), `DbConn`, `AppError`, the extractors in `server/src/extract.rs`, the
`sources`, `documents`, `learning_partners` and `source_groups` tables, and a test harness that seeds
the legacy default sources before every UI test (`test/db.ts` `cleanupDbRecords()`). There is no
card table, no file storage and no `X-Timezone` handling yet.

## Legacy reference

| Behavior | Legacy source |
| --- | --- |
| Route `sources/:sourceId/study`, `title: 'Study'` (→ "Study \| Learn language"); the header's source selector outlet (F07) | `client/src/app/app.routes.ts` |
| Page states: skeleton while checking/starting; start state (`school` icon, `<h2>Ready to study?</h2>`, `<p>Click start to begin your study session.</p>`, `button aria-label="Start study session"` with `play_arrow` icon and text "Start"); "Welcome back!" variant (F06); card container with the card (click → `toggleReveal()`), skeleton while `currentCard` loads; empty state (`<app-confetti>` F09, `school` icon, `<h2>All caught up!</h2>`, `<p>No cards are due for review right now.</p>`, `<p>Great job keeping up with your studies! 🎉</p>`, mark-known button and stats F09); grading row: `app-session-dots`, grading buttons and card actions (F06/F14/F19), both `visibility: hidden` until revealed or while loading | `client/src/app/study/learn-card/learn-card.component.{html,ts,css}` |
| Session flow: `POST /api/source/{id}/study-session` → `introductionCards` empty (DIRECT) → `pomodoro.startIfInactive()` (F89) → `hasSession` → `GET .../current-card` (`null` on 204 → empty state); after grading `refreshSession()` reloads the current card | `client/src/app/study-session.service.ts` |
| Vocabulary card: host `role="article" aria-label="Flashcard"`; image section with the selected example's favorite images, each fetched as a blob (`fetchAsset` → `URL.createObjectURL`), `alt` = shown example text, skeleton while loading; chip `aria-label="Word type"` (Hungarian type name, coloured); `<h2>` = `translation.hu` (front) or `word` (back, coloured by gender); `<span class="sr-only">Gender: {Masculine/Feminine/Neuter}</span>` only revealed; forms `join(', ')` with `visibility: hidden` until revealed; example = selected example's `hu` (front) / `de` (back). Audio playback effect (F64) | `client/src/app/study/learn-vocabulary-card/`, `client/src/app/study/image-card.css`, `client/src/app/utils/fetchAsset.ts`, `client/src/app/shared/word-type-translations.ts`, `client/src/app/shared/gender-translations.ts` |
| Dots: host `role="group" aria-label="Due cards"`, `div role="list" aria-label="Study queue"`, per queue entry `div role="listitem"` (`aria-current="step"` for the current card, `title`) holding `span role="img" aria-label="State: New/Learning/Review/Relearning"`; state colours NEW `#2196f3`, LEARNING `#4caf50`, REVIEW `#ffc107`, RELEARNING `#f44336`; grid positions, 60px max height and animations (F08) | `client/src/app/study/session-dots/` |
| Grading buttons: `Incorrect` (`close` icon, error colour) → `Again`, `Correct` (`check` icon, success colour) → `Good`; disabled while grading; errors logged and the card stays | `client/src/app/shared/card-grading-buttons/` |
| Grading: `scheduler.review({card: toSchedulerCard(card), now: new Date(), grade})`, `PUT /api/card/{id}` with `toCardUpdate(result)` (dates `toISOString()`), `learningPartnerId ?? null`, `rating` (`Rating.Again` 1, `Rating.Good` 3), `reviewDuration` (`toggleReveal()` sets it to `Date.now() - cardShownAt` on every hidden → revealed transition, so the latest reveal before grading wins; `onCardProcessed()` resets it and `cardShownAt` to `null` after grading; `toggleReveal()` does nothing while the card loads or a grade is pending; `null` when never revealed) | `client/src/app/fsrs-grading.service.ts`, `client/src/app/study/learn-card/learn-card.component.ts` |
| Scheduler: `ts-fsrs` 6.0.1, `defineScheduler({ model: FSRS6Model, chrono: dateChrono })` with the desired retention, fuzzing, stats, scheduled days, learning steps, maximum interval and monotonic interval middlewares; config `weights: migrateFSRS6Parameters()`, `fractionalDays: false`, `enableShortTerm: true`, `numRelearningSteps: 1`, `desiredRetention: 0.9`, `learningSteps: ['1m','10m']`, `relearningSteps: ['10m']`, `enableFuzz: false`, `maximumInterval: 36500`, `clearStatsOnForget: false`; `toSchedulerCard` (state map, `lastReviewAt` `null` for NEW, `scheduleStatus` new/learning/review/learning), `toCardUpdate` (elapsed days = `chrono.difference(lastReviewAt, reviewTime)` or 0) | `client/src/app/shared/state/fsrs-scheduler.ts`, `client/src/app/shared/state/card-state.ts` |
| Dates: responses' `due`/`lastReview` get a `Z` appended and are parsed as UTC; requests send `toISOString()` | `client/src/app/utils/date-mapping.util.ts` |
| `X-Timezone: Intl.DateTimeFormat().resolvedOptions().timeZone` on every request | `client/src/app/utils/timezone.interceptor.ts` |
| `POST /api/source/{sourceId}/study-session` (`readDecks`, required `X-Timezone`): lock the source (`PESSIMISTIC_WRITE`, 404 "Source not found"), delete all sessions `created_at < startOfDay`, return today's session if any, else due cards (`readiness = READY AND due < startOfNextDay AND source_id`, `ORDER BY due`, card limit F13, new card limit F13), session `id` UUID v4, `created_at = now(UTC)`, `study_mode` `SOLO` (partner F39), cards at positions 0.. (`version` 0 by `@Version`, `swap_applies` false). Response `{sessionId, pomodoroEndsAt (F89), introductionCards (F98)}` | `server/.../controller/StudySessionController.java`, `server/.../service/StudySessionService.java` (`createSession`, `resolveSessionDueCards`, `assignCardsSolo`, `toSessionResponse`), `repository/SourceRepository.java` (`findByIdWithLock`), `repository/specification/CardSpecifications.java` |
| `GET .../study-session/current-card` (`readDecks`, `X-Timezone`): today's session (`created_at >= startOfDay`), eligible = session cards with `READY` and `due < startOfNextDay` by position; 204 when none. `StudySessionCardResponse {card, learningPartnerId, turnName (F37), studyMode, queue[{id,state}]}` | `StudySessionService.getCurrentCardBySourceId`, `findNextCard`, `model/StudySessionCardResponse.java` |
| `startOfDayUtc`/`startOfNextDayUtc`: `LocalDate.now(zone).atStartOfDay(zone)` in UTC; `ZoneId.of` failure → 400 "Invalid timezone"; missing header → 400 | `server/.../util/TimezoneUtils.java` |
| `PUT /api/card/{cardId}` (`createDeck`, `X-Timezone`, `@Transactional`): 404 "Card not found"; each non-null field of `CardUpdateRequest` is set (`data`, `readiness`, `flagged` belong to later items); `cardRepository.save` (a full-row Hibernate update, so `data` is re-serialized); with `rating`: stability, difficulty, elapsedDays, scheduledDays required and rating 1..4, else `IllegalArgumentException` → 500 and rollback; review log (`stability`, `difficulty`, `elapsedDays`, `scheduledDays` = the request's `Float`s widened to `double`; `review = LocalDateTime.now()` in the UTC container; `learningPartner` = partner by id or `null` when unknown); `moveCardToBack` (position = max + 1, `@Version` + 1; partner swap only for `swap_applies`, never set in solo). Response `{"detail":"Card updated successfully"}` | `server/.../controller/CardController.java` (`updateCard`), `model/CardUpdateRequest.java`, `StudySessionService.moveCardToBack`, `service/LearningPartnerService.java` |
| Card JSON: `CardResponse.from` (fields and `source` sub-object), `CardData`/`ExampleData`/`ExampleImageData`/`AudioData` with their `@JsonInclude` rules; Jackson writes `LocalDateTime` as ISO local date-time without offset, `Float` like `2.118104`/`0.0`; an unknown key in stored `data` fails deserialization → 500 | `server/.../model/CardResponse.java`, `model/CardData.java`, `model/ExampleData.java`, `model/ExampleImageData.java`, `model/AudioData.java` |
| `GET /api/image/{id}` (`readDecks`): `fileStorageService.fetchFile("images/{id}.webp")`, `Content-Type: image/webp`, `Cache-Control: public, max-age=31536000, immutable`; missing file → `RuntimeException` → 500 | `server/.../controller/ImageController.java`, `service/FileStorageService.java` (`${storage.directory}`, path must stay inside it) |
| Storage: `STORAGE_DIRECTORY=/app/storage` on a PVC in production; `test/storage` mounted at `/app/storage` in the legacy pod | `scripts/deploy.sh`, `test/test-pod.yaml` |
| Test data: `createCard` (SQL below), `getCardFromDb`, `getReviewLogsByCardId`, `uploadMockImage` (writes `test/storage/images/<uuid>.webp`), `yellowImage`/`greenImage`/`redImage`/`blueImage` (10x10 PNG base64), `getImageContent` (waits for `complete` and a `blob:` src, reads the blob), `getImageColor` (average colour in a canvas); the fixture runs `cleanupStorage()` (removes `images`, `audio`, `content-assets`) before every test | `test/utils.ts`, `test/fixtures.ts` |

Verified on the running legacy test pod (2026-12-23, `curl` with a mock token): a POST twice the same
day returns the same `sessionId`; current card answers 204 without a session; grading a card whose
stored data was `{"word":"lernen","type":"VERB","translation":{"hu":"tanulni"},"examples":[{"de":"x","isSelected":false,"images":[{"id":"a","isFavorite":false}]}]}`
with stability `2.3065` and difficulty `2.11810397` stored the card with data
`{"word":"lernen","type":"VERB","forms":null,"examples":[{"de":"x","en":null,"hu":null,"ch":null,"images":[{"id":"a"}]}],"translation":{"hu":"tanulni"}}`,
stability `2.3065`, difficulty `2.118104`, the review log with stability `2.30649995803833`,
difficulty `2.1181039810180664`, `last_elapsed_days` NULL and review time in UTC, and the session card
at position 1 with version 1; a stored `unknownKey` made both the POST and the current card fail with
500; missing `X-Timezone` → 400, `Mars/Base` → 400, `+01:00` accepted, unknown source → 404, unknown
card → 404, missing image → 500, no token → 401.

### Tables (final state of the legacy changelog, schema `learn_language`, from `pg_dump` of the legacy test database)

- `cards` (4, 21b, 37): `id varchar(255) CONSTRAINT cards_pkey PRIMARY KEY`, `source_id varchar(255)
  NOT NULL CONSTRAINT card_source_id_fkey REFERENCES sources(id)` (no `ON DELETE`),
  `source_page_number integer NOT NULL`, `data jsonb NOT NULL`, `readiness varchar(255) NOT NULL`,
  `due timestamp(6) NOT NULL`, `stability real NOT NULL`, `difficulty real NOT NULL`,
  `elapsed_days real NOT NULL`, `scheduled_days real NOT NULL`, `learning_steps integer NOT NULL`,
  `reps integer NOT NULL`, `lapses integer NOT NULL`, `state varchar(255) NOT NULL`,
  `last_review timestamp(6)`, `flagged boolean NOT NULL DEFAULT false`, `type varchar(255) NOT NULL`.
  Indexes `cards_last_review_idx (last_review)`, `idx_cards_readiness_due (readiness, due)`,
  `idx_cards_source_readiness (source_id, readiness)`.
- `review_logs` (7, 21): `id integer GENERATED BY DEFAULT AS IDENTITY CONSTRAINT review_logs_pkey
  PRIMARY KEY`, `rating integer NOT NULL`, `review_duration bigint`, `review timestamp(6) NOT NULL`,
  `card_id varchar(255) NOT NULL CONSTRAINT review_log_card_id_fkey REFERENCES cards(id)`,
  `state varchar(255) NOT NULL`, `due timestamp(6) NOT NULL`, `stability double precision NOT NULL`,
  `difficulty double precision NOT NULL`, `elapsed_days double precision NOT NULL`,
  `last_elapsed_days double precision`, `scheduled_days double precision NOT NULL`,
  `learning_steps integer`, `learning_partner_id integer CONSTRAINT review_log_learning_partner_fkey
  REFERENCES learning_partners(id) ON DELETE SET NULL`. Index `review_logs_card_review_idx
  (card_id, review DESC)`.
- `study_sessions` (18): `id varchar(255) CONSTRAINT study_sessions_pkey PRIMARY KEY`,
  `source_id varchar(255) NOT NULL CONSTRAINT study_session_source_fkey REFERENCES sources(id) ON
  DELETE CASCADE`, `created_at timestamp(6) NOT NULL`, `study_mode varchar(50) NOT NULL DEFAULT
  'SOLO'`. Unique index `study_sessions_source_date_idx (source_id, (created_at::date))`.
- `study_session_cards` (19, 24): `id integer GENERATED BY DEFAULT AS IDENTITY CONSTRAINT
  study_session_cards_pkey PRIMARY KEY`, `session_id varchar(255) NOT NULL CONSTRAINT
  study_session_cards_session_fkey REFERENCES study_sessions(id) ON DELETE CASCADE`,
  `card_id varchar(255) NOT NULL CONSTRAINT study_session_cards_card_fkey REFERENCES cards(id) ON
  DELETE CASCADE`, `position integer NOT NULL`, `learning_partner_id integer CONSTRAINT
  study_session_cards_partner_fkey REFERENCES learning_partners(id) ON DELETE SET NULL`,
  `version integer DEFAULT 0`, `swap_applies boolean NOT NULL DEFAULT false`.
- Stored formats: timestamps are UTC wall-clock values in `timestamp` (no time zone); `readiness`
  is `DRAFT|IN_REVIEW|REVIEWED|READY|KNOWN`; `state` is `NEW|LEARNING|REVIEW|RELEARNING`; `type` is
  `VOCABULARY|SPEECH|GRAMMAR|SIMPLE`; `study_mode` `SOLO|WITH_PARTNER`; `data` is the card model JSON
  (keys `word, type, gender, translation{en,hu,ch}, forms[], examples[{de,en,hu,ch,voiceGenderHint,
  isSelected,images[{id,isFavorite,model,description}]}], audio[{id,text,language,voice,model,
  selected}], translationModel, classificationModel, extractionModel, grammarTopic, hint, frontText,
  backText, topic, category`).

## Goals / Non-Goals

**Goals:** the study page's start, card, revealed, grading and empty states for vocabulary cards;
FSRS-6 grading identical to legacy; the four tables; the session, current card, card update and
image endpoints in their legacy paths, roles, headers and formats; the ten legacy tests (17 test
cases) ported; file storage in the test pod.

**Non-Goals:** `GET /api/source/{id}/study-session` and "Welcome back!" (F06), skip (F06), keyboard
and source selector (F07), dots grid layout and animations (F08), confetti, stats and mark known
(F09), responsive layout tests (F10), card and new card limits (F13), the card actions menu (F06,
F14, F19), learning partners, `turnName` and `WITH_PARTNER` sessions (F37, F39), audio (F64),
speech, grammar and simple cards (F69, F73, F80), Pomodoro and `pomodoroEndsAt` (F89),
`introductionCards` (F98), `card_view` (see Decisions), the `data`, `readiness` and `flagged`
fields of `PUT /api/card/{id}` (F14, F19, F26, F30), and storage cleanup (F91).

## Target design

### Database

- Migration `server/migrations/<timestamp>_create_cards_and_study_sessions/up.sql` (`diesel
  migration generate --no-down`) creating `cards`, `review_logs`, `study_sessions`,
  `study_session_cards` exactly as under "Tables" (`CREATE TABLE IF NOT EXISTS` with inline
  constraints, `CREATE [UNIQUE] INDEX IF NOT EXISTS` with the legacy names), so the legacy production
  tables are left as they are at cutover. Regenerate `server/src/schema.rs`. `resetState()` already
  truncates every table; none has seed rows.

### Server

- `Cargo.toml`: `chrono` (serde), `chrono-tz`, `serde_json`, `uuid` (v4); Diesel features `chrono`
  and `serde_json`.
- `server/src/timezone.rs`: `CallerDay` extractor reading `X-Timezone` (missing or unknown →
  `AppError::Invalid("Invalid timezone")`, 400). Pure `parse_zone(&str)` accepts what `ZoneId.of`
  accepts for browsers and simple callers: tz database ids (`chrono-tz`, which includes `UTC`,
  `GMT`, `UT`, `Etc/*`), `Z`, and fixed offsets `±h`, `±hh`, `±hh:mm`, `±hhmm`, `±hh:mm:ss`,
  `±hhmmss` (within ±18:00), optionally prefixed with `UTC`, `GMT` or `UT` (`ZoneOffset.of` and
  `ZoneId.of` forms). Pure `day_bounds(zone, now_utc) -> (start_of_day, start_of_next_day)` as UTC
  `NaiveDateTime`s (local midnight; when midnight does not exist, the first instant of the day, as
  `atStartOfDay` does). `cargo test` covers the forms (including `UT+1`, `+1`, `GMT-05:30`), a DST change day in `Europe/Zurich` and
  `Asia/Tokyo`.
- `server/src/cards/`:
  - `model.rs`: `CardData`, `Example`, `ExampleImage`, `Audio` with `#[serde(rename_all =
    "camelCase", deny_unknown_fields)]` and the legacy inclusion rules (`Option` fields written as
    `null` for the always-present ones; `skip_serializing_if` for `gender` (none or empty),
    `isSelected`/`isFavorite`/`selected` (none or false) and the `NON_NULL` fields). Reading and
    writing `data` always goes through it, so an unknown key fails (500) and a grading write stores the
    normalized form. `cargo test` covers the probe data above and each inclusion rule.
  - `CardResponse` (+ `CardSourceResponse`, reusing the F03 wire enums from `sources`), built from a
    `CardRow` joined with its source; dates as `NaiveDateTime` (ISO without offset), floats as `f32`.
  - `mod.rs`: `PUT /card/{card_id}` → `update(_: CreateDeck, day: CallerDay, Path, DbConn,
    Json<CardUpdate>)`. `CardUpdate` holds the scheduling fields as `Option` (`f32` for the legacy
    `Float`s, dates parsed from `…Z` or offset-less strings into UTC `NaiveDateTime`), `rating`,
    `learning_partner_id`, `review_duration`; other request keys are ignored, as Jackson does. In one
    transaction: load the card (404), validate a grading (rating 1..4, the four required values;
    else `AppError::Internal`, 500, nothing written), update the non-null columns plus `data`
    re-serialized through the model, insert the review log (floats widened with `f64::from`,
    `review = Utc::now().naive_utc()`, partner id kept only when the partner exists), and move the
    card to the back of the card's source session of the caller's day (`position = max + 1`,
    `version = coalesce(version, 0) + 1`).
- `server/src/study/`: `POST /source/{source_id}/study-session` and `GET
  /source/{source_id}/study-session/current-card` (`ReadDecks`, `CallerDay`). Create runs in one
  transaction: `SELECT … FROM sources WHERE id = $1 FOR UPDATE` (404), `DELETE FROM study_sessions
  WHERE created_at < start_of_day`, today's session (`source_id = $1 AND created_at >=
  start_of_day`; more than one → 500, as Spring Data does) returned as is, else the due cards
  (`readiness = 'READY' AND due < start_of_next_day AND source_id = $1 ORDER BY due`), each with its
  `data` read through the typed card model as legacy's Hibernate load of the `Card` entities does (an
  unknown key → `AppError::Internal`, 500, and the transaction rolls back, so no session is written),
  inserted with
  a new session (`Uuid::new_v4()`, `created_at = Utc::now().naive_utc()`, `'SOLO'`) at positions
  0.., `version` 0, `swap_applies` false. Current card: the session cards joined with their cards
  and sources, filtered and ordered as legacy, mapped to `{card, learningPartnerId, studyMode,
  queue}` (`learningPartnerId` from the session card, `null` in solo); `StatusCode::NO_CONTENT`
  otherwise. Response structs written with `null`s, no `skip_serializing_if`.
- `server/src/images.rs`: `GET /image/{id}` (`ReadDecks`): the `Path` extractor percent-decodes the
  segment, so `..%2F..%2Fx` arrives as `../../x`. Before reading, the id is checked as legacy's
  `FileStorageService.resolveFilePath` does (path kept inside the storage directory): an id that
  contains `/`, `\` or a NUL byte is rejected with `AppError::Internal` (500, the status legacy's
  failed path check gives through its `RuntimeException`) and no file is opened. Without separators
  `<id>.webp` is a single file name ending in `.webp` (never `.` or `..`), so the joined path
  `<storage>/images/<id>.webp` always stays inside the images directory. Then it reads the file with
  `tokio::fs::read`; missing or unreadable → `AppError::Internal`;
  headers `Content-Type: image/webp`, `Cache-Control: public, max-age=31536000, immutable`.
- `server/src/config.rs`: `storage_directory: PathBuf` from the required `STORAGE_DIRECTORY` env
  variable in both modes (production sets it in `scripts/deploy.sh` already); `AppState` gets it.
- `server/src/lib.rs` merges the three routers into `api`.

### Client

- `client/src/lib/api.ts`: every request carries `X-Timezone:
  Intl.DateTimeFormat().resolvedOptions().timeZone` (merged into `init.headers`); new
  `fetchAssetUrl(path)` fetches with the same failure handling and returns
  `URL.createObjectURL(blob)` (legacy `fetchAsset`).
- `client/package.json`: `ts-fsrs` pinned to `6.0.1`.
- `client/src/study/fsrs.ts`: the legacy `fsrs-scheduler.ts`, `card-state.ts` and date mapping
  ported as is (same imports from `ts-fsrs`, `ts-fsrs/middlewares`, `ts-fsrs/models/fsrs-6`, same
  config), exposing `gradeCard(card, grade, now)` → the PUT body. Vitest unit test
  `fsrs.test.ts` (a complex utility): the eight v6 cases (elapsed days, reps, state, rating) and
  `lastReviewAt` ignored for NEW.
- `client/src/study/types.ts`: `Card`, `CardData`, `Example`, `ExampleImage`, `StudySessionCard`.
- `client/src/App.tsx`: `/sources/<sourceId>/study` (regex on the path, `decodeURIComponent`) →
  `<StudyPage key={sourceId} sourceId={sourceId} />`.
- `client/src/study/StudyPage.tsx`: `useDocumentTitle("Study")`; local `started` state; start state
  (shadcn `Empty` with a school icon, `h2` "Ready to study?", the text and a `Button`
  `aria-label="Start study session"` with a play icon and "Start"); `useMutation` POST, then
  `started`; `useQuery(["study", sourceId, "current-card"], enabled: started)` (`undefined` on 204);
  placeholders (`CardSkeleton`, shadcn `Skeleton`) while starting or loading; empty state ("All
  caught up!", the two texts); otherwise the card container (`onClick` toggles reveal and
  does nothing while the card loads or a grade is pending, as legacy's `toggleReveal()`; every
  hidden → revealed transition sets `reviewDuration` to the ms since the card was shown, overwriting
  an earlier value, so the latest reveal before grading is stored) with `VocabularyCard`, then the grading row with
  `QueueDots` and `GradingButtons` (wrapped in `invisible` until revealed and while loading). After a
  successful grade: reset reveal, reset `reviewDuration` and the shown time to `null` (the shown
  time is set again when the next card loads) and refetch the current card. A non-vocabulary card shows the card
  container without content until its item (F69, F73, F80).
- `client/src/study/VocabularyCard.tsx`: `<article aria-label="Flashcard">` with the image section
  (one `ExampleImage` per favorite image: `useQuery(["image", id], fetchAssetUrl, staleTime:
  Infinity)`, `<img alt={exampleText}>`, `Skeleton` while loading), the word type chip
  (`aria-label="Word type"`), `<h2>` word, `sr-only` gender text, forms (`invisible` on the front)
  and example; `wordTypes.ts` and `genders.ts` hold the legacy names.
- `client/src/study/QueueDots.tsx`: `<div role="group" aria-label="Due cards">` with `<div role="list"
  aria-label="Study queue">`, one `role="listitem"` per queue entry (`aria-current="step"` and title
  for the current card) holding `<span role="img" aria-label="State: …">`; simple wrapped row.
- `client/src/study/GradingButtons.tsx`: `useMutation` PUT `/api/card/{id}` with
  `fsrs.gradeCard(…)` and `{learningPartnerId: null, rating, reviewDuration}`; both buttons disabled
  while pending; on failure the notification from `fetchApi` is shown and the card stays.
- Colours: the legacy word type, gender and state colours carry meaning; they are defined once as
  theme variables in `client/src/index.css` (`--word-type-*`, `--gender-*`, `--card-state-*`) with
  the legacy hues and used through Tailwind, never as literals in components. The card surface uses
  the theme's card colours.
- Layout (mobile-first, one layout): the card fills the available height; image section on top
  (`flex-1`, min height `min(10rem, 25dvh)`, `object-cover`), content below; from `md` the image takes
  55% on the left and the content scrolls on the right; the grading row below the card has the
  buttons side by side (icons from `md`) and the dots full width under them. F10 ports the layout
  tests.

### Test harness

- `test/test-pod.yaml`: server env `STORAGE_DIRECTORY=/app/storage` and a `storage` volume
  (`hostPath: test/storage`, `DirectoryOrCreate`) mounted there; `test/storage/` git-ignored.
- `test/storage.ts`: `STORAGE_DIR`, `cleanupStorage()` (legacy: removes `images`, `audio` and
  `content-assets`), `uploadMockImage(buffer)`, `yellowImage`, `redImage`, `blueImage`,
  `greenImage` (legacy bytes).
- `test/app.ts`: `getImageContent(locator)` and `getImageColor(page, data)` as legacy.
- `test/db.ts`: `createCard` with the legacy SQL and defaults (`cardType` `VOCABULARY`, `state`
  `NEW`, `learningSteps` 0, `due` one day ago, numbers 0, `lastReview` null, `readiness` `READY`,
  `flagged` false, `sourcePageNumber` 1), `getCardFromDb`, `getReviewLogsByCardId`,
  `getStudySessionCardsBySource` and `createStudySession` (legacy SQL; the last two for API tests).
- `test/fixtures.ts`: the auto fixture also runs `cleanupStorage()`, as the legacy fixture does.

## Test port plan

| Legacy test (`test/tests/study-page.spec.ts`) | Target file | Notes |
| --- | --- | --- |
| "v6 scheduling preserves stored ${state} progress when grading ${button}" (4 states × 2 buttons) | `test/tests/study-page.ui.test.ts` | as is: `createCard`, `page.clock.setFixedTime`, `waitForResponse` on the PUT and its `postDataJSON()`, `getCardFromDb`, `getReviewLogsByCardId` |
| "study page shows start button initially" | same | as is |
| "study page initial state" | same | `uploadMockImage`, `getImageContent`, `getImageColor`; `getByRole('listitem').first()` requires that no list item precedes the dots on the page |
| "study page revealed state" | same | as is |
| "grading buttons visibility after reveal" | same | as is |
| "incorrect button functionality" | same | as is |
| "correct button functionality" | same | as is |
| "grading card updates database" | same | as is (`expect(…).toPass()`) |
| "grading card creates review log" | same | as is |
| "grading with no next card shows empty state" | same | as is |

Each test keeps its title, data and every assertion; imports change to `../fixtures.ts`, `../db.ts`,
`../storage.ts` and `../app.ts`. The legacy fixture's `setupTestRateLimits()` is not run (F54, as in
F03).

Target-only tests:

- `test/tests/study.api.test.ts` (Vitest; arranges with `createDefaultSources()`, `createCard`,
  `createStudySession` and direct SQL): every scenario of "Session cards of the day", "One session
  per source and day", "Study session API", "Current card API", "Card JSON format", "Card data
  format", "Card update API for grading", "Position and version", "Study API access" and "Caller time
  zone".
- `test/tests/images.api.test.ts`: "Stored image", "Missing image", 401 without a token.
- `test/tests/study-page.ui.test.ts`: "study page title", "start with nothing due shows all caught
  up", "noun word type chip", "only favorite images of the selected example", "queue of two new
  cards", and an "@phone" variant of "study page revealed state" with `expectNoSidewaysScrolling`.
- `cargo test`: `timezone` and `cards::model`; Vitest: `client/src/study/fsrs.test.ts`.

## Decisions

- **FSRS stays in the browser, with the same `ts-fsrs` 6.0.1 and config**: the legacy v6 test reads
  the computed scheduling from the `PUT /api/card/{id}` request body, so the client must compute it;
  the same library and parameters give identical values (floats included) to the legacy app.
  Alternative: a Rust FSRS crate on the server - rejected: another implementation can differ in
  rounding and middleware behavior, and it would change the request contract the test checks.
- **Re-serialize `data` on grading**: legacy's full-row Hibernate update rewrites `data` in the
  normalized model form (verified on the legacy pod). Writing it through the same typed model keeps
  the stored bytes identical to what legacy would store. Alternative: update only the scheduling
  columns - rejected: stored data would diverge from legacy's for the same action.
- **Typed card model with `deny_unknown_fields`**: legacy fails on unknown stored keys; the typed
  model reproduces that and the inclusion rules in one place, reused by later card items.
- **Minimal dots now**: the ported tests locate the state through the dots
  (`getByRole('listitem').first().getByLabel('State: New')`), so the accessible list ships here;
  F08 adds its bounded grid, positions and transitions.
- **No `card_view` yet**: nothing in this item reads it and legacy's grading path
  (`cardRepository.save`) does not refresh it; it is created and refreshed by the first item that
  reads it (F23 cards table, F29 source counts). The backlog note listing it for F04 is resolved
  this way.
- **Session endpoints subset**: `GET …/study-session` belongs to the "Welcome back!" state (F06);
  `POST …/study-session/restart` is not called by any client (see Observations); `pomodoroEndsAt`,
  `introductionCards` and `turnName` come with the features that read them (F89, F98, F37).
- **No router library**: one more pattern in the `App.tsx` switch is enough (as in F03).

## Risks / Trade-offs

- [Rootless Podman may not let the server container read files the host test process writes in
  `test/storage`] → the legacy pod does the same with a `hostPath` volume; the image step verifies it
  and, if needed, the server image reads as the mapped user (`podman kube play --userns=keep-id`).
- [A test crossing local midnight can see a card due "later today" become "tomorrow"] → same as
  legacy; the tests use cards due yesterday or minutes ahead.
- [`page.clock.setFixedTime` freezes `Date.now()` in the v6 test] → TanStack Query timers still
  run; the study page does not rely on elapsed time for anything but `reviewDuration`.
- [Re-serializing `data` drops values the typed model does not know] → impossible in practice: such
  data cannot be read by legacy either (500), and the model mirrors the legacy one field by field.

## Observations

- Untested legacy behavior kept: creating any session deletes every session (of every source)
  created before the caller's day start; the same day's session is reused even if new cards became
  due; cards that are not `READY` or are due from the next local day on are excluded both when the
  session is built and when the current card is read; a graded card goes behind all others, also on
  Correct; the session card's `version` grows by one per move; `created_at` and review times are UTC
  while the day bounds come from `X-Timezone`.
- Suspected legacy bugs kept: an invalid grading (rating outside 1..4, missing stability,
  difficulty, elapsed or scheduled days) answers 500 instead of 400; a missing image answers 500
  instead of 404; an unknown `learningPartnerId` is stored as no partner without an error; a
  `readDecks`-only user can study but not grade (`PUT` needs `createDeck`); review logs store the
  request's `float` values widened to `double` (`2.30649995803833`); the unique index uses the UTC
  date while sessions are looked up by the caller's local day, so with a zone ahead of UTC two
  sessions can exist and the lookup then fails with 500.
- Response details: Jackson prints fractional seconds with the fewest digits
  (`…31.21678`), the target with 3, 6 or 9 (`…31.216780`); both are the same instant for the client,
  and no other system reads these endpoints. Jackson ordered the `data` keys alphabetically in the
  probe; JSON key order carries no meaning and is not kept.
- Image path safety: legacy keeps every file path inside the storage directory
  (`FileStorageService.resolveFilePath`, failure → 500) and Spring Security's firewall rejects
  encoded slashes. Axum decodes `%2F` in the path parameter, so the target checks the id itself
  (no `/`, `\` or NUL, 500 otherwise). The target-only API test "Path traversal id is not served"
  guards it; it asserts only "not 200, not the file", because legacy answers such a request before
  reaching the controller.
- `POST /api/source/{sourceId}/study-session/restart` exists in legacy but no client calls it
  (`grep` over `client/src` and the KOReader plugin); it is not ported and has no backlog item. Add
  one if a caller is found.
- Unlinked page: no link leads to the study page until the home page tiles (F05) and the source
  selector (F07); it is reachable by URL, as the legacy tests open it.
- Until F06 the study page always opens in the start state; starting on a day with a session
  continues it, as legacy's POST does. Until F13 sessions take every due card although goethe-a1 has
  a card limit of 50; no F04 test creates more than 50 due cards. Until F37/F39 sessions are always
  `SOLO`, also for a source with a learning partner (none can be assigned before F36).
- Left to later items: F06 (continue state, skip, ordering tests), F07, F08, F09, F10, F13, F14, F19,
  F37-F39, F64, F69, F73, F80, F89, F91, F98.
