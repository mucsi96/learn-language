# Design

## Context

See proposal.md (Why) and `specs/home-dashboard/spec.md` for the behavior. After F01-F04 and F99
the target has: the home page with only the welcome (`client/src/home/HomePage.tsx`); the Sources
page with its own `["sources"]` query (`client/src/sources/SourcesPage.tsx`); `GET /api/sources`
(`server/src/sources/`); the `cards`, `study_sessions` and `study_session_cards` tables, the
`CallerDay` extractor (`server/src/timezone.rs`, `X-Timezone`, 400 when missing or unknown), the
typed card data check `CardData::from_stored` (`server/src/cards/model.rs`) and the study page
(`client/src/study/`) whose `QueueDots.tsx` holds the FSRS state names and colour classes
(`bg-card-state-*`, defined in `client/src/index.css`). `fetchApi` sends `X-Timezone` on every
request. The test harness seeds the legacy default sources (goethe-a1 with `card_limit` 50) before
every test and can pause the database (`whilePaused("db", …)`).

## Goals / Non-Goals

**Goals:** the due count endpoint with the legacy query and session rule, the home page tiles with
chips and links, and the seven legacy home page tests passing unchanged.

**Non-Goals:** source groups (F33: the home page shows every source in the "Ungrouped sources"
section without fetching groups), the audio collection "Listen" action, the header source selector
(F07), and refreshing the counts from pages that do not exist yet.

## Legacy reference

| Behavior | Legacy source |
| --- | --- |
| Page: `@if (loading())` → `<bt-bar-loader label="Loading study overview">`; else `<h1>Welcome to Learn Language</h1>`, `<p>Select a source to start learning:</p>`, a `<section aria-label="{group} sources">` per non-empty group (F33) and, when there are ungrouped sources, `<section aria-label="Ungrouped sources">` with `<h2>Ungrouped</h2>` only when a group section exists. `loading = sources.isLoading() \|\| groups.isLoading() \|\| dueCounts.isLoading()` | `client/src/app/home/home.component.{html,ts}` |
| Tile: `mat-card role="group" aria-label="{source.name}"`, class `disabled` (opacity 0.5) when `!hasDueCards && sourceType !== 'audioCollection'`; inside `a role="link"` with `routerLink` `['/sources', id, 'study']` only when it has due cards (else no `href`), `aria-disabled="{!hasDueCards}"`, `tabindex` 0 / -1; `<h2 class="source-title">{{name}} <app-state …>` per due count entry of the source, in response order; `mat-card-actions` with "Listen" for audio collections (later item) | `home.component.html` |
| Layout: host max-width 1200px, centered, padding 0 2rem; `h1` strong text; `p` muted, margin-bottom 2rem; `.sources` grid `repeat(auto-fill, minmax(min(300px, 100%), 1fr))`, `grid-auto-rows: 1fr`, gap 20px; tile surface-1 with outline border, full height; link fills the tile, centered, hover surface-2, focus-visible 2px primary outline offset 3px; content centered, padding 1.5rem; title flex-wrap centered, gap 0.5rem, 1.25rem, strong text, `overflow-wrap: anywhere` | `home.component.css` |
| Chip: `<span [attr.title]="stateName()" class="state-chip">{{count}}</span>`, inline-flex, min-width 24px, height 24px, padding 0 8px, radius 16px, 0.9rem, weight 500, white text on NEW `#2196F3`, LEARNING `#4CAF50`, REVIEW `#FFC107`, RELEARNING `#F44336`; names New/Learning/Review/Relearning | `client/src/app/shared/state/state.component.{html,ts,css}` |
| Data: `resource` loaders in root services, loaded once; `DueCardsService.refetchDueCounts()` reloads after session start and after grading (`study-session.service.ts`, `learn-card.component.ts`), and after card edits, bulk creation, audio, in-review and cards table actions (later items) | `client/src/app/due-cards.service.ts`, `client/src/app/sources.service.ts` |
| `GET /api/sources/due-cards-count` (`@PreAuthorize("hasAuthority('APPROLE_readDecks')")`, `@RequestHeader("X-Timezone")` required → 400 when missing, `parseTimezone` → 400 "Invalid timezone"): `cardService.getDueCardCountsBySource(startOfDayUtc(zone), startOfNextDayUtc(zone))` | `server/.../controller/SourceController.java` |
| Counts: `studySessionRepository.findAll(createdOnOrAfter(startOfDay))` (every source's sessions with `created_at >= startOfDay`, no order); per session `findWithCardsById` (entity graph: cards, their card, source and partner, so every session card's `data` is deserialized), filter `Card::isReady` (`readiness == READY`) and `due.isBefore(startOfNextDay)`, `groupingBy(Card::getState, counting())` into a `HashMap` (iteration order NEW, RELEARNING, LEARNING, REVIEW); then the native query below, dropping rows of sources that have a session; session entries first | `server/.../service/CardService.java` (`getDueCardCountsBySource`, `buildCountResponses`) |
| Native query `findDueCardCountsGroupedByStateAndSource(:startOfNextDay)`: CTE `ranked_cards` (`READY`, `due < :startOfNextDay`, `ROW_NUMBER() OVER (PARTITION BY source_id ORDER BY due)`, joined `sources.card_limit`, `new_card_limit`), `within_card_limit` (`card_limit IS NULL OR due_row_num <= card_limit`), `state_ranked` (`ROW_NUMBER() OVER (PARTITION BY source_id, state ORDER BY due)`), `SELECT source_id, state, COUNT(*) … WHERE new_card_limit IS NULL OR state <> 'NEW' OR state_row_num <= new_card_limit GROUP BY source_id, state` | `server/.../repository/CardRepository.java` |
| Response `SourceDueCardCountResponse {String sourceId; String state; Long count}` → `{"sourceId":"goethe-a1","state":"NEW","count":2}` | `server/.../model/SourceDueCardCountResponse.java` |
| Test data: `createCardsWithStates(sourceId, [{state, count, due_date}], baseTranslations)`: card ids `${sourceId}_${state.toLowerCase()}_${i}`, data `{word: "${state}_${i}" (lower case), type: "NOUN", translation: {en,hu,ch: "test_…"/"teszt_…"}, forms: [], examples: []}`, `learningSteps` 1 for LEARNING/RELEARNING else 0, due `due_date + cardOffset s` with one running offset across all specs; `createStudySession`; default sources with goethe-a1 `cardLimit: 50` | `test/utils.ts` |

