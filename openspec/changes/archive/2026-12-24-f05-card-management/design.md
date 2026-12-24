# Design

## Context

The delta spec of `card-management` adds to the Cards page:

- a selection column in front of "ID": a "Select card" checkbox on every row and a
  "Select all N cards" header checkbox (checked, partly checked or unchecked) that selects or clears
  every card of the current view and state filter, including rows not scrolled to yet;
- a "State" filter ("Filter by state": "All", "NEW", "LEARNING", "REVIEW", "RELEARNING") that
  narrows the table and the header's count, within both views;
- clearing the selection whenever the filter or the view changes;
- a "Complete N cards" button ("Complete draft cards") while the selection holds a draft, disabled
  while a completion runs;
- completing each selected simple draft: it becomes ready to study with its texts, learning state,
  repetitions and due date unchanged; a draft that cannot be completed stays a draft and the others
  go on; "N card(s) completed" when N > 0; then the selection is cleared and the table refreshed;
- completing requires permission to create decks.

What exists on `rewrite`:

- Server `cards/`: `GET /api/cards?sourceId=&readiness=READY|DRAFT` (`ReadDecks`) listing
  `{id, readiness, state, reps}` earliest due first, and `POST /api/cards` (`CreateDeck`) adding a
  draft. `store.rs` has `DRAFT`, `NEW`, `not_a_draft()`, `count_ready`, `list` and `add_draft`.
  `Readiness { Draft, Ready }` serializes as `DRAFT` / `READY`. `CardType::Simple.as_str()` is
  `SIMPLE` (`sources/`). `AppError::NotFound` answers 404 `{"error":"Not found"}`.
- Data: the `cards` table as in the `db` skill's `schema.sql`; a draft is `readiness = 'DRAFT'`,
  every other value is ready to study, and tests arrange ready cards as `'READY'`. `type` holds the
  card type (`SIMPLE`).
- Client: `CardsPage` (`cards/CardsPage.tsx`) reads the view from `?readiness=draft`, calls
  `useCards(sourceId, view)` and renders `CardTable` (shadcn `Table` named by the `h1` "Cards").
  `cards/api.ts` has `useImportCards`, which sends one request per card, counts failures, toasts
  the result and invalidates `["sources", id]` and `["cards", id]`. shadcn `checkbox` (Base UI,
  supports `indeterminate`), `select`, `button` and `sonner` toasts exist.
- Tests: `test/tests/cards.ui.test.ts`, `cards.api.test.ts`; `db.ts` (`createSource`,
  `createCard`, `getCard`, `cardIds`); `auth.ts` `getReaderAccessToken()` (may read decks, not
  create them); `app.ts` `tableData`.

## Goals / Non-Goals

**Goals:** every scenario of the delta spec.

**Non-Goals:** completing vocabulary, sentence and grammar drafts with AI and its progress dialog
(F56); other bulk actions (F38); the other filters (F36); opening a card from its row (F15);
paging or virtualization.

## Decisions

### Data model

- No migration and no `schema.sql` change: completing a card only changes `cards.readiness` from
  `DRAFT` to `READY`. Reason: readiness is already stored; nothing new is remembered.

### Server

- `cards/mod.rs` gains `POST /api/cards/complete` (route `/cards/complete`, inside the CSRF layer)
  with the body `{"id":"ckad-pod"}`. Reason: completing is a domain action on one card, and the
  card id travels in the body as the source id does elsewhere, so any id works.
  - Handler `complete`: `CreateDeck` first, then `DbConn`, then
    `extract::Json<CardToComplete>` (`#[serde(rename_all = "camelCase", deny_unknown_fields)]
    struct CardToComplete { id: String }`).
  - 200 `{"id":"ckad-pod","readiness":"READY"}` when the card was completed; 404
    `{"error":"Not found"}` when there is no simple draft with that id (deleted, already ready, or
    not a simple card); 403 `{"error":"Forbidden"}` without `createDeck`; 400 for a malformed body.
    Reason: one request per card lets each card fail on its own, as the spec requires, and 404 is
    the honest answer for "no such draft".
- `cards/store.rs` gains `READY` and `async fn make_ready(conn, id: &str) -> QueryResult<bool>`:
  `UPDATE cards SET readiness = 'READY' WHERE id = $1 AND readiness = 'DRAFT' AND type = 'SIMPLE'`
  (Diesel DSL), returning whether one row changed. Reason: a single conditional update is atomic,
  touches no other column (texts, state, reps, due stay as they are), and cannot complete the same
  card twice.
- Only simple drafts are completed here: other card types need content added first (F56), so they
  answer 404 and stay drafts.

### Client

