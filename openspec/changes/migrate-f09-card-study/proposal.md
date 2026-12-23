# Proposal

## Why

Migrate backlog item **F09 `card-study` (extend)** from `openspec/migration/FEATURES.md` from the
legacy application, keeping its behavior: session celebration and stats. When the learner finishes
every due card of the day, the "All caught up!" page celebrates with confetti, shows the session's
statistics (total time, average per card, good and struggled cards, accuracy) and offers to mark the
source's suggested well-known words as known in one click.

## What Changes

- "All caught up!" after a started session shows a full-screen, click-through confetti animation
  (legacy's 150 falling rectangles on a decorative canvas).
- New `GET /api/source/{sourceId}/study-session/stats`: today's session's totals from the review
  logs written today for its cards (`totalDurationMs`, `averageDurationMs`, `goodCount`, `badCount`,
  `studyMode`, `personStats`), `204` without a session of the day. "All caught up!" shows them in
  the region "Session statistics".
- The source list (`GET /api/sources`) gains `suggestedKnownCardCount`: the source's ready REVIEW
  cards with stability ≥ 30, at least 5 reps and at most 1 lapse, read from the legacy
  materialized view `card_view`, which this item creates (copied from the Liquibase changelog) and
  refreshes when legacy does.
- New `GET /api/source/{sourceId}/card-ids` with the `suggestedKnown` filter, and
  `PUT /api/cards/mark-known` (readiness `KNOWN` for the listed ids).
- "All caught up!" shows the button "Mark N words as known" (`word` for one) when the current
  source has suggested cards; it marks them as known, hides itself, refreshes the source list and
  due counts and shows the success notification "N words marked as known".
- Ports the three legacy tests of the item.
- Left to later items: per-person stats with a learning partner (F37), the struggled-cards PDF
  export (F88), the other filters of `card-ids` and the cards table's mark-known action (F23-F28),
  the other count fields of the source list (F29).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-study`: the celebration on "All caught up!" (confetti, session statistics, marking the
  suggested words as known) and the session stats, card ids and mark-known APIs behind it.
- `source-management`: the source list API's `suggestedKnownCardCount` field.

## Impact

- Legacy sources: `client/src/app/study/confetti/confetti.component.{ts,css}`,
  `client/src/app/study/session-stats/session-stats.component.{ts,html,css}`,
  `client/src/app/study/stats-grid/stats-grid.component.{ts,html,css}`,
  `client/src/app/study/learn-card/learn-card.component.{html,ts}` (`sessionStats`,
  `suggestedKnownCount`, `markSuggestedCardsAsKnown`),
  `client/src/app/cards-table/cards-table.service.ts` (`fetchFilteredCardIds`,
  `markCardsAsKnown`, `markSuggestedCardsAsKnown`),
  `server/.../controller/StudySessionController.java` (`getSessionStats`),
  `server/.../service/StudySessionService.java` (`getSessionStats`, `buildSessionStats`),
  `server/.../controller/CardController.java` (`getFilteredCardIds`, `markCardsAsKnown`),
  `server/.../service/CardService.java` (`getSourceStats`, `getFilteredCardIds`,
  `markCardsAsKnown`), `server/.../controller/SourceController.java` (`getSources`),
  `server/.../repository/CardRepository.java` (`getSourceCardStats`),
  `server/.../repository/CardViewRepository.java` (`refresh`),
  `server/src/main/resources/db/changelog/speech-card-health.yaml` (final `card_view`).
- Legacy tests: `test/tests/study-page.spec.ts` › "confetti celebration appears when all cards are
  caught up", "session stats appear on celebration page after completing all cards", "celebration
  marks all suggested words as known".
- Target: a new migration creating `card_view` (legacy definition, `IF NOT EXISTS`),
  `server/src/study/` (stats endpoint), `server/src/cards/` (card ids, mark known, card view
  refresh), `server/src/sources/` (`suggestedKnownCardCount`), `client/src/study/StudyPage.tsx` and
  new `client/src/study/Confetti.tsx`, `client/src/study/SessionStats.tsx`,
  `client/src/components/notifications.tsx` (success notification),
  `client/src/sources/useSources.ts`, `test/db.ts`, `test/tests/study.api.test.ts`,
  `test/tests/sources.api.test.ts`, `test/tests/study-page.ui.test.ts`.
