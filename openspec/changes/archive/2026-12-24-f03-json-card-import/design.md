# Design

## Context

The specs need three things: each JSON source gets its own page (`json-card-import`: heading, back
link, the "Cards" section with the count of non-draft cards, the "Import JSON" button), an import
dialog that checks the pasted text as the learner types and saves each card as a new draft, and an
actions menu on each Sources table row whose "Pages" entry opens that page (`source-management`).

What exists on `rewrite`:

- Server: `sources/` with `GET /api/sources` (`ReadDecks`) and `POST /api/sources` (`CreateDeck`),
  `store.rs` over the `sources` table, `CardType { Simple }` (wire and stored as `SIMPLE`) and the
  identifier rule. `extract::{Json, Path}` turn rejections into `AppError`; `AppError` has
  `NotFound` (404) and `Conflict(&'static str)` (409). The `/api` router sits inside
  `SecFetchLayer`. Diesel has no date or JSON features yet; there is no `cards` table.
- Client: `App.tsx` picks the page from `usePathname()`; `AppLink` follows links without a reload;
  `fetchApi` throws `ApiError`; the one `QueryClient` reports every final query or mutation failure
  as the toast "An error occurred." and retries only 429s; `pageTitle()`; `SourcesPage` with the
  "Sources" table (Name, Level) and `AddSourceDialog` (its sizing for phones is the pattern reused
  here). shadcn components: `avatar`, `button`, `checkbox`, `dialog`, `dropdown-menu`, `empty`,
  `field`, `input`, `label`, `radio-group`, `select`, `separator`, `sonner`, `spinner`, `table`.
- Tests: `fixtures.ts`, `auth.ts` (`getAccessToken`, `getReaderAccessToken`, `signInAsReader`),
  `db.ts` (`resetState`, `createSource`, `getSource`, `sourceIds`), `app.ts` (`tableData`,
  `textLines`, `expectNoSidewaysScrolling`). The `app-shell` scenario "Deep link and reload work
  without browser-held sign-in tokens" waits for the first page nested two levels deep (F02's
  follow-up), which this change adds.
- The `db` skill's `schema.sql` defines `cards`; the `fsrs` skill defines a new card's schedule;
  the `auth` skill defines `readDecks` (reads) and `createDeck` (changes).

## Goals / Non-Goals

**Goals:** every scenario of both delta specs, and the deferred `app-shell` deep-link scenario on
the JSON page.

**Non-Goals:** vocabulary, sentence and grammar cards (F10), re-importing existing ids (F11),
listing, editing or completing cards (F04, F05), studying (F06), the source's other pages.

## Decisions

### Data model

- `cards` table exactly as in the `db` skill's `schema.sql`, created by the migration
  `server/migrations/<timestamp>_create_cards/up.sql` (`diesel migration generate --no-down`):
  `CREATE TABLE IF NOT EXISTS cards (...)` with `CONSTRAINT cards_pkey PRIMARY KEY (id)` and the
  foreign key written inline as `CONSTRAINT card_source_id_fkey FOREIGN KEY (source_id) REFERENCES
  sources(id)` (no `ON DELETE`, as in `schema.sql`), plus `CREATE INDEX IF NOT EXISTS`
  `cards_last_review_idx`, `idx_cards_readiness_due` and `idx_cards_source_readiness`. Reason:
  the `db` skill creates a table in the first change that uses it, with the foreign key inline
  because `sources` exists. `review_logs`' key to `cards` comes with `review_logs`.
- `server/src/schema.rs` is regenerated with `diesel print-schema` and committed.
- What an imported card stores:
  - `id` = the trimmed entry id; `source_id` = the source's identifier;
    `source_page_number = 0` (a JSON source has no pages); `type = 'SIMPLE'`;
    `readiness = 'DRAFT'`; `flagged` keeps its default (`false`).
  - `data` (`jsonb`) = `{"frontText": "...", "backText": "...", "topic": "...", "category": "..."}`
    with the trimmed texts, `topic` and `category` left out when absent or empty. Reason: the
    import's own field names, so the stored shape and the shape learners paste are the same.
  - Schedule of a new card (`fsrs` skill, "New card"): `state = 'NEW'`, `due` = the moment of
    saving, `last_review = NULL`, and 0 for `stability`, `difficulty`, `elapsed_days`,
    `scheduled_days`, `learning_steps`, `reps` and `lapses`. Timestamps are stored as UTC
    (`chrono::Utc::now().naive_utc()`), because the columns have no time zone.