Tables and columns read (all copied by F03/F04): `learn_language.sources (id, card_limit integer,
new_card_limit integer)`, `cards (id, source_id, data jsonb, readiness varchar, due timestamp(6) in
UTC wall time, state varchar 'NEW'|'LEARNING'|'REVIEW'|'RELEARNING')`, `study_sessions (id,
source_id, created_at timestamp(6) UTC)`, `study_session_cards (session_id, card_id)`.

Verified on the target test database (PostgreSQL of the pod, 2026-12-23) with `EXPLAIN` of the
legacy query: it runs as a `GroupAggregate` over input sorted by `source_id, state, due`, so rows come
out ordered by `source_id`, then `state` (LEARNING, NEW, RELEARNING, REVIEW).

## Decisions

### Server: `server/src/sources/due_counts.rs`

- Route `GET /sources/due-cards-count` in `sources::routes()` (nested under `/api`), extractors
  `ReadDecks`, `CallerDay`, `DbConn`. Response `Json<Vec<DueCardCount>>` with
  `#[serde(rename_all = "camelCase")] struct DueCardCount { source_id: String, state: String, count: i64 }`.
- Store functions (in `server/src/sources/store.rs` or a sibling `due_counts` store section):
  - `sessions_since(conn, day.start)`: `(id, source_id)` of every `study_sessions` row with
    `created_at >= start`, ordered by `created_at, id` (legacy has no order; this fixes one).
  - `session_cards(conn, session_id)`: `(state, readiness, due, data)` of every card in the session
    (join `study_session_cards` → `cards`).
  - `due_counts_without_session(conn, day.next_start)`: the legacy native query verbatim through
    `diesel::sql_query(...).bind::<Timestamp, _>(next_start)` (window functions are outside the
    Diesel DSL; the `server-stack` skill allows `sql_query` with `.bind` for this), with
    `ORDER BY source_id, state` appended to make the order legacy's plan produces explicit.
    Rows are `#[derive(QueryableByName)]` with `source_id: Text`, `state: Text`, `count: BigInt`.
- Functional core (pure, unit tested with `cargo test`): `session_counts(cards, next_start)` keeps
  `READY` cards with `due < next_start` and counts per state in legacy's `HashMap` order NEW,
  RELEARNING, LEARNING, REVIEW, only states with a count; `merge(session, others)` puts the session
  entries first (per session, in session order) and drops the other rows of every source that has
  a session today.
- Every session card's `data` is checked with `CardData::from_stored` (500 on failure), as legacy's
  entity load fails on a key outside the model; this matches F04's session creation.
- No transaction: legacy runs the reads without one (`getDueCardCountsBySource` is not
  `@Transactional`).

Alternative considered: computing the limits in Rust from all due cards. Rejected: the copied SQL
keeps the exact tie-breaking and limit semantics on the same database.

### Client

- `client/src/sources/useSources.ts`: the `["sources"]` query (`fetchApi<Source[]>("/api/sources")`,
  `Source = { id, name, languageLevel }`) moved out of `SourcesPage.tsx` so both pages share one
  cache entry.
- `client/src/lib/card-states.ts`: the state names and colour classes, now used by `QueueDots.tsx`
  and the new `client/src/components/state-chip.tsx` (`<span title={name}>` with the count, rounded,
  min 24px, white text on the `bg-card-state-*` colour as legacy; a `--color-card-state-foreground`
  token in `index.css` if a non-palette colour is needed, no hard-coded colours in components).
