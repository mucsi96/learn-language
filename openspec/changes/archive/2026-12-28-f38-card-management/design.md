# Design

## Context

See `proposal.md` for the motivation and `specs/` for the behavior. What exists:

- `client/src/cards/CardsPage.tsx`: `CardList` holds the filters and the selection. Above the table it keeps a row, as high
  as a button, that shows "Complete N cards" while a draft is selected. `CardTable` holds the sorting. The page scrolls as a
  whole; only a table wider than the screen scrolls inside itself, sideways.
- `ConfirmationDialog` asks a question titled "Confirmation" with "No" and "Yes" and closes at once on either.
- `server/src/cards/`: `POST /api/cards/complete` makes one draft ready. `DELETE /api/card` deletes one card with its review
  logs; its study session entries go by the foreign key's cascade. `store::save` inserts a new draft with the schedule of a
  card never studied.
- The home page and study sessions already read only cards with the readiness `READY`, also from a session started earlier.
- The app's query client reports every failed mutation as "An error occurred." with the server's reason.

## Goals / Non-Goals

**Goals:** three actions on many cards, each one request that changes all of them or none.

**Non-Goals:** undoing an action, actions on cards that are not selected, changing how drafts are completed.

## Decisions

### Data model

- **No migration.** The change uses `cards`, `review_logs` and `study_session_cards` as the `db` skill's `schema.sql` defines
  them. "Known" and "draft" are the stored readiness values `KNOWN` and `DRAFT`.

### API

Three routes next to `/api/cards/complete`:

| Route | Effect |
| --- | --- |
| `POST /api/cards/delete` | deletes the cards with their gradings and session entries |
| `POST /api/cards/mark-known` | sets the readiness `KNOWN` and nothing else |
| `POST /api/cards/move-to-draft` | sets the readiness `DRAFT` and the schedule of a card never studied, due now, and deletes the gradings |

All three take `{"ids": ["hund", "katze"]}`, require `CreateDeck` and answer 204. Errors are the usual ones: 400 for an
invalid body, 401, 403 `{"error":"Forbidden"}` and 503.

- **One request for all cards.** Reason: all or nothing needs one transaction. Alternative: one request per card, as
  completion does. A failure halfway would leave some cards changed.
- **An action per route, not one route with a readiness.** Reason: moving to draft resets progress and marking as known does
  not, so a plain "set the readiness" would hide that.
- **`POST` for deleting.** Reason: the identifiers of a large source do not fit an address, and a `DELETE` body has no defined
  meaning.
- **Identifiers without a card are ignored**, and the answer carries no count. Reason: a card deleted meanwhile must not make
  the action fail, and the message counts the selected cards, which the page knows.
- **No source identifier.** Reason: card identifiers are unique across sources, and `/api/cards/complete` works the same way.

### Server

- **`cards/mod.rs`** gets a `SelectedCards { ids: Vec<String> }` body (`deny_unknown_fields`) and the handlers `delete_all`,
  `mark_known` and `move_to_draft`, each a call to one store function.
- **`cards/store.rs`**
  - `delete(conn, ids)` replaces the present `delete` of one card. In one transaction it locks the cards, deletes their review
    logs and then the cards. The handler of `DELETE /api/card` first looks its card up with `find_for_update`, for its 404, in
    the same transaction. Reason: one place knows what deleting a card takes along.
  - `mark_known(conn, ids)` is a single `UPDATE`, so it needs no transaction.
  - `move_to_draft(conn, ids, now)` locks the cards, deletes their review logs and updates the cards in one transaction. Data,
    flag, page and type are not in the update.
  - Two private helpers serve both transactions: one locks the cards with `FOR UPDATE` in the order of their identifiers, and
    one deletes the review logs. Reason for the lock: a grading holds its card's lock while it writes its review log. Waiting
    for it before deleting the logs means that no log is left behind, and the fixed order keeps two such actions from
    blocking each other.
- **`UnstudiedSchedule`** holds the columns `due`, `stability`, `difficulty`, `elapsed_days`, `scheduled_days`,
  `learning_steps`, `reps`, `lapses`, `state` and `last_review`, built from `now`. It derives `Insertable` and `AsChangeset`
  (with `treat_none_as_null`, so the last review is cleared) and is embedded in `CardRow`. Reason: an imported draft and a card
  moved back to draft share one definition of "never studied", as the `fsrs` skill gives it under "New card".
- **Entries of today's session stay when a card becomes known or a draft.** Reason: sessions already pass over cards that are
  not ready. A draft completed again the same day takes its place in the session again.

### Client

- **`cards/api.ts`** gets `useChangeCards(sourceId)`, one mutation for `{ action, ids }` with the action `"delete"`,
  `"mark-known"` or `"move-to-draft"`. A record gives each action its route and its message. Reason: the three differ in
  nothing else.
  - On success it shows "N card(s) ..." with the number of `ids`, drops the cached cards of the source's Edit Card pages, and
    refreshes the `["cards", sourceId]`, `["sources", sourceId]` and `["study"]` queries, as deleting one card does.
  - It has no failure handling of its own; the query client's notification is the one the specs ask for.
