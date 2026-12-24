# Design

## Context

The specs need a Cards page for every source: a table named "Cards" with the columns "ID",
"Readiness", "State" and "Reps", one row per card of the current view, earliest due first (ties by
identifier), every card reachable by scrolling, a default view of the cards ready to study and a
draft view with its own address, rows that open nothing, a phone layout where only the table
scrolls sideways, and reads refused as forbidden without permission to read decks
(`card-management`). The Sources table's actions menu gets "Cards" as its first entry, before
"Pages" (`source-management`).

What exists on `rewrite`:

- Server: `cards/` with `POST /api/cards` (`CreateDeck`) and `store.rs` (`count_ready`,
  `add_draft`, the stored values `DRAFT` and `NEW`); `sources/` with `GET /api/sources`,
  `POST /api/sources` and `GET /api/source?id=`. The source identifier travels in the query or
  body, never as an API path segment, because it may be empty. `extract::Query` turns a missing or
  invalid parameter into 400 `{"error":"Bad request"}`. `ReadDecks` answers 403
  `{"error":"Forbidden"}` for a token without the `readDecks` role. The sources list is sorted in
  Rust by code point, so its order never depends on the database's collation.
- Data: the `cards` table exactly as in the `db` skill's `schema.sql`, with
  `idx_cards_source_readiness (source_id, readiness)`. Drafts are `readiness = 'DRAFT'`; any other
  value counts as ready to study (F03), and tests arrange ready cards as `'READY'`. `state` holds
  `NEW`, `LEARNING`, `REVIEW` or `RELEARNING` (`fsrs` skill); `reps` counts gradings.
- Client: `App.tsx` routes by `usePathname()` (`/sources/<id>/json` → `JsonSourcePage`);
  `lib/location.ts` offers `useSearch()` for a page's own state in the query; `AppLink` links
  without a reload; `fetchApi`; the one `QueryClient` reports final failures as the toast
  "An error occurred." and uses the default `staleTime` (0); `pageTitle()`; shadcn `table` (its
  container is `overflow-x-auto`), `spinner`, `dropdown-menu`. `SourcesPage` has the actions menu
  with "Pages"; `cards/api.ts` has `useImportCards`, which refreshes `["sources", id]` afterwards.
- Tests: `fixtures.ts`, `auth.ts` (`getAccessToken`, `getAccessTokenWithoutRoles`), `db.ts`
  (`createSource`, `createCard` for a new, never-studied simple card due now, `getCard`,
  `cardIds`), `app.ts` (`tableData`, `expectNoSidewaysScrolling`).

## Goals / Non-Goals

**Goals:** every scenario of both delta specs.

**Non-Goals:** completing drafts and row selection (F05), opening or editing a card from its row
(F15), filters, sorting and maintenance (F35–F40), in-app links to the draft view (F36, F42),
paging.

## Decisions

### Data model

- No migration and no `schema.sql` change: the page reads `cards.id`, `source_id`, `readiness`,
  `due`, `state` and `reps` as they are. Reason: the specs only show what the product already
  remembers.

### Server

- `cards/mod.rs` gains `GET /api/cards?sourceId=<identifier>&readiness=READY|DRAFT` on the
  existing `/cards` route (`get(list).post(create)`), inside the CSRF layer. Reason: the cards
  module owns reading cards, and the identifier stays in the query so an empty one works.
  - Handler: `ReadDecks` first, then `DbConn`, then
    `extract::Query<CardsQuery>` with `#[serde(rename_all = "camelCase")] struct CardsQuery {
    source_id: String, readiness: Readiness }`. Both parameters are required; a missing one or an
    unknown readiness answers 400 `{"error":"Bad request"}` (only the SPA calls it, and it always
    sends both).
  - `enum Readiness { Draft, Ready }` (`#[serde(rename_all = "UPPERCASE")]`, both deserialized
    from the query and serialized in the answer) with `fn of(stored: &str) -> Self` (`DRAFT` →
    `Draft`, anything else → `Ready`). Reason: one place knows that every stored value other than
    `DRAFT` means ready to study.
  - 200 with the view's cards:
    `[{"id":"test-card-1","readiness":"READY","state":"NEW","reps":0}, ...]`
    (`#[serde(rename_all = "camelCase")] struct CardSummary { id, readiness: Readiness, state:
    String, reps: i32 }`). `state` is passed through as stored. Reason: exactly the four columns
    the table shows.
  - An unknown source answers 200 `[]`: there is no existence check, its cards are simply none.
    Reason: the spec shows an unknown source's page as an empty table, so no error is needed.
  - No paging and no limit: every card of the view is returned. Reason: the spec requires every
    card reachable without paging; a source holds at most a few thousand small rows.