- `client/src/home/HomePage.tsx`: `useSources()` and `useDueCounts()` (`["due-cards-count"]`,
  `fetchApi<DueCount[]>("/api/sources/due-cards-count")`, in `client/src/home/useDueCounts.ts`).
  While either query `isPending`: only `<Spinner aria-label="Loading study overview">` (role
  `status`, as the Sources page). Then the existing `h1`/`p`, and when both have data a
  `<section aria-label="Ungrouped sources">` (no heading) with the grid
  `grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] auto-rows-fr gap-5`. Per source a
  `div role="group" aria-label={name}` card (border, `bg-card`, `opacity-50` without due cards)
  whose whole area is the link: with due cards `AppLink href="/sources/{encodeURIComponent(id)}/study"`
  (client-side navigation), else `<a role="link" aria-disabled="true" tabIndex={-1}>` without
  `href`. Inside, `<h2>` with the name and the source's `StateChip`s in response order, flex-wrap,
  centered, `wrap-anywhere`.
- Freshness: the study page invalidates `["due-cards-count"]` (refetching it, as legacy's
  `refetchDueCounts()`) after a session starts and after each grading. The home page keeps the
  default refetch on mount and shows the cached counts while it refetches (no loader again).

### Tests

- `test/db.ts`: `createCardsWithStates` ported from legacy `test/utils.ts` with the same ids, data,
  learning steps and one-second offsets (it calls the existing `createCard`).
- Ported UI tests keep titles, arrangement and assertions.

## Test port plan

| Legacy test (`test/tests/home-page.spec.ts`) | Target file | Helpers |
| --- | --- | --- |
| "displays source list" | `test/tests/home-page.ui.test.ts` | default sources |
| "due cards count by state" | same | `createCardsWithStates` |
| "due cards limited to max 50" | same | `createCardsWithStates` |
| "due cards limited to max 50 mixed states" (keeps its 300 ms wait) | same | `createCardsWithStates` |
| "due card counts are independent per source when study session exists" | same | `createCardsWithStates`, `createStudySession` |
| "cards due later today are counted regardless of time of day" | same | `createCardsWithStates` |
| "in review cards not on home page" | same | `createCard` (uuid ids via `randomUUID`) |

Target-only tests: in `test/tests/home-page.ui.test.ts` "tiles follow the source list order",
"chips of a source without a session", "chips of a source with a session", "tile with due cards
opens the study page", "tile without due cards is disabled", "grading lowers the count", "an
overview that cannot load shows the welcome only" (`whilePaused("db")`, settled state only; the
loader is not asserted, per the `testing` skill, and is checked by the loading-state screenshot), a
"@phone" variant of "due cards limited to max 50 mixed states" with `expectNoSidewaysScrolling`;
in the new `test/tests/due-cards.api.test.ts` the API scenarios of the spec ("Entries in the legacy
format", "Nothing due", "New card limit", "Only the session's due ready cards count", "A session of
an earlier day is ignored", "Unknown stored key in a session card", the 401/403/400 cases and "Due
counts on the local day boundary"). Server `cargo test` unit tests cover `session_counts` and
`merge`.

## Observations

- **Groups not yet fetched**: legacy shows grouped sources only in their group's section. Until
  F33 the target shows every source in "Ungrouped sources" regardless of `group_id`; no source
  has a group before F33 creates groups (the default data has none).
- **Chip order differs by path** (legacy quirk, kept): sources without a session follow the SQL
  group order (Learning, New, Relearning, Review); sources with a session follow Java's `HashMap`
  order (New, Relearning, Learning, Review). The target reproduces both explicitly.
- **Session counts ignore the card limits** and count only session cards: cards that became due
  after the session was created are not counted until tomorrow. Kept.
- **Duplicate sessions**: if a source had two sessions today, legacy would emit entries for both
  and the tile would show duplicate chips. The target iterates all sessions the same way; the
  study endpoints already prevent a second session per day.
- **Older sessions are not deleted** by this endpoint (only session creation deletes them); a
  session from an earlier day is ignored because of `created_at >= startOfDay`.
- **Ties in due time**: legacy's `ROW_NUMBER() … ORDER BY due` has no tie-breaker, so which of
  equally due cards falls under a limit is up to PostgreSQL. The copied query keeps that; tests
  use distinct due times as legacy's helper does.
- **Failure state** (untested in legacy): with Angular's `resource`, reading the value of a failed
  resource throws during rendering after the welcome is drawn, as on the Sources page (F03,
  verified there on the legacy pod: header only). The target shows the welcome without tiles; the
  implementer confirms on the legacy pod while taking the screenshots and records any difference.
- **Loader on reload**: legacy shows the loader again whenever a count reload runs while the home
  page is shown; reloads run from other pages, so in practice the home page shows cached counts.
  The target refetches on mount in the background without the loader; the counts shown are the
  same.
- **Stored states**: `cards.state` is only written by the application (NEW, LEARNING, REVIEW,
  RELEARNING); any other stored value would sort by its Java hash in legacy. The target counts it
  after the four known states.
- **Later items**: grouping (F33), "Listen" on audio collection tiles (with audio collections),
  header source selector with stats (F07), refresh after card edits/bulk creation/in-review/cards
  table actions (F19 and the items that add those pages).
