# Design

## Context

The change lets learners edit and delete sources, and adds the AI interaction language to the
source dialog. It builds on:

- `server/src/sources/` - `GET /api/sources` (list), `POST /api/sources` (create, an upsert on the
  identifier), `GET /api/source?id=` (one source for its JSON page). `NewSourceInput` is parsed
  with `try_from` (name 1-255 characters, at least one card type, card types sorted into the
  offered order and deduplicated). `AiLanguage` has only `Hungarian`, always stored.
- The `db` skill's `sources` table, which already has every column this change needs:
  `name`, `card_types` (comma-separated), `language_level`, `source_type`, `typing_practice` and
  `ai_language` (`HUNGARIAN` by default). No migration is needed.
- The foreign keys from `schema.sql`: `cards.source_id → sources(id)` and
  `review_logs.card_id → cards(id)` without `ON DELETE`; `study_sessions.source_id → sources(id)`
  and `study_session_cards.card_id → cards(id)` with `ON DELETE CASCADE`. Deleting a source's cards
  therefore removes them from study sessions by itself, and deleting the source removes its study
  sessions; a review log would block deleting its card.
- `server/src/cards/store.rs::delete`, which deletes one card and its review logs.
- `client/src/sources/` - `SourcesPage.tsx` (table, actions menu with "Cards" and "Pages"),
  `AddSourceDialog.tsx` (the "Add New Source" form), `api.ts` (`useSources`, `useCreateSource`,
  `useSource`). `client/src/cards/CardHeader.tsx` already has a "Confirmation" dialog with
  "No"/"Yes" for deleting a card. Failed requests are reported once by the `QueryClient`'s
  `MutationCache` as "An error occurred." with the server's `error` message.
- `test/db.ts` (`createSource`, `getSource`, `sourceIds`, `createCard`, `getCard`, `cardIds`,
  `createReviewLog`, `getReviewLogs`, `createStudySession`), `test/auth.ts`
  (`signInAsReader`, `getReaderAccessToken`), `test/tests/sources.ui.test.ts` and
  `sources.api.test.ts`.

## Goals / Non-Goals

Goals: the AI interaction language choice when adding and editing; the "Edit Source" dialog and
the update route; the "Delete" confirmation and the delete route, refused for sources with graded
cards; the menu order "Cards", "Pages", "Edit", "Delete".

Non-Goals: editing study limits, new-card introduction, groups or learning partners (not shown in
the dialog, so kept as they are); other source types; deleting pictures referenced by deleted
cards.

## Decisions

### Data model

- No migration. Edits write `name`, `card_types`, `language_level`, `ai_language` and
  `typing_practice` of the `sources` row; every other column (`source_type`, `card_limit`,
  `new_card_limit`, `new_card_introduction`, `group_id`, …) is left untouched. Reason: the schema
  already holds every setting; the identifier is the primary key and never changes, so page
  addresses and cards stay attached.
- `ai_language` stores `HUNGARIAN` or `ENGLISH`, matching the existing stored form.

### API

All routes are under `/api`, behind the CSRF layer; the identifier travels in the query, as for
`GET /api/source`, because it may be empty.

| Route | Role | Body | Success | Errors |
| --- | --- | --- | --- | --- |
| `POST /api/sources` (changed) | `CreateDeck` | gains required `aiLanguage: "HUNGARIAN" \| "ENGLISH"` | 201 as before | 400 as before |
| `GET /api/source?id=` (changed) | `ReadDecks` | - | 200 `SourceDetails` gains `languageLevel`, `sourceType`, `aiLanguage`, `typingPractice` | 404 |
| `PUT /api/source?id=` (new) | `CreateDeck` | `{ name, cardTypes, languageLevel, aiLanguage, typingPractice }` | 204 | 400 invalid body (also any `sourceType` field, through `deny_unknown_fields`, and empty `cardTypes`), 403, 404 |
| `DELETE /api/source?id=` (new) | `CreateDeck` | - | 204 | 403, 404, 409 `{"error":"A source with graded cards cannot be deleted"}` |

Reasons: `PUT` replaces exactly the settings the dialog shows; leaving `sourceType` out of the
update payload makes a type change unrepresentable, and `deny_unknown_fields` refuses a request that
tries one as invalid. The body is validated by `try_from` before the source is looked up, so a
request with no card types is invalid even for an unknown source, as the spec requires. The update
returns 204 and the client refetches the list, so there is one source of truth for summaries.

### Server modules

