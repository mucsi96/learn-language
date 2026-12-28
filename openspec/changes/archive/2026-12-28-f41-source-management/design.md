# Design

## Context

See `proposal.md` for the motivation and `specs/` for the behavior. What exists:

- `GET /api/sources` answers `[{id, name, languageLevel}]`, sorted by identifier. `POST /api/sources` answers the same shape for
  the saved source, which the client does not read.
- `client/src/sources/SourcesPage.tsx` shows the "Sources" table with the columns "Name", "Level" and a visually hidden "Actions".
  `Table` already scrolls sideways inside its own container.
- `useSources` caches the list as `["sources"]`, and `useSource` one source as `["sources", id]`. The list is asked for again on
  every visit, but the one of the last visit is shown first.
- Importing, completing, marking as known, moving to draft and deleting cards invalidate only `["sources", sourceId]`. Grading
  invalidates neither.
- `DueCountBadges` shows one coloured count per learning state that has any, named after the state, for the home page and the source
  switcher. `learningStates` holds the order, names and theme colours: blue, green, amber and red.
- `cards/store.rs` has the predicates `ready_to_study()` and `not_a_draft()`.

## Goals / Non-Goals

**Goals:** all counts of all sources in the one request the page makes already, and never an outdated count on the page.

**Non-Goals:** links from the counts, flagged, suggested known and unhealthy counts, "All clear" and the "Needs attention only"
switch (F42), and any change to the due counts or to "N cards in this source" on the JSON page.

## Decisions

### Data model

- **No migration.** The change reads `source_id`, `readiness` and `state` of `cards`, as the `db` skill's `schema.sql` defines them.
  Reason: every count follows from the cards, and a stored count could disagree with them.

### API

`GET /api/sources` (role `ReadDecks`, as now) answers each source with its counts:

```json
{
  "id": "goethe-a1", "name": "Goethe A1", "languageLevel": "A1",
  "cards": {
    "total": 4,
    "drafts": 1,
    "readiness": { "ready": 1, "known": 1, "inReview": 1, "reviewed": 1 },
    "states": { "new": 1, "learning": 0, "review": 0, "relearning": 0 }
  }
}
```

- `total` leaves out drafts, and `states` counts ready cards only. Zeros are sent, and the page leaves them out.
- Status codes and errors stay: 200, 401, 403, 503.
- **In the list, not a route of its own.** Reason: the table needs both at once, and one answer cannot be half there.
- **`POST /api/sources` keeps its answer.** Reason: nobody reads counts there; the list is asked for afterwards.

### Server

- **One grouped query in `cards/store.rs`**, `count_by_source(conn)`, answers `(source_id, CardCounts)` for every source that has
  cards. `CardCounts` holds `total`, `drafts` and the embedded `ReadinessCounts` and `StateCounts`, all `i64` with `Default`,
  `Queryable`, `Selectable` and `Serialize` (camelCase).
  - Each number is `count(cards::id).aggregate_filter(…)`, so PostgreSQL counts everything in one pass and no card is loaded.
  - `total` filters by `not_a_draft()` and the states by `ready_to_study()`, so each rule stays in one place.
  - Alternatives: loading the cards and counting in Rust moves every card to show a few numbers. Grouping by readiness and state as
    well needs a second step that adds the rows up.
  - For the implementer: Diesel filters `count(column)`, not `count_star()`. A small `auto_type` function per kind of count, named
    in `select_expression` and, when it takes an argument, also in `select_expression_type`, compiles with the locked Diesel 2.4.
- **`sources/mod.rs`**: `list` also calls `count_by_source`, and answers `ListedSource`, a `SourceSummary` flattened by Serde with
  its `cards`. A source missing from the counts gets `CardCounts::default()`, all zeros. `create` still answers `SourceSummary`.

### Client: fresh counts

- **`useSources` gets `gcTime: 0`**, so leaving the page forgets the list and every visit starts with "Loading sources". Reason: a
  count of an earlier visit is never shown, whatever changed it. `useSuggestedKnownCount` does the same.
- **Every hook that changes cards invalidates `["sources"]`** instead of `["sources", sourceId]`: `useDeleteCard`, `useChangeCards`,
  `useImportCards`, `useCompleteCards` and `useMarkSuggestedKnown`. `useGradeCard` starts to. Reason: a change can finish after the
  learner has gone back to the Sources page, for example a long import, and the list on screen must then follow. The key covers the
  list and the single source, and only what is on screen is asked for again.

### Client: the table