- A card "ready to study" is any card whose `readiness` is not `'DRAFT'`; the tests arrange those
  with `readiness = 'READY'` (see Open questions).
- New Diesel features `chrono` and `serde_json`, with the crates `chrono` and `serde_json`. Reason:
  `timestamp` and `jsonb` columns; `chrono` is Diesel's own mapping for `timestamp`, and the
  `fsrs` scheduling (F06) works on the same timestamps.

### Server

- `sources/mod.rs` gains `GET /api/source?id=<identifier>` - `ReadDecks`,
  `extract::Query<SourceQuery { id: String }>`. 200 with
  `{"id":"ckad-import","name":"CKAD Import","cardTypes":["SIMPLE"],"cardCount":0}`; 404
  `{"error":"Not found"}` when no source has the identifier; 400 when `id` is missing. `cardTypes`
  is the stored list split at ","; `cardCount` counts the source's cards that are not drafts
  (`store::find` for the source, `cards::store::count_ready` for the count). Reason: one read gives
  the page everything it shows.
- The source's identifier travels in a query parameter or the body, never as a path segment of an
  API route. Reason: `source-management` allows an empty identifier (a name such as "!?"), and
  Axum's `{id}` path parameter does not match an empty segment, so `/api/sources//...` would never
  reach a handler and such a source could neither be shown nor receive cards. `?id=` and
  `"sourceId": ""` carry the empty identifier like any other.
- `CardType` in `sources/mod.rs` becomes `pub(crate)` (with `as_str`), so the cards module reuses
  the one definition of the card types instead of a second enum.