- `cards/store.rs` gains `async fn list(conn, source_id: &str, readiness: Readiness) ->
  QueryResult<Vec<CardListing>>` selecting `id`, `readiness`, `state`, `reps` and `due` with a
  `Selectable` struct, filtered by `source_id` and by `readiness = 'DRAFT'` (draft view) or
  `readiness <> 'DRAFT'` (default view), served by `idx_cards_source_readiness`. `count_ready`
  reuses the same "not a draft" filter expression.
- Order: a pure `fn in_due_order(cards: &mut [CardListing])` in `cards/mod.rs` sorts by `due`,
  then `id` by code point (`sort_by(|a, b| (a.due, &a.id).cmp(&(b.due, &b.id)))`). Reason: as for
  the sources list, the order of identifiers must not depend on the database's collation. It is a
  one-line comparison, so it has no unit test of its own; the ordering scenarios cover it e2e.

### Client

- Addresses: the Cards page is `/sources/<id>/cards`, its draft view
  `/sources/<id>/cards?readiness=draft`. Reason: the path names the source like the JSON page's,
  and a view of a list is page state in the query (`lib/location.ts`), which F36's readiness
  filter extends. Any other `readiness` value shows the default view.
- `cards/api.ts` gains:
  - `type CardSummary = { id: string; readiness: "READY" | "DRAFT"; state: string; reps: number }`
    and `type CardView = "ready" | "draft"`;
  - `useCards(sourceId, view)`: `useQuery({ queryKey: ["cards", sourceId, view] })` fetching
    `/api/cards?sourceId=${encodeURIComponent(sourceId)}&readiness=READY|DRAFT`;
  - `cardsPagePath(sourceId, view = "ready")`: `/sources/${encodeURIComponent(id)}/cards`, plus
    `?readiness=draft` for the draft view.
  - `useImportCards` also invalidates `["cards", sourceId]` in `onSettled`, so a cached draft view
    shows newly imported drafts.
- `App.tsx` `page()`: `/^\/sources\/([^/]*)\/cards$/` (identifier URI-decoded with
  `decodedSegment`, as for the JSON page) → `<CardsPage key={sourceId} sourceId={sourceId} />`.
- `cards/CardsPage.tsx`:
  - `<title>{pageTitle("Cards")}</title>`;
  - the view from `useSearch()`: `new URLSearchParams(search).get("readiness") === "draft"` →
    `"draft"`, else `"ready"`;
  - an `h1` "Cards" whose id labels the table (`aria-labelledby`), so the table's accessible name
    is "Cards";
  - while the query is pending, `<Spinner aria-label="Loading cards" />` (role `status`) instead
    of the table; on failure nothing (the toast reports it, an unread list is not an empty one),
    as on the Sources page;
  - once read, the shadcn `Table` with the headers "ID", "Readiness", "State", "Reps" and one
    `TableRow` per card (cells: id, readiness, state, reps). With no cards it shows only the
    headers. Reason: the table appears only with its data, so an empty table always means "no
    cards".
  - Rows have no click handler, link or role beyond `row`, so clicking one stays on the page.
    Reason: F15 adds opening a ready card; draft rows never open anything.
  - All rows are rendered; the page scrolls vertically. Reason: no paging, and a few thousand
    plain rows need no virtualization until a measurement says so.
  - Phone: the table sits in the shadcn container (`overflow-x-auto`), the ID cell may wrap
    (`break-all whitespace-normal`) and the other cells keep `whitespace-nowrap`, so the page never
    scrolls sideways and a wide table scrolls inside itself.
