# Tasks

Tests have the titles from design.md "Scenario coverage" and are in `test/tests/cards.ui.test.ts`, the refusals in
`test/tests/cards.api.test.ts`. Each checkbox is done when its tests and the existing suites pass. A button appears only in the
checkbox that makes it work. Scenarios about all three buttons or actions are complete in 3.1.

## 1. Deleting the selected cards

- [ ] 1.1 Delete the selected cards after a confirmation. Server: `POST /api/cards/delete`, and `store::delete` for many cards with its lock, used by `DELETE /api/card` too. Client: `useChangeCards` with the action `"delete"`, and `SelectionActions` with "Delete N", the question, the completion button and the sticky row. Scenarios: Deletes selected cards with confirmation; Cancels card deletion on dialog dismissal; Deleting graded cards forgets their gradings; Deleting drafts; the deletion steps of A failed action changes nothing and of Changing cards requires permission to create decks. The test "the actions stay visible at the end of a large source" starts here with "Delete 1".

## 2. Marking the selected cards as known

- [ ] 2.1 Mark the selected cards as known, offered when no draft is selected. Server: `POST /api/cards/mark-known` and `store::mark_known`. Client: the action `"mark-known"` and its button. Scenarios: Marks selected cards as known; Known cards keep their learning progress; Cards that are not ready can be marked as known too; Complete button visible for draft cards outside the draft view; Filters and sorting stay after an action; A card deleted meanwhile does not stop the others; the marking steps of A failed action changes nothing and of Changing cards requires permission to create decks.

## 3. Moving the selected cards back to draft

- [ ] 3.1 Move the selected cards back to draft after a confirmation, as if never studied. Server: `POST /api/cards/move-to-draft`, `store::move_to_draft`, and `UnstudiedSchedule` shared with new drafts. Client: the action `"move-to-draft"`, its question and its button. Scenarios: Moves selected ready cards back to draft and resets their progress; Declining keeps the card as it is; A known card can be moved back to draft; The draft keeps its content and can be completed again; Ready cards offer delete, known and draft; Draft cards hide the known and draft actions; One draft in the selection limits the actions; Actions are visible at the end of a large source; Actions on a phone-sized screen; The home page no longer counts the cards; A session already started passes over the cards; A failed action changes nothing; Changing cards requires permission to create decks; and, by its existing test: Grading a card creates a record of the grading.