- `server/src/sources/mod.rs`:
  - `AiLanguage` gains `English` and derives `Deserialize` (`rename_all = "UPPERCASE"`) and
    `Serialize`; `NewSourceInput` gains `ai_language`, and `NewSource` takes it instead of the
    fixed Hungarian.
  - `SourceChanges` (validated) from `SourceChangesInput` (`camelCase`, `deny_unknown_fields`)
    with `try_from`; the name and card-type rules are shared with `NewSource` through one
    function `validated_name_and_card_types` (the second user arrives with this change).
  - Handlers `update` (`CreateDeck`, `DbConn`, `Query<SourceQuery>`, `Json<SourceChanges>`) →
    `store::update`, `false` → `NotFound`; `remove` (`CreateDeck`, `DbConn`, `Query`) →
    `store::delete`, mapped from its `Deletion` result.
  - `SourceDetails` gains `language_level`, `source_type`, `ai_language`, `typing_practice`,
    read from `store::Source` (which selects the extra columns).
  - Routes: `.route("/source", get(show).put(update).delete(remove))`.
- `server/src/sources/store.rs`:
  - `update(conn, id, &SourceChanges) -> QueryResult<bool>`: one `UPDATE … WHERE id` of the five
    columns; whether a row changed.
  - `delete(conn, id) -> QueryResult<Deletion>` with `enum Deletion { Deleted, NotFound, Graded }`:
    in one transaction, lock the source row (`SELECT … FOR UPDATE`; none → `NotFound`), check
    whether a review log exists for any of its cards (`Graded`, nothing deleted), else delete its
    cards (their study-session entries cascade) and then the source (its study sessions cascade).
    Reason: an explicit check gives a clear 409 instead of relying on a foreign-key error; the
    foreign key stays as the backstop.
- No new pure logic beyond the `try_from` rules, so no new unit tests; the existing
  `identifier.rs` tests are untouched.

### Client

- `client/src/sources/api.ts`: `AiLanguage = "HUNGARIAN" | "ENGLISH"`; `NewSource` gains
  `aiLanguage`; `SourceDetails` gains `languageLevel`, `sourceType`, `aiLanguage`,
  `typingPractice`; `SourceChanges` type; `useUpdateSource()` (`PUT`, invalidates `["sources"]`,
  which also covers the `["sources", id]` detail) and `useDeleteSource()` (`DELETE`, invalidates
  `["sources"]` when settled, so the list shows the truth after a failure too).
- `client/src/sources/SourceForm.tsx` (renamed and generalized from the form in
  `AddSourceDialog.tsx`): the one form both dialogs render, with the same sections, fields, order
  and phone layout. Props: `initial` values, `sourceTypeFixed` (radio group shown checked and
  disabled), `submitLabel` ("Create" / "Update") and `onSubmit(values)`. Under "Study Settings" it
  always shows the "AI Interaction Language" select (`Hungarian`, `English`; preset Hungarian when
  adding) and, once JSON is chosen, "Practice typing the answer". Reason: the spec requires the
  edit dialog to have the same sections and layout, so one form avoids two copies drifting.
- `AddSourceDialog.tsx` keeps its behavior (stays open on failure with its values) and renders
  `SourceForm` with empty values.
- `EditSourceDialog.tsx`: "Edit Source" dialog; loads the source with `useSource(id)` (spinner
  until loaded), renders `SourceForm` with its settings and no identifier field. "Update" calls
  `update.mutate(changes)` and closes the dialog at once, as the spec requires it closed also when
  saving fails; the mutation hook lives in `SourcesPage`, which stays mounted, so the refetch and
  the error notification still happen. "Cancel" closes without saving.
- `DeleteSourceDialog.tsx`: "Confirmation" dialog with the text `Are you sure you want to delete
  "<name>"? All associated cards will also be deleted. This action cannot be undone.`, "No"
  (closes) and "Yes" (destructive; closes and calls `remove.mutate(id)`), following
  `CardHeader.tsx`'s confirmation.
- `SourcesPage.tsx`: state `editing: Source | null` and `deleting: Source | null`; the actions menu
  gains "Edit" and "Delete" after "Cards" and "Pages" (`DropdownMenuItem` with `onClick`).

### External services

None; no mock changes.

### Tests

- `test/db.ts`: `createSource` gains optional `aiLanguage` (default `HUNGARIAN`) and
  `typingPractice` (default `false`).
- `test/tests/sources.ui.test.ts`: new locators `editDialog`, `confirmation`,
  `aiLanguageSelect`, `updateButton`, and the edit and delete tests below. Failed saves and
  deletions reach the real server: the test clicks "Update" or "Yes" inside
  `whilePaused("db", …)` from `test/pod.ts`. The server's pool then times out (`server/src/db.rs`)
  and answers 503 `{"error":"Service unavailable"}` (`AppError::Unavailable`), so while paused the
  test asserts the notification "An error occurred." with "Service unavailable". After the
  database is resumed, it reloads the Sources page and asserts the source is still listed, and
  reads the database (`getSource`, `getCard`) to assert the original name, or the source and its
  card, are still stored. No request to our own server is mocked.
- `test/tests/sources.api.test.ts`: `newSource` gains `aiLanguage: "HUNGARIAN"`; new `describe`
  blocks for changing and deleting sources, for what no UI can send (type change, no card types,
  unknown identifier, reader token).

