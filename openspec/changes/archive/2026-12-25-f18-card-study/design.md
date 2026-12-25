# Design

## Context

The change lets the learner flag, unflag and edit the current card from the study page's "Card
actions" menu (`card-study` delta), and clear a card's flag on its Edit Card page with "Remove
flag", which also saves the changes made on the page (`card-editing` delta). Flagging and removing
a flag need the `createDeck` role.

What exists on `rewrite` (F01-F17):

- `cards` table (`db` skill `schema.sql`) already has `flagged boolean DEFAULT false NOT NULL`,
  created by `server/migrations/2026-12-24-161102-0000_create_cards` and present in `schema.rs`.
  Nothing reads or writes it yet; every new card is not flagged through the default.
- Server `server/src/cards/mod.rs`: `/api/card?sourceId=&id=` with `GET show` (`ReadDecks`,
  `edit::CardDetails`), `PUT update` (`CreateDeck`, body `edit::CardEdit`; in a transaction
  `store::find_for_update`, pure `edit::apply_edit`, `store::replace_data`; `EditError` mapped to
  `400`/`500`, a card the source does not hold → `404`) and `DELETE remove`.
- Server `server/src/study/`: `GET /api/study/sessions/{id}/next-card` returns `StudyCard` (a
  `type`-tagged union) built from `store::DueCard { id, content }`; `POST …/skips` (`ReadDecks`)
  moves the card to the back.
- Client `client/src/study/StudyPage.tsx`: `StudyTurn` (keyed by card id) shows the flashcard, and
  once revealed "Incorrect", "Correct" and the `DropdownMenu` "Card actions" with "Skip Card".
  `study/api.ts` holds `StudyCard`, `useNextCard` (query key `["study", sourceId, "session",
  sessionId, "next-card"]`), `useGradeCard`, `useSkipCard`.