- **`Source`** in `sources/api.ts` gets `cards: CardCounts`. `useCreateSource` types its answer as `Omit<Source, "cards">`.
- **Columns** in `SourceTable`: "Name", "Level", "Cards", "States", "Readiness", "Attention", then the hidden "Actions" header.
  - "Cards" is the total as plain text, also when it is 0.
  - "States" uses the badges of the home page. `DueCountBadges` becomes `StateCountBadges` with the props `counts` and `label`, the
    list's accessible name: "Due cards" where it is used now, "Ready cards by learning state" here. The client's type `DueCounts`
    becomes `StateCounts`. Reason: same look, order, names and colours, with a second use.
  - "Readiness" is a list named "Cards by readiness", one item such as "Ready 3" per readiness with cards, in the order "Ready",
    "Known", "In Review", "Reviewed". The labels live next to the table, because the Cards page writes them in capitals.
  - "Attention" is the text "N draft".
  - A cell without anything to show is empty, without a list.
- **Layout:** one layout for every width. The counts stay on one line, and the name keeps a minimum width (`min-w-40`) and wraps, so
  it is not squeezed to one word a line. On a phone the table is then wider than the screen and scrolls inside its container.
  Alternative: a card per source on phones. The spec asks for a table that scrolls.

### External services and tests

- No external service is involved, and no new mock.
- **Test files:** the counts in the new `test/tests/source-card-counts.ui.test.ts`; the changed "Sources table" requirement in
  `test/tests/sources.ui.test.ts`, where its tests are.
- **Existing tests:** `columns(page, names)` of `cards.ui.test.ts` moves to `test/app.ts` as `tableColumns(table, names)`. The tests in
  `sources.ui.test.ts` that compare whole rows then read only "Name" and "Level", so a new column does not touch them again. The
  list in `sources.api.test.ts` ("reading sources requires a valid sign-in") is compared with `toMatchObject`.
- **Arranging:** `createCard` and `createVocabularyCard` take readiness, state, page and due date already.
- **No unit tests.** There is no logic beyond the query, which the scenarios cover through the page.

## Scenario coverage

All are `ui` tests. Tests marked "existing" keep their title.

`test/tests/sources.ui.test.ts`:

| Scenario | Test title |
| --- | --- |
| Sources are listed | "lists every source with its level" (existing) |
| Sources are listed in order of their identifiers | "lists sources in order of their identifiers" (existing) |
| Columns of the table | "the Sources table has its columns in order, with the actions last" |
| Sources table on a phone-sized screen | "every count of a source can be reached on a phone screen" |

"the Sources page fits a phone screen" (existing) keeps covering a long source name.

`test/tests/source-card-counts.ui.test.ts`:

| Scenario | Test title |
| --- | --- |
| Displays card count for sources | "shows how many cards each source holds" |
| Displays card counts excluding drafts | "counts drafts apart from the other cards" |
| Cards of every readiness except drafts are counted | "counts cards of every readiness except drafts" |
| Several drafts | "shows how many drafts a source holds" |
| Displays card state counts only for ready cards | "counts learning states of ready cards only" |
| State counts appear in the order of the learning states | "shows the state counts in order and in their colours" |
| Due dates and session limits make no difference | "state counts ignore due dates and session limits" |
| No ready cards, no state counts | "shows no state counts without ready cards" |
| Displays readiness breakdown for sources | "shows only the readiness its cards have" |
| All four kinds of readiness in order | "shows all four kinds of readiness in order" |
| A source without cards has no breakdown | "a source without cards shows only 0 cards" |
| Counts follow an import | "the counts follow an import" |
| Counts follow cards marked as known | "the counts follow a card marked as known" |

Two more tests there cover the rest of "Card counts are up to date":

- "the counts follow an import that finishes on the Sources page" holds back the import's request with `page.route`, goes back,
  sees "0" and no draft, lets it go on and sees "1 draft".
- "the counts follow a grading" sees "New", grades the card within the running app, goes back and sees the count under its new state.

## Risks / Trade-offs

- [Every visit of the Sources page starts with the loading indicator] → accepted; the answer is one small query, and the
  alternative is an outdated count.
- [The query reads every card on each visit] → one pass over a personal collection of some thousand cards. Nothing is
  optimized before it is measured.
- [Sources and counts are read by two statements, and a source may change in between] → a source without counts shows zeros, and
  the next visit or refresh corrects it.

## Open questions

What the specs leave open, and the simplest choice made:

- **Do the counts follow changes made on another device?** On the next visit, or when the tab is shown again, as every list does.
- **How is a state count's label shown?** As on the home page: the coloured number has the state as its accessible name and tooltip.
  The specs call it a count "labelled" with the state in both places.
- **What does an empty cell show?** Nothing. "All clear" follows in F42.