- New feature module `server/src/cards/`:
  - `mod.rs`: `routes()` with `POST /cards`, merged into the `/api` router in `lib.rs` inside the
    CSRF layer. Handler: `CreateDeck`, `DbConn`, `extract::Json<NewCard>`, then
    `store::add_draft`. Answers 201 with `{"id":"ckad-import-pod"}`.
  - Body (camelCase, `deny_unknown_fields`, parsed with `#[serde(try_from)]`):
    `{"sourceId":"ckad-import","type":"SIMPLE","id":"ckad-import-pod","frontText":"What is a **Pod**?","backText":"The smallest deployable unit.","topic":"Pods","category":"Workloads"}`,
    `topic` and `category` optional; `sourceId` is taken as given (it may be empty, see above).
    `try_from` trims every text, refuses an empty `id`,
    `frontText` or `backText` and an `id` or `sourceId` longer than 255 characters (the columns' size) with
    400 `{"error":"Bad request"}`, and turns an empty `topic` or `category` into "absent". Reason:
    the trimming rule lives in one place, where cards are saved, and no invalid card reaches the
    store.
  - Errors by kind: a foreign-key violation on `card_source_id_fkey` (no such source) is
    `AppError::NotFound` (404); a unique violation on `cards_pkey` (the id is taken) is
    `AppError::Conflict("A card with this id already exists")` (409). Reason: one atomic insert, no
    read-then-write race, and the database already knows both answers.
  - `store.rs`: `async fn add_draft(conn, source_id, &NewCard, now) -> QueryResult<()>` inserting
    an `Insertable` row built by a pure `fn new_draft(source_id, &NewCard, now) -> CardRow` (the
    new-card schedule above); `async fn count_ready(conn, source_id) -> QueryResult<i64>`
    (`readiness <> 'DRAFT'`, served by `idx_cards_source_readiness`).

### Client

- Routing: `App.tsx` `page()` maps `/sources/<id>/json` (`/^\/sources\/([^/]*)\/json$/`, the
  identifier URI-decoded) to `<JsonSourcePage key={id} sourceId={id} />`. A link to it is built
  by `jsonPagePath(id)` (`/sources/${encodeURIComponent(id)}/json`) in `sources/api.ts`, next to
  the other source helpers.
- `sources/api.ts` gains `type SourceDetails = { id; name; cardTypes: string[]; cardCount: number }`
  and `useSource(id)` (`useQuery(["sources", id])`). Its `queryFn` turns a 404 `ApiError` into
  `null`, so an unknown source is a normal state, not a reported failure. It requests
  `/api/source?id=${encodeURIComponent(id)}`, so an empty identifier is looked up like any other.
- `sources/JsonSourcePage.tsx`:
  - `<title>{pageTitle(`JSON / ${sourceId}`)}</title>`;
  - an `AppLink` "Back to sources" to `/sources`;
  - a header row (`flex flex-wrap`) with the `h1` (the source's name, or `sourceId` when the source
    is unknown or still loading) and the "Import JSON" button, disabled while loading, for an
    unknown source and while importing;
  - while importing, a shadcn `Spinner` with `aria-label="Importing cards"` (role `status`) next to
    the button;
  - a `section` labelled by its `h2` "Cards" with "<N> cards in this source" (0 for an unknown
    source) and the text "Cards are added to this source by importing a JSON array matching one of
    its card types. Imported cards are created as drafts.".
  - Long names and identifiers wrap (`break-words`), so the page fits a phone screen.
- `cards/card-import.ts` (pure, the dialog's functional core):
  - `cardTypes`: per stored card type its label and expected structure, so far only
    `SIMPLE: { label: "Simple", example: [{ id: "Card id", frontText: "Question (Markdown)", backText: "Answer (Markdown)", topic: "Optional topic", category: "Optional category" }] }`;
    the dialog shows `JSON.stringify(example, null, 2)`.
  - `checkCards(text: string): CardsCheck` with
    `type CardsCheck = { kind: "empty" } | { kind: "invalid"; problems: string[] } | { kind: "valid"; cards: SimpleCard[] }`:
    blank text is `empty`; then, in the spec's order, `Invalid JSON: <the parser's message>`,
    `Expected a JSON array of cards.`, `The array contains no cards.`, every entry's problems in
    the order the spec gives (`Card <n>: ...`), and only when there are none,
    `Card ids must be unique within an import.` (ids compared trimmed). `valid` carries the
    entries' five fields as given; the server trims them.
  - Unit-tested in `cards/card-import.test.ts` (Vitest, table-driven): every message, the order
    within and across entries, `null` optional fields, white-space-only fields, duplicates after
    trimming, non-object entries (string, number, array, `null`). Reason: a parser of an external
    format with many edge cases, which the `testing` skill unit-tests.
- `cards/api.ts`: `useImportCards(sourceId)` - a `useMutation` whose `mutationFn` saves the cards
  one after another with `fetchApi` (`POST /api/cards` with `sourceId` in the body), catching each failure, and
  resolves to `{ imported, failed }`; it never rejects, so a failed card is not reported as
  "An error occurred.". `onSuccess` shows the notification (`toast.success("Imported <N> cards as
  drafts")` or `toast.error("Failed to import <F> of <N> cards")`, both with
  `duration: 5000` and `action: { label: "Dismiss" }`); `onSettled` invalidates `["sources",
  sourceId]` so the count refreshes. Reason: each card is saved on its own, so one failure does not
  stop the others, and the page's `isPending` drives the progress indicator.
- `cards/ImportCardsDialog.tsx`: shadcn `dialog` titled "Import cards from JSON"; the form lives in
  a child of `DialogContent`, so it starts empty on every opening. In order:
  - the introduction "Paste a JSON array matching the selected card type. Each card needs a unique
    id. Simple cards require frontText and backText. Other shown fields are optional. Imported
    cards are created as drafts.";
  - "Card type": a `Select` (combobox) of the source's card types, the first chosen;
  - "Expected JSON structure": a label and a `<figure aria-labelledby=...>` holding
    `<pre><code>` with the example, so the figure's text is exactly the JSON;
  - "Cards JSON": a shadcn `textarea` (monospace, a few rows, empty);
  - the problems, when `checkCards` finds some: one `role="alert"` element, one line per problem
    (`whitespace-pre-line`);
  - footer: "Cancel" (closes, nothing saved, no notification) and the import button, labelled
    "Import" and disabled unless the check is `valid`, then "Import 1 card" or "Import <N> cards".
    Clicking it closes the dialog and starts `useImportCards` with the valid cards and the chosen
    card type.
  - Phone: `DialogContent` is `flex max-h-[calc(100svh-2rem)] w-[calc(100%-2rem)] flex-col`; the
    fields scroll (`overflow-y-auto`), the footer stays reachable, and the `pre` scrolls sideways
    inside itself.
  - The check runs on every change of the text (`useMemo` over the text), before anything is saved.
- `sources/SourcesPage.tsx`: the table gets a last column whose header is visually hidden
  ("Actions", `sr-only`) and whose cells hold a `DropdownMenu`: trigger an icon `Button` with
  `aria-label="Actions for <name>"`, content one `DropdownMenuItem` "Pages" rendered as
  `<AppLink href={jsonPagePath(id)}>` (a real link, so it also opens in a new tab). Every source is
  a JSON source so far, so every row offers "Pages".
- New shadcn component: `npx shadcn add textarea`.

### Authentication and the test pod

- No new role: reading a source uses `readDecks`, adding cards `createDeck`, both granted to the
  test user; `getReaderAccessToken()` gives a token without `createDeck`. No p07 change.
- `test/db.ts` gains `createCard({ id, sourceId, readiness, frontText, backText })` (a simple, new
  card with the `fsrs` new-card values and `due = now()`), `getCard(id)` returning
  `{ id, sourceId, type, readiness, data, state, reps, lapses, lastReview, due }` or `undefined`
  (`due` and `last_review` read with `AT TIME ZONE 'UTC'`, so they are correct `Date`s whatever
  the test machine's time zone), and `cardIds(sourceId)` (ascending).
- No external service is added, so no new mock. Connection loss and slow saving are arranged with
  Playwright's `page.route` on `**/api/cards` (`route.abort("connectionfailed")` for
  the first request, then `route.fallback()`; for slow saving the handler waits for a promise the
  test resolves after its assertions).

## Scenario coverage

UI tests are in `test/tests/json-card-import.ui.test.ts`, API tests in
`test/tests/json-card-import.api.test.ts` (Playwright Test and Vitest, per the `testing` skill).

| Scenario | Test (file - title) | Type |
| --- | --- | --- |
| JSON page of a source | `json-card-import.ui.test.ts` - "the JSON page shows the source and leads back to the Sources page" | ui |
| Title names the source identifier | `json-card-import.ui.test.ts` - "the JSON page title names the source identifier" | ui |
| Draft cards are not counted | `json-card-import.ui.test.ts` - "draft cards are not counted" | ui |
| A source without cards | `json-card-import.ui.test.ts` - "a source without cards has 0 cards" | ui |
| JSON page of an unknown source | `json-card-import.ui.test.ts` - "the JSON page of an unknown source cannot import" | ui |
| The dialog shows the expected structure and starts disabled | `json-card-import.ui.test.ts` - "the import dialog shows the expected structure and starts disabled" | ui |
| One card is counted in the singular | `json-card-import.ui.test.ts` - "one card is counted in the singular" | ui |
| Empty text is not an error | `json-card-import.ui.test.ts` - "empty text is not an error" | ui |
| Cancelling imports nothing | `json-card-import.ui.test.ts` - "cancelling imports nothing" | ui |
| Valid simple cards are imported as drafts | `json-card-import.ui.test.ts` - "valid simple cards are imported as drafts" | ui |
| Wrong shapes and missing required fields are reported | `json-card-import.ui.test.ts` - "wrong shapes and missing required fields are reported" | ui |
| Unknown fields are rejected | `json-card-import.ui.test.ts` - "unknown fields are rejected" | ui |
| A required field of only white space is missing | `json-card-import.ui.test.ts` - "a required field of only white space is missing" | ui |
| An entry that is not an object is reported | `json-card-import.ui.test.ts` - "an entry that is not an object is reported" | ui |
| Several problems of one card are listed in order | `json-card-import.ui.test.ts` - "several problems of one card are listed in order" | ui |
| Duplicate ids are rejected | `json-card-import.ui.test.ts` - "duplicate ids are rejected" | ui |
| An imported card is new and never studied | `json-card-import.ui.test.ts` - "an imported card is new and never studied" | ui |
| Texts are trimmed and empty optional fields left out | `json-card-import.ui.test.ts` - "texts are trimmed and empty optional fields left out" | ui |
| Cards that fail to save are reported | `json-card-import.ui.test.ts` - "cards that fail to save are reported" | ui |
| Progress is shown while importing | `json-card-import.ui.test.ts` - "progress is shown while importing" | ui |
| Importing requires permission to create decks | `json-card-import.api.test.ts` - "refuses to add a card without permission to create decks" | api |
| Adding a card to an unknown source is refused | `json-card-import.api.test.ts` - "refuses to add a card to an unknown source" | api |
| Opening a new JSON source's page from the Sources table (`source-management`) | `sources.ui.test.ts` - "the actions menu opens a new JSON source's page" | ui |

Deferred `app-shell` scenario verified now:

| Scenario | Test (file - title) | Type |
| --- | --- | --- |
| Deep link and reload work without browser-held sign-in tokens | `app-shell.ui.test.ts` - "a nested page opens by its address and on reload without browser-held sign-in tokens" (on `/sources/ckad-import/json`, heading "CKAD Import") | ui |

How the tests arrange and assert:

- Sources are arranged with `createSource` (e.g. `{ id: "ckad-import", name: "CKAD Import",
  languageLevel: "A1" }`), cards with `createCard`; "3 cards ready to study and 2 draft cards"
  are three `READY` and two `DRAFT` cards of `ckad-count`.
- Locators: `getByRole("heading", { level: 1, name: "CKAD Import" })`, `link` "Back to sources",
  `button` "Import JSON", `region` "Cards" (the section labelled by its heading) with
  `getByText("0 cards in this source")`, `dialog` "Import cards from JSON", `combobox` "Card type",
  `figure` "Expected JSON structure", `textbox` "Cards JSON", `alert`, `button` "Cancel" /
  "Import…", `status` "Importing cards", the notifications `region` and its `button` "Dismiss",
  `button` "Actions for CKAD Prep" then `menuitem` "Pages".
- The expected structure is compared whole: `expect(await figure.innerText()).toBe(JSON.stringify(
  example, null, 2))` after it is visible. Multi-line problems are compared with
  `textLines(alert)`; single messages with `toHaveText`; "no message" is the `alert` having
  count 0. "The alert contains" uses `toContainText` for each line.
- Saved cards are read back with `getCard(id)` and `cardIds(sourceId)` through `expect.poll`
  (e.g. `data` `toEqual({ frontText: "What is a **Pod**?", backText: "The smallest deployable
  unit.", topic: "Pods", category: "Workloads" })`, `type` `"SIMPLE"`, `readiness` `"DRAFT"`).
  "No topic and no category" is `data` without those keys. "Due no later than the moment of the
  import" is `due <= ` a `Date` taken after the notification appeared; "never studied" is
  `state` `"NEW"`, `reps` 0, `lapses` 0, `lastReview` `null`.
- "No notification" after Cancel: the notifications region has no `listitem`; "still has no
  cards": `cardIds("ckad-import")` is `[]`.
- The count refresh is shown by "valid simple cards are imported as drafts" not changing the count
  (drafts) and by "an imported card is new and never studied" still showing "0 cards in this
  source" after the import's notification.
- Phone fit (requirement text, no scenario of its own): "the JSON page fits a phone screen"
  (390×844, a source with a long name, `expectNoSidewaysScrolling`) and "the import dialog fits
  a phone screen" (390×500 with an invalid text showing several problems: no sideways scrolling,
  and the dialog scrolls so "Cancel" can be brought into view and clicked).
- The Sources table assertions in `sources.ui.test.ts` gain the actions column
  (`{ Name: "CKAD Prep", Level: "A1", Actions: "" }`), as the button has only an accessible name.
- API tests send `authorization: Bearer <token>` with `sec-fetch-site: same-origin` and
  `origin: pod.baseUrl`, as `sources.api.test.ts` does: the reader token posting
  `{"sourceId":"ckad-import","type":"SIMPLE","id":"forbidden-card","frontText":"Q","backText":"A"}`
  to `/api/cards` → 403 and `cardIds("ckad-import")` is `[]`; the learner's token posting
  `orphan-card` with `sourceId` `no-such-source` → 404 and `getCard("orphan-card")` is
  `undefined`. Three more guard server rules no scenario states: "refuses a card whose id is
  taken" (409, the first card unchanged), "refuses a card with an empty front"
  (`frontText: "   "` → 400, no card) and "adds a card to a source with an empty identifier"
  (`sourceId: ""` → 201, `cardIds("")` is the card).
- The empty identifier on the page (guard, no scenario): "the JSON page of a source with an empty
  identifier shows the source" opens `/sources//json` for a source `{ id: "", name: "!?" }` and
  expects the `h1` "!?" (an unknown source would show the empty identifier instead).

Unit tests: `client/src/cards/card-import.test.ts` (Vitest), see above.

## Risks / Trade-offs

- [Cards are saved one request at a time] → a few hundred cards take a few seconds; the progress
  indicator shows it, and one failure never stops the rest. A bulk endpoint can come when a
  measured import is too slow.
- [A failed card is not retried, also after a 429] → the result names how many failed; the
  learner can import those again once re-import exists (F11).
- [The client checks unknown fields, the server rejects them again] → the server is the boundary
  that must hold; the client's check gives the learner the message before anything is saved.
- [`readiness` values are free text in `schema.sql`] → only `DRAFT` is written now; the count
  treats every other value as ready.

## Migration Plan

The migration creates `cards` (with its foreign key to `sources` and its three indexes) at startup
before the server binds, on an empty database and, with `IF NOT EXISTS`, on one that already has
them. Forward-only; nothing to roll back beyond the release.

## Open questions

- Page address: `/sources/<identifier>/json`, nested two levels below home, so it also proves the
  deferred `app-shell` deep-link scenario. The spec only requires an address naming the identifier.
- A source with an empty identifier (allowed by `source-management`): its page address is
  `/sources//json` (the client's pattern accepts the empty segment), and the API reaches it through
  `?id=` and `sourceId`, so its page works like any other. No scenario covers it; the guard tests
  above do.
- What "ready to study" is stored as: the spec only says drafts are not counted. Drafts are
  `readiness = 'DRAFT'`; anything else counts, and tests arrange ready cards as `'READY'` (the
  value F05 will write when it makes a card ready).
- A card id that another card already has (in any source): refused with 409 and counted as a
  failed card in the import result. Replacing it is F11.
- The stored `data` shape is `{frontText, backText, topic?, category?}`; `schema.sql` leaves the
  JSONB shape open. `source_page_number` is 0 for JSON sources.
- The card type a card is saved with is the one chosen in the dialog (`type` in the request);
  the server does not yet check it against the source's card types, as every source and card is
  Simple so far.
- The notification for a full success is a success toast and for any failure an error toast; the
  spec gives only their texts, a "Dismiss" action and 5 seconds.
- While the source is loading the page shows the identifier as heading and "Import JSON" disabled;
  a failed read (other than "not found") is reported as "An error occurred." and leaves the import
  disabled.
- `openspec/config.yaml` still has `rules.design[0]` read as a YAML mapping, so the CLI ignores
  the design rules; this design follows them anyway (reported in the PR).