- Client `client/src/cards/`: `EditCardPage.tsx` renders one editor per card type
  (`VocabularyEditor` with its own reducer; `SentenceEditor`, `SimpleEditor`, `GrammarEditor` on
  `useCardEditor` / `edit-state.ts`), each with `CardHeader` (heading, "Delete card", "Update").
  `api.ts` holds `useCard` (key `["card", sourceId, cardId]`), `useUpdateCard` (toast "Card updated
  successfully"), `cardPagePath`. `lib/location.ts` `navigate` changes the address.
- Failed requests: `lib/query-client.ts` reports every failed mutation as the toast "An error
  occurred." with the server's reason.
- Tests: `test/db.ts` `createCard` (no `flagged` yet), `getCard` (returns `flagged`),
  `getReviewLogs`; `test/tests/card-study.ui.test.ts`, `card-study.api.test.ts`,
  `card-editing.ui.test.ts`, `card-editing.api.test.ts`; `auth.ts` `getReaderAccessToken`.

## Goals / Non-Goals

**Goals:** every scenario of the change's `card-study` and `card-editing` deltas; existing tests
keep passing.

**Non-Goals:** listing, filtering or counting flagged cards (later backlog items); a way back from
the Edit Card page to the running study session beyond what the study page already offers.

## Decisions

### Data model

- No migration: `cards.flagged` exists exactly as `schema.sql` defines it. Reason: the schema
  already holds the fact the product must remember.

### API

- **`PUT /api/card/flag?sourceId=&id=`** (`cards/mod.rs`, handler `set_flag`, `CreateDeck`
  first, then `DbConn`). Body `{"flagged": bool, "edit"?: CardEdit}` (`deny_unknown_fields`).
  In one transaction: lock the card with `store::find_for_update`; with an `edit`, apply it exactly
  as `update` does; then `store::set_flagged`. `204` on success, `404` when the source holds no such
  card, `400` for an edit `update` would refuse, `403` without `createDeck`. Reason: one route for
  the flag serves both screens, and carrying the page's edit in the same request makes "Remove
  flag" save the changes and clear the flag atomically, so a failure leaves the card flagged and
  unchanged.
- The edit-applying part of `update` (find for update, `apply_edit`, error mapping,
  `replace_data`) moves into one `async fn save_edit(conn, source_id, id, &CardEdit)` in
  `cards/mod.rs`, used by `update` and `set_flag`. Reason: one place for the edit rules.
- `cards/store.rs` gains `set_flagged(conn, id, flagged) -> QueryResult<()>`, touching only
  `flagged`. Reason: flagging is not a grading, so readiness, schedule and review logs stay as
  they are.
- **`GET /api/card`**: every `CardDetails` variant gains `flagged: bool` (read with `type` and
  `data` by `store::find`). Reason: the Edit Card page shows "Remove flag" only for a flagged card.
- **`GET /api/study/sessions/{id}/next-card`**: every `StudyCard` variant gains `flagged: bool`
  (`study::store::next_card` selects `cards::flagged` into `DueCard`). Reason: the menu offers
  "Flag Card" or "Remove Flag" by the card's mark.

### Client

- `study/api.ts`: `flagged: boolean` on each `StudyCard` type; `useFlagCard(sourceId, sessionId)`
  mutation `(card: { id, flagged })` → `PUT /api/card/flag`, `onSuccess` writes the new `flagged`
  into the next-card query data with `setQueryData` (no refetch, so the turn stays revealed and in
  place) and invalidates `["card", sourceId, id]`. A failure changes nothing in the cache and is
  reported by the global toast. Reason: the shown card is the cached one; updating it in place is
  the simplest way to keep the turn.
- `StudyPage.tsx` `StudyTurn`: the "Card actions" menu items, in order, "Skip Card", then "Flag
  Card" or "Remove Flag" (by `card.flagged`), then "Edit Card". Flag items are disabled while a
  flagging, grading or skip is pending. "Edit Card" calls `navigate(cardPagePath(sourceId,
  card.id))`. Reason: extends the existing menu; navigation uses the app's own router.
- `cards/api.ts`: `flagged: boolean` on each `Editable…Card`; `useRemoveFlag(sourceId, cardId)`
  mutation `(edit?: CardEdit)` → `PUT /api/card/flag` with `{ flagged: false, edit }`; `onSuccess`
  toasts "Flag removed successfully", sets `flagged: false` in the `["card", …]` query data and
  invalidates `["cards", sourceId]` and `["study"]`; `onError` toasts "Failed to remove flag"
  (after the global "An error occurred." toast). Reason: mirrors `useUpdateCard`'s messages.
- `CardHeader.tsx` gains `flagged` and `onRemoveFlag` / `removingFlag` props and renders an
  outline "Remove flag" button between "Delete card" and "Update" only when `flagged`.
- Editors: `useCardEditor` adds `removeFlag` to `headerProps`: it sends `toEdit(state.saveable)`
  when `needsSaving(state)`, else no edit, and on success marks that version saved, as `save`
  does. `VocabularyEditor` wires the same with its own `needsSaving` / `vocabularyEdit`. Each
  editor passes `card.flagged`. Reason: "Remove flag" saves exactly what "Update" would.

### External services

- None. Failures are simulated in UI tests with `page.route` answering `503 {"error": "Service
  unavailable"}`, as the existing failed-grading test does.

### Tests

- `test/db.ts` `createCard` gains `flagged?: boolean` (default `false`), inserted into `flagged`.
- `card-study.ui.test.ts` gets a `cardActions(page)` locator and a `menuItems(page)` helper
  (`page.getByRole("menuitem")` texts) for the order assertions; vocabulary cards are arranged with
  `createCard({ type: "VOCABULARY", data: … })` as existing tests do.

## Scenario coverage

| Scenario | Test (file › title) | Type |
| --- | --- | --- |
| card-study: Flag card menu item visible in context menu | `card-study.ui.test.ts` › "the card actions offer Flag Card for an unflagged card" | ui |
| card-study: Edit card menu item visible in context menu | `card-study.ui.test.ts` › "the card actions offer Edit Card" | ui |
| card-study: The menu lists its actions in order | `card-study.ui.test.ts` › "the card actions are Skip Card, Flag Card and Edit Card in order" | ui |
| card-study: Flag card sets flagged in database | `card-study.ui.test.ts` › "Flag Card flags the card and keeps it ready" | ui |
| card-study: Unflag card via context menu | `card-study.ui.test.ts` › "Remove Flag clears a flagged card's mark" | ui |
| card-study: Flagging keeps the card shown and ungraded | `card-study.ui.test.ts` › "flagging keeps the card shown and ungraded" | ui |
| card-study: A failed flagging keeps the card unflagged | `card-study.ui.test.ts` › "a failed flagging keeps the card unflagged" | ui |
| card-study: Flagging requires permission to create decks | `card-study.api.test.ts` › "refuses to flag a card without permission to create decks" | api |
| card-study: Edit card button navigation | `card-study.ui.test.ts` › "Edit Card opens the card's Edit Card page" | ui |
| card-editing: Remove flag button is visible for flagged card | `card-editing.ui.test.ts` › "a flagged card offers Remove flag" | ui |
| card-editing: Remove flag button is not visible for unflagged card | `card-editing.ui.test.ts` › "an unflagged card offers no Remove flag" | ui |
| card-editing: Remove flag unflags card in database | `card-editing.ui.test.ts` › "Remove flag clears the card's flag" | ui |
| card-editing: Remove flag also saves the changes made on the page | `card-editing.ui.test.ts` › "Remove flag also saves the changes and keeps the progress" | ui |
| card-editing: Removing the flag fails | `card-editing.ui.test.ts` › "a failed flag removal keeps the card flagged" | ui |
| card-editing: Removing a flag requires permission to create decks | `card-editing.api.test.ts` › "refuses to remove a flag without permission to create decks" | api |

The two permission scenarios are `api` tests because the UI tests stand in for the gateway with a
token that may create decks (testing skill, "API tests").

## Risks / Trade-offs

- A flag set on another device while the card is shown is not seen until the next card is
  fetched → acceptable for a single learner; the server's value wins on the next fetch.
- "Edit Card" leaves the study page; the session is kept on the server and offered again through
  "Continue study session" → no extra state is needed.

## Open questions

- *How "Failed to remove flag" is shown*: as an error toast next to the global "An error occurred."
  notification, like the page's other messages ("Card updated successfully").
- *What "Remove flag" sends when nothing changed on the page*: only the flag; with changes, the
  last saveable version, exactly what "Update" would save.
- *Whether the study page's menu shows a pending state while flagging*: the flag items are only
  disabled while the request runs; no spinner.
- *Where "Edit Card" returns to*: nowhere special; the browser's back goes to the study page, which
  offers to continue the session.
- *Whether flagging needs the card to be in the session*: no; the route is the card's, so it checks
  only that the source holds the card.