- **`cards/SelectionActions.tsx`** is the row of buttons, moved out of `CardsPage.tsx`. It takes the source, the selected cards
  and a function that clears the selection, and holds the completion, the new mutation and the open question. Reason: the page
  file is long, and this is a unit with a small interface.
  - The buttons are "Delete N" (destructive), then "Mark N as known" and "Move N to draft" (outline) when no selected card is a
    draft, or "Complete N cards" (as today) when one is.
  - All are disabled while an action or a completion is running. Reason: a second action would work on a selection about to be
    cleared.
  - The selection is cleared in the mutation's `onSuccess`, after the refresh, so a failure keeps it. Completion clears it in
    every case, as today.
  - The open question keeps the action and the identifiers from the click. Reason: a list refreshed behind the dialog must not
    change what "Yes" does or what the text says.
- **The row is sticky at the top of the screen**, below the area the device keeps for itself, with the page's background and
  above the table. Reason: the page scrolls as a whole, so this keeps the buttons in view without a second scrolling area.
  Alternative: a bar at the bottom. The notifications appear there and would cover it.
  - It is sticky only while it has buttons. Reason: an empty row over the table would catch clicks.
  - The buttons wrap. The row keeps the height of two lines of buttons on phones and one from the `sm` breakpoint. Reason:
    three buttons do not fit side by side in 390 pixels, and selecting a card must not move the table.
  - Rows and their checkboxes get a scroll margin as high as the row of buttons. Reason: a row focused with the keyboard must
    not end up behind it.

### External services and tests

- No external service is involved, and no new mock. A failing action is a `page.route` that answers 503 "Service unavailable",
  as in the existing tests.
- `ui` tests go to `test/tests/cards.ui.test.ts`, arranged with the existing functions of `db.ts` and `cards.ts` and read back
  with `getCard`, `cardIds`, `getReviewLogs` and `getStudySessionCards`. The refusals are `api` tests in
  `test/tests/cards.api.test.ts`. Reason: a learner who may not create decks is a token no page can show.
- **No unit tests.** No step has logic beyond a query or a choice of buttons.

## Scenario coverage

`card-management`; "api" marks `test/tests/cards.api.test.ts`, all others are in `test/tests/cards.ui.test.ts`:

| Scenario | Test title |
| --- | --- |
| Ready cards offer delete, known and draft | "selecting ready cards offers deleting, marking as known and moving to draft" |
| Draft cards hide the known and draft actions | "selecting a draft offers only deletion and completion" |
| Complete button visible for draft cards outside the draft view | "selecting a draft outside the draft view offers completion" |
| One draft in the selection limits the actions | "one draft in the selection limits the actions" |
| Actions are visible at the end of a large source | "the actions stay visible at the end of a large source" |
| Actions on a phone-sized screen | "the actions fit a phone screen" |
| Deletes selected cards with confirmation | "deletes the selected cards after confirmation" |
| Cancels card deletion on dialog dismissal | "declining or dismissing the question deletes nothing" |
| Deleting graded cards forgets their gradings | "deleting a card forgets its gradings" |
| Deleting drafts | "deletes drafts" |
| Marks selected cards as known | "marks the selected cards as known" |
| Known cards keep their learning progress | "known cards keep their learning progress" |
| Cards that are not ready can be marked as known too | "marks cards in review and reviewed cards as known" |
| Moves selected ready cards back to draft and resets their progress | "moves the selected cards back to draft and resets their progress" |
| Declining keeps the card as it is | "declining to move a card to draft changes nothing" |
| A known card can be moved back to draft | "moves a known card back to draft" |
| The draft keeps its content and can be completed again | "a card moved to draft keeps its content and can be completed again" |
| Filters and sorting stay after an action | "an action keeps the filters and the sorting" |
| The home page no longer counts the cards | "the home page no longer counts cards taken out of study" |
| A session already started passes over the cards | "a started session passes over cards taken out of study" |
| A failed action changes nothing | "a failed deletion changes nothing", "a failed marking as known changes nothing", "a failed move to draft changes nothing" |
| A card deleted meanwhile does not stop the others | "a card deleted meanwhile does not stop the others" |
| Changing cards requires permission to create decks | api: "refuses to delete cards without permission to create decks", "refuses to mark cards as known without permission to create decks", "refuses to move cards to draft without permission to create decks" |

`card-study`:

| Scenario | Test title |
| --- | --- |
| Grading a card creates a record of the grading | "grading creates a record of the grading" (existing, `test/tests/card-study.ui.test.ts`) |

- The two scenarios with one step per action are split into one test per action, so each ships with its action. Every test
  arranges the whole GIVEN and asserts the THENs of its step.
- "deletes the selected cards after confirmation" also starts a session of today holding the cards and checks that it no longer
  holds them. No scenario states this part of the requirement.
- Deleting from the Edit Card page is covered by the existing tests in `card-editing.ui.test.ts`.

## Risks / Trade-offs

- [Forgotten gradings also leave today's session results] → the specs ask for it, and both actions confirm first.
- [An empty space of two button lines above the table on phones] → the price for a table that never moves on selection.
- [A failure after the server has made the change, such as a lost connection, looks like a failed action] → repeating the
  action is harmless: missing cards are ignored and the other changes end in the same state.

## Open questions

What the specs leave open, and the simplest choice made:

- **A card turned into a draft in another tab while it is selected here** is still marked as known if the learner clicks before
  the list refreshes. The server does not check the readiness.
- **A request with no identifiers** changes nothing and answers 204.
- **Order of the buttons:** "Delete N" first, then the others in the order the specs name them.
- **While an action runs,** all buttons of the row are disabled. The specs ask for it only for completion.