- `cards/api.ts` gains `useCompleteCards(sourceId)`: a `useMutation` whose `mutationFn(ids:
  string[])` sends `POST /api/cards/complete` for each id in turn, catching each failure, and
  resolves to the number completed. `onSuccess`: `toast.success(\`${completed} card(s)
  completed\`)` only when `completed > 0`. `onSettled`: invalidates `["cards", sourceId]` and
  `["sources", sourceId]` (the JSON page's card count). Reason: the same shape as
  `useImportCards`; one failing card never stops the others or fails the mutation.
- `cards/CardsPage.tsx`:
  - `CardsPage` keeps reading the view and renders `<CardList key={view} sourceId view />`, so
    switching views remounts the list and starts with an empty selection and the filter at "All".
  - `CardList` holds `stateFilter: "ALL" | CardState` (`useState("ALL")`) and
    `selected: ReadonlySet<string>` (`useState(new Set())`), and derives
    `shown = cards.filter(stateFilter matches)` and `selectedCards = shown.filter(selected)`.
    Choosing a filter sets it and clears the selection in the same handler. Reason: page state
    that the spec says starts fresh on every visit needs no address; filtering the already-loaded
    view on the client keeps the API unchanged and makes "Select all" count every card, scrolled
    to or not.
  - `type CardState = "NEW" | "LEARNING" | "REVIEW" | "RELEARNING"` in `cards/api.ts`, with the
    list of states the filter offers.
  - A toolbar above the table (`flex flex-wrap items-center gap-3`): a visible label "State" and the
    shadcn `Select` whose trigger has `aria-label="Filter by state"` (role `combobox`) with the items
    "All", "NEW", "LEARNING", "REVIEW", "RELEARNING"; and, while `selectedCards` holds a draft, a
    `Button` `aria-label="Complete draft cards"` reading `Complete ${selectedCards.length} cards`,
    `disabled={complete.isPending}`, which calls
    `complete.mutate(draftIds, { onSettled: () => setSelected(new Set()) })`.
  - `CardTable` gets a first column. The header cell holds a `Checkbox` with
    `aria-label={\`Select all ${shown.length} cards\`}`, `checked={n > 0 && all selected}`,
    `indeterminate={some but not all selected}`; clicking it clears the selection when any card is
    selected, else selects every shown id. Each row's first cell holds a `Checkbox`
    `aria-label="Select card"` toggling that id. The checkbox column has no header text.
  - Rows still have no click handler, so clicking a checkbox only changes the selection. All rows
    stay rendered, so a selected card stays selected while scrolling.
  - Phone: the extra narrow column stays inside the table's `overflow-x-auto` container; the
    toolbar wraps.

### Authentication and the test pod

- No new role: completing needs `createDeck` (`CreateDeck`); `getReaderAccessToken()` gives a token
  with only `readDecks`. No p07 change. No external service, so no mock.
- `test/db.ts` gains `deleteCard(id)`: the scenarios delete a selected draft before completion.
- `test/app.ts` `tableData` leaves out columns whose header has no text, so the selection column
  does not appear in the row objects and existing table assertions keep their shape.

## Scenario coverage

UI tests are in `test/tests/cards.ui.test.ts` (Playwright Test), the API test in
`test/tests/cards.api.test.ts` (Vitest).

| Scenario | Test (file - title) | Type |
| --- | --- | --- |
| Displays cards in table | `cards.ui.test.ts` - "lists each card's id, readiness, state and repetitions" (extended: both rows' "Select card" checkboxes unchecked) | ui |
| Only the source's own cards are listed | `cards.ui.test.ts` - "lists only the source's own cards" (unchanged) | ui |
| A source without cards shows an empty table | `cards.ui.test.ts` - "a source without cards shows an empty table" (extended: header checkbox "Select all 0 cards" unchecked) | ui |
| Cards page of an unknown source | `cards.ui.test.ts` - "the Cards page of an unknown source shows an empty table" (unchanged) | ui |
| Selecting and deselecting one card | `cards.ui.test.ts` - "selects and deselects one card with its checkbox" | ui |
| Selects all filtered cards with header checkbox | `cards.ui.test.ts` - "the header checkbox selects every card" | ui |
| Deselects all cards with header checkbox | `cards.ui.test.ts` - "the header checkbox deselects every card" | ui |
| Partly selected header clears the selection | `cards.ui.test.ts` - "a partly checked header checkbox clears the selection" | ui |
| Select all includes cards not scrolled to yet | `cards.ui.test.ts` - "select all includes cards not scrolled to yet" | ui |
| Filtering by a learning state | `cards.ui.test.ts` - "filters the cards by learning state" | ui |
| Select all respects current filter | `cards.ui.test.ts` - "select all selects only the filtered cards" | ui |
| Changing filter resets selection | `cards.ui.test.ts` - "changing the state filter clears the selection" | ui |
| Changing filter in the draft view hides the completion button | `cards.ui.test.ts` - "changing the state filter in the draft view hides the completion button" | ui |
| Complete draft cards button only visible in draft mode | `cards.ui.test.ts` - "selecting a ready card offers no completion" | ui |
| Selecting drafts offers completion with their count | `cards.ui.test.ts` - "selecting drafts offers completing them with their count" | ui |
| Bulk completion moves simple draft cards straight to ready state | `cards.ui.test.ts` - "completing selected simple drafts makes them ready to study" | ui |
| Completed cards leave the draft view and become ready | `cards.ui.test.ts` - "completed cards leave the draft view and become ready" | ui |
| Only the selected drafts are completed | `cards.ui.test.ts` - "completes only the selected drafts" | ui |
| A failing card does not stop the others | `cards.ui.test.ts` - "a card that cannot be completed does not stop the others" | ui |
| Nothing completed shows no success message | `cards.ui.test.ts` - "completing nothing shows no success message" | ui |
| Completing requires permission to create decks | `cards.api.test.ts` - "refuses to complete a card without permission to create decks" | api |

How the tests arrange and assert:

- Sources with `createSource` (e.g. `{ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" }`;
  "card type Simple" is what `createSource` always arranges), cards with `createCard` (ready
  `"READY"`, drafts `"DRAFT"`; "review state with 3 repetitions" is `state: "REVIEW", reps: 3`).
  "Bulk completion" arranges `ckad-complete-pod` ("What is a Pod?" / "The smallest deployable
  unit.") and `ckad-complete-service` ("What is a Service?" / "A stable endpoint for a set of
  pods."). The 250 drafts of "Big Deck" are `big-001` … `big-250` with `due` one minute apart.
- Locators: `cardsTable` as today; `rowCheckbox(page, id) = cardRow(page, id).getByRole("checkbox",
  { name: "Select card" })`; `selectAll(page) = cardsTable(page).getByRole("checkbox", { name:
  /^Select all \d+ cards$/ })` and, where the count matters, the exact name ("Select all 3 cards");
  `stateFilter = page.getByRole("combobox", { name: "Filter by state" })`, chosen with
  `stateFilter.click()` then `page.getByRole("option", { name: "NEW", exact: true }).click()`;
  `completeButton = page.getByRole("button", { name: "Complete draft cards" })` with
  `toHaveText("Complete 2 cards")`, and `toHaveCount(0)` for "no Complete button";
  the message as the notification list item with text "2 card(s) completed" (as the import tests
  find theirs).
- "N cards are selected": `cardsTable.getByRole("checkbox", { name: "Select card", checked: true })`
  `toHaveCount(N)`; "no card is selected" is the same with 0. Header states with
  `toBeChecked()`, `toBeChecked({ indeterminate: true })` and `not.toBeChecked()`.
- The filter "shows All": `expect(stateFilter).toHaveText("All")`; table rows with
  `expect.poll(() => rowIds(page))`.
- Row clicks: after clicking a checkbox, `toHaveTitle("Cards | Learn language")` and the URL is
  unchanged.
- Large deck: after `selectAll` "Select all 250 cards" is clicked without scrolling, the button
  reads "Complete 250 cards"; then `cardRow(page, "big-250")` is scrolled into view
  (`scrollIntoViewIfNeeded`) and its checkbox `toBeChecked()`.
- Persisted outcomes with `expect.poll(() => getCard(id))` / `cardIds(source)`: `readiness`
  `"READY"`, `data` equal to the arranged texts (`{ frontText, backText, topic, category }` for the
  imported card), and `state`/`reps` unchanged.
- "Completed cards leave the draft view" imports through the JSON page's dialog as F03's test does
  (with `topic: "Pods"`, `category: "Workloads"`), completes in the draft view, then checks the
  plain address's table `[{ ID: "ckad-pod", Readiness: "READY", State: "NEW", Reps: "0" }]`, the
  stored texts, and the JSON page's "1 cards in this source".
- Failing cards: the test selects the drafts, then calls `deleteCard("ckad-service")` (or
  `"ckad-pod"`) before clicking the button. "Nothing completed" first waits for the draft view to be
  empty and no card selected, then asserts the notification "card(s) completed" has count 0.
- API test: `POST ${pod.baseUrl}/api/cards/complete` with `{ id: "ckad-pod" }`,
  `getReaderAccessToken()`, `sec-fetch-site: same-origin` and `origin: pod.baseUrl` → 403
  `{"error":"Forbidden"}`, and `getCard("ckad-pod")` still has `readiness` `"DRAFT"`.
- The existing phone test reads the "Reps" cell as the fifth cell (`nth(4)`) once the selection
  column is in front.

No unit tests: the selection and filter logic are a few set and filter expressions, covered e2e.

## Risks / Trade-offs

- [One request per card] → 250 sequential requests take a few seconds; the button is disabled
  meanwhile. It keeps per-card failure simple and matches the per-card completion F56 adds.
- [Filter is not in the address] → a reload resets it to "All", which the spec allows ("starts at
  All").
- [Client-side filtering] → the whole view is loaded already, so filtering it costs nothing extra.

## Migration Plan

None: no schema change.

## Open questions

- API shape: one `POST /api/cards/complete` per card with `{ "id" }`, 404 when there is no simple
  draft with that id; the spec only asks that each card can fail alone.
- A selected non-simple draft: refused (404) and left a draft, since only simple drafts need nothing
  added; no such drafts can be created yet.
- Cards that could not be completed: no separate message; the refreshed draft view still lists them.
  The spec only forbids the success message when none was completed.
- The state filter lives in component state, not the address, and resets to "All" when the view
  changes (the list remounts per view).
- "N" on the button counts all selected cards shown, as the spec says; only the drafts among them
  are sent.
- The selection column's header has no visible text; its checkbox carries the name.