## Scenario coverage

UI tests are in `test/tests/sources.ui.test.ts` (Playwright); API tests in
`test/tests/sources.api.test.ts` (Vitest), all against the test pod.

| Requirement | Scenario | Type | Test title |
| --- | --- | --- | --- |
| Add Source dialog | Creating a JSON source with simple cards | ui | "creates a JSON source with simple cards" (existing, kept green) |
| Source actions menu | Actions menu lists source actions | ui | "the actions menu offers Cards, Pages, Edit and Delete in order" |
| Source actions menu | Opening a new JSON source's page from the Sources table | ui | "the actions menu opens a new JSON source's page" (existing) |
| Source actions menu | Cards action navigates to cards table | ui | "the actions menu offers Cards before Pages and opens the Cards page" (existing) |
| AI interaction language | A new source can talk to the learner in English | ui | "a new source can talk to the learner in English" |
| AI interaction language | A new source talks Hungarian unless chosen otherwise | ui | "a new source talks Hungarian unless chosen otherwise" |
| Editing a source | Editing an existing source | ui | "edits an existing source's name and AI interaction language" |
| Editing a source | Adding a card type to an existing source | ui | "adds a card type to an existing source" |
| Editing a source | Typing practice can be turned off when editing a JSON source | ui | "typing practice can be turned off when editing" |
| Editing a source | The dialog shows the current settings and the source type cannot be changed | ui | "the Edit Source dialog shows the current settings with a fixed source type" |
| Editing a source | Renaming keeps the identifier and the cards | ui | "renaming keeps the identifier and the cards" |
| Saving source changes | Update requires a name and a card type | ui | "Update is enabled only with a name and a card type" |
| Cancelling or failing an edit | Cancelling an edit changes nothing | ui | "cancelling an edit changes nothing" |
| Cancelling or failing an edit | A failed update is reported | ui | "a failed update is reported and the source stays" (database paused with `whilePaused`) |
| A source keeps at least one card type and its source type | Changing a source's type is refused | api | "refuses to change a source's type" |
| A source keeps at least one card type and its source type | Removing every card type from a source is refused | api | "refuses to remove every card type" (also asserts the same for an unknown identifier) |
| A source keeps at least one card type and its source type | A source not found cannot be changed | api | "refuses to change a source that does not exist" |
| Deleting a source | Deleting a source and its cards | ui | "deletes a source with its cards after confirmation" |
| Deleting a source | Declining the confirmation keeps the source | ui | "declining the confirmation keeps the source" |
| A failed deletion is reported | A failed deletion keeps the source | ui | "a failed deletion is reported and the source stays" (database paused with `whilePaused`) |
| A deleted source takes its cards with it | Deleting a source removes its cards from study | ui | "a deleted source's cards are no longer due" |
| A deleted source takes its cards with it | A source not found cannot be deleted | api | "refuses to delete a source that does not exist" |
| A source with graded cards cannot be deleted | A source with graded cards cannot be deleted | ui | "a source with graded cards cannot be deleted" |
| Who may change and delete sources | Changing a source requires permission to create decks | api | "refuses to change a source without permission to create decks" |
| Who may change and delete sources | Deleting a source requires permission to create decks | api | "refuses to delete a source without permission to create decks" |

The requirement "Editing a source" also says the dialog has the Add dialog's layout on a phone; the
test "the Edit Source dialog fits a phone screen" checks it like the existing Add dialog test.

## Open questions

- **Where "AI Interaction Language" sits before a source type is chosen.** The spec shows it
  ("Hungarian") right after opening the Add dialog, while typing practice appears only once JSON is
  chosen. Choice: "Study Settings" is always shown with the AI language; the typing checkbox and
  "Content" still appear only for JSON.
- **How a type change is refused.** Only JSON exists. Choice: the update payload has no source
  type, and a request carrying `sourceType` is refused as invalid (400) by `deny_unknown_fields`.
- **Order of checks.** Choice: the role first (403, the first extractor), then the body (400,
  `try_from` in the JSON extractor), then existence (404), which matches every scenario.
- **Failure status for graded cards.** Choice: 409 with "A source with graded cards cannot be
  deleted", shown after "An error occurred."; nothing is deleted.
- **Pictures referenced by deleted cards** stay stored, as when a single card is deleted; nothing
  shows them anymore.
- **Failure tests** pause the database container around the click with `whilePaused("db", …)`,
  as the `testing` skill requires for our own services: the real server answers 503 "Service
  unavailable", the reason the spec gives. The list reload that follows the failed mutation may
  fail while the database is paused; the test reloads the page after resuming and asserts the
  list then.
- **The update keeps the dialog's identifier rule out**: renaming never changes the identifier,
  so a new name whose identifier belongs to another source is allowed and changes nothing else.