- `sources/SourcesPage.tsx` `SourceActions`: a first `DropdownMenuItem` "Cards" rendered as
  `<AppLink href={cardsPagePath(source.id)} />`, before "Pages". Reason: every source has cards,
  so every source offers it.

### Authentication and the test pod

- No new role: reading cards needs `readDecks` (`ReadDecks`), which the test user has;
  `getAccessTokenWithoutRoles()` gives a valid token without it. No p07 change.
- No external service, so no mock.
- `test/db.ts` `createCard` gains optional `state` (default `"NEW"`), `reps` (default 0), `due`
  (a `Date`, default now) and `lastReview` (a `Date` or `null`, default `null`), written as UTC
  (`$n::timestamptz AT TIME ZONE 'UTC'`). Reason: the ordering and table scenarios arrange cards
  in other states and with other due moments; existing callers keep their defaults.

## Scenario coverage

UI tests are in `test/tests/cards.ui.test.ts` (Playwright Test), the API test in
`test/tests/cards.api.test.ts` (Vitest), and the menu test in `test/tests/sources.ui.test.ts`.

| Scenario | Test (file - title) | Type |
| --- | --- | --- |
| Page title shows Cards | `cards.ui.test.ts` - "the Cards page opened by its address shows its title and table" | ui |
| The Cards page survives a reload | `cards.ui.test.ts` - "the Cards page survives a reload" | ui |
| Displays cards in table | `cards.ui.test.ts` - "lists each card's id, readiness, state and repetitions" | ui |
| Only the source's own cards are listed | `cards.ui.test.ts` - "lists only the source's own cards" | ui |
| A source without cards shows an empty table | `cards.ui.test.ts` - "a source without cards shows an empty table" | ui |
| Cards page of an unknown source | `cards.ui.test.ts` - "the Cards page of an unknown source shows an empty table" | ui |
| Every card of a large source can be reached | `cards.ui.test.ts` - "every card of a large source can be reached without paging" | ui |
| Cards table on a phone-sized screen | `cards.ui.test.ts` - "the Cards page fits a phone screen" | ui |
| Earliest due card first | `cards.ui.test.ts` - "lists the earliest due card first" | ui |
| Cards due at the same moment are ordered by identifier | `cards.ui.test.ts` - "cards due at the same moment are ordered by identifier" | ui |
| Draft cards are hidden by default | `cards.ui.test.ts` - "hides draft cards by default" | ui |
| Draft view shows only draft cards | `cards.ui.test.ts` - "the draft view shows only draft cards" | ui |
| Imported cards appear in the draft view | `cards.ui.test.ts` - "imported cards appear in the draft view" | ui |
| The draft view survives a reload | `cards.ui.test.ts` - "the draft view survives a reload" | ui |
| Draft cards do not navigate on row click | `cards.ui.test.ts` - "clicking a draft card's row stays on the Cards page" | ui |
| Seeing cards requires permission to read decks | `cards.api.test.ts` - "refuses to list cards without permission to read decks" | api |
| Opening a new JSON source's page from the Sources table (`source-management`) | `sources.ui.test.ts` - "the actions menu opens a new JSON source's page" (existing, unchanged) | ui |
| Cards action navigates to cards table (`source-management`) | `sources.ui.test.ts` - "the actions menu offers Cards before Pages and opens the Cards page" | ui |

How the tests arrange and assert:

- Sources with `createSource` (e.g. `{ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" }`),
  cards with `createCard` (ready cards `readiness: "READY"`, drafts `"DRAFT"`, front "Q", back
  "A"). "Last studied today" is `lastReview` now; "due yesterday/today/tomorrow" are now −1 day,
  now and now +1 day; "the same moment yesterday" is one `Date` used for both cards. The 250 cards
  of "Big Deck" are `big-001` … `big-250` with `due` one minute apart, `big-001` earliest.
- Locators: `cardsTable = page.getByRole("table", { name: "Cards", exact: true })`, rows by
  `getByRole("row", { name: /hund/ })` or `cardsTable.getByRole("row").filter({ hasText })`,
  `button` "Actions for Goethe A1", `menu` / `menuitem` "Cards" and "Pages".
