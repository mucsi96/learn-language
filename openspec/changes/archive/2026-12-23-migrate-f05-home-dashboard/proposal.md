# Proposal

## Why

Migrate backlog item **F05 `home-dashboard` (new)** from `openspec/migration/FEATURES.md` from the
legacy application, keeping its behavior: the home page lists every source as a tile with its due
card counts per FSRS state, and a tile with due cards links to the source's study page. The counts
follow the legacy rules exactly: only `READY` cards due before the end of the caller's day, the
source's card limit (50 for Goethe A1 in the test data) and new card limit, and, once a study
session exists today, the session's own cards. It is the entry point to studying, which F04 made
reachable only by typing its URL.

## What Changes

- The home page (`/`) shows a loading indicator "Loading study overview" until the sources and the
  due counts have arrived, then the welcome heading and text (from F01) followed by a section
  "Ungrouped sources" with one tile per source: the source name as a heading with one coloured
  chip per FSRS state that has due cards (`title` "New", "Learning", "Review" or "Relearning",
  text = count). A tile with due cards links to `/sources/{sourceId}/study`; a tile without due
  cards is dimmed and its link is disabled.
- New endpoint `GET /api/sources/due-cards-count` (role `readDecks`, required `X-Timezone`), in
  the legacy path and JSON format `[{"sourceId","state","count"}]`: for a source without a study
  session today, its `READY` cards due before the next local midnight, limited to the source's
  `card_limit` earliest-due cards and then to `new_card_limit` new cards; for a source with a study
  session today, its session's `READY` cards due before the next local midnight.
- The test helper `createCardsWithStates` from the legacy `test/utils.ts`, with the same data.
- Left to later items: grouping tiles into a section per source group (F33), the "Listen" action
  of audio collection tiles (with audio collections), the header source selector with these
  counts (F07), and refreshing the counts after card edits, imports and reviews of in-review cards
  (with those features).

## Capabilities

### New Capabilities

- `home-dashboard`: the home page's overview of the sources with their due card counts per FSRS
  state, the tiles that lead to studying, and the due card count API behind it.

### Modified Capabilities

- `app-shell`: the home page welcome is shown once the home page's data has loaded, after its
  loading indicator.

## Impact

- Legacy sources: `client/src/app/home/home.component.{html,ts,css}`,
  `client/src/app/due-cards.service.ts`, `client/src/app/sources.service.ts`,
  `client/src/app/shared/state/state.component.{html,ts,css}`, `client/src/app/study-session.service.ts`
  and `client/src/app/study/learn-card/learn-card.component.ts` (`refetchDueCounts()` calls);
  `server/.../controller/SourceController.java` (`getDueCardsCountBySource`),
  `server/.../service/CardService.java` (`getDueCardCountsBySource`),
  `server/.../repository/CardRepository.java` (`findDueCardCountsGroupedByStateAndSource`),
  `server/.../repository/StudySessionRepository.java` (`findWithCardsById`),
  `server/.../repository/specification/StudySessionSpecifications.java` (`createdOnOrAfter`),
  `server/.../model/SourceDueCardCountResponse.java`, `server/.../util/TimezoneUtils.java`;
  `test/utils.ts` (`createCardsWithStates`, `createSource` seeds with `cardLimit: 50` for goethe-a1).
- Legacy tests: `test/tests/home-page.spec.ts` › "displays source list", "due cards count by
  state", "due cards limited to max 50", "due cards limited to max 50 mixed states", "due card
  counts are independent per source when study session exists", "cards due later today are
  counted regardless of time of day", "in review cards not on home page".
- Target: `server/src/sources/` (new `due_counts.rs` and its store queries, route in `mod.rs`);
  `client/src/home/HomePage.tsx`, a shared sources query, the FSRS state names and colours shared
  with `client/src/study/QueueDots.tsx`, `client/src/study/StudyPage.tsx` (refresh of the counts);
  `test/db.ts` (`createCardsWithStates`), `test/tests/home-page.ui.test.ts`, new
  `test/tests/due-cards.api.test.ts`.
- Database: reads `sources`, `cards`, `study_sessions` and `study_session_cards`. No schema change,
  no deployment change.