- Table contents are compared whole with
  `expect.poll(() => tableData(cardsTable(page))).toEqual([{ ID: "test-card-1", Readiness: "READY", State: "NEW", Reps: "0" }, ...])`;
  row order is the order of that list. Since the table appears only once read, "no rows" is
  `await expect(cardsTable.getByRole("columnheader")).toHaveText(["ID", "Readiness", "State", "Reps"])`
  followed by `tableData` polling to `[]`.
- Titles with `expect(page).toHaveTitle("Cards | Learn language")`; reloads with `page.reload()`;
  addresses with `toHaveURL("/sources/goethe-a1/cards")`.
- Large source: after the table equals the 250 rows `big-001` … `big-250` in order (each once),
  the row `big-250` is scrolled into view (`scrollIntoViewIfNeeded`) and is visible; no paging
  control exists: `page.getByRole("navigation", { name: /pagination/i })` and buttons or links
  named `/next|previous|page \d/i` have count 0.
- Phone: viewport 390×844, `expectNoSidewaysScrolling(page)`, the row `test-card-1` visible, and
  its "Reps" cell scrolled into view (`scrollIntoViewIfNeeded`) is visible with text "0".
- Imported cards: the import goes through the JSON page's dialog as the learner does it
  ("Import JSON", paste
  `[{"id":"ckad-pod","frontText":"What is a Pod?","backText":"The smallest deployable unit."}]`,
  "Import 1 card", wait for the notification "Imported 1 cards as drafts"), then
  `page.goto("/sources/ckad-prep/cards?readiness=draft")` and then the plain address.
- Row click: `row.click()`, then the title is still "Cards | Learn language", the URL still
  `/sources/goethe-a1/cards?readiness=draft` and the table still has the row `draft-click-card`.
- Menu: `expect(page.getByRole("menu").getByRole("menuitem")).toHaveText(["Cards", "Pages"])`,
  click "Cards", then the URL, title and table.
- The empty identifier (guard, no scenario): "the Cards page of a source with an empty identifier
  lists its cards" arranges a source `{ id: "", name: "!?", languageLevel: "A1" }` with the ready
  card `empty-id-card` and a ready card `other-card` of another source, opens `/sources//cards`
  and expects the title "Cards | Learn language" and the table to equal
  `[{ ID: "empty-id-card", Readiness: "READY", State: "NEW", Reps: "0" }]`. It proves that the
  route pattern accepts the empty segment and that `sourceId=` reaches the API as an empty
  identifier (not a missing parameter, which would leave no table).
- API test: `GET ${pod.baseUrl}/api/cards?sourceId=goethe-a1&readiness=READY` with
  `getAccessTokenWithoutRoles()`, `sec-fetch-site: same-origin` and `origin: pod.baseUrl` →
  403 `{"error":"Forbidden"}`, the ready card `hund` arranged first.

No unit tests: the change has no complex utility.

## Risks / Trade-offs

- [Every card is sent and rendered at once] → fine for the few thousand cards a source holds;
  paging or virtualization can come with a measured slow page.
- [Sorting in Rust instead of SQL] → the whole view is loaded anyway, and the order stays
  independent of the database's collation.
- [`state` passes through as stored] → only the `fsrs` states are ever written; an enum would add
  a mapping without a current use.

## Migration Plan

None: no schema change. The new route and page ship with the next release.

## Open questions

- Addresses: `/sources/<id>/cards` and `?readiness=draft` for the draft view; the spec only asks
  for addresses naming the source and a distinct one for the draft view.
- What "ready to study" means for stored values other than `DRAFT` and `READY`: shown as "READY",
  as F03's count already treats every non-draft as ready.
- An unknown source: the page shows its title and an empty table, and the API answers `[]` rather
  than 404, as the spec shows no error.
- Page heading: an `h1` "Cards" names the table; the spec requires no other text, so there is no
  source name, back link or empty-state message.
- Loading indicator: a spinner labelled "Loading cards" in place of the table; a failed read shows
  no table and the usual "An error occurred." notification.
- A source with an empty identifier: its Cards page is `/sources//cards` and the API takes
  `sourceId=`. No scenario covers it, so a guard test in `cards.ui.test.ts` ("the Cards page of a
  source with an empty identifier lists its cards") keeps that source's cards reachable, as F03
  did for its JSON page.
