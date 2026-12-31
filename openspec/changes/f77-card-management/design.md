# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Actions for selected cards.** `POST /api/cards/delete`, `/mark-known` and `/move-to-draft` take `{ "ids": [...] }`, are behind
  `CreateDeck` and answer 204. On the client, `useChangeCards` in `client/src/cards/api.ts` sends them, tells the result and
  refreshes the lists; `SelectionActions.tsx` shows the buttons and asks the question.
- **Audio of cards.** `card_audio` holds every audio of a card, chosen or not. `server/src/cards/audio/store.rs` owns the table. Whoever
  changes a card's audio locks the card first, so its texts and audio stay as they were read.
- **Cards without audio** are studied in silence and counted by `GET /api/cards/missing-audio` already.

## Goals / Non-Goals

**Goals:** deleting audio is one more action on the selected cards and works like the three there are.

**Non-Goals:** no change of how audio is counted, made, chosen or played; no way to delete a single audio.

## Decisions

### Data model

- **No migration.** Rows of `card_audio` (`schema.sql` of the `db` skill) are deleted; `cards`, `review_logs` and `model_usage_logs` are
  not written. Reason: this alone keeps readiness, progress and today's audio calls as they were.

### API

| Route | Answer |
| --- | --- |
| `POST /api/cards/delete-audio` (new) with `{ "ids": ["haus", "hund"] }` | 204, also when a card has no audio or no longer exists; 403 without `CreateDeck` |

- Reason: same shape as the other actions, so the client sends all four alike. The answer has no count, since the message counts the
  selected cards.

### Server

- **`cards/mod.rs`** gets the route and the handler `delete_audio`, which takes `SelectedCards` like its neighbours.
- **`cards/audio/store.rs`** gets `delete_all_of(conn, ids)`, exported by `cards/audio/mod.rs` as `chosen_for` is. In one transaction it
  locks the cards and deletes all rows with these card ids. Reasons: the module owns the table; one transaction makes it all or nothing.
- **It locks with `cards::store::lock`**, which becomes visible to the `cards` module. Reason: audio being saved for one of the cards is
  then either there and deleted, or saved afterwards against what is left. A bare `DELETE` could miss it, or block with a
  deletion of the same cards.

### Client

- **`cards/api.ts`**: `cardActions` gets `"delete-audio"`. Each action's `done` becomes a function of the count that gives the whole
  message. Reason: "Audio deleted for 2 card(s)" does not begin with the count as the others do.
- **The same lists are refreshed as for the other actions.** Reason: one rule for all four; it refreshes the table, and the study pages
  with it.
- **Nothing is done for the cards missing audio, the next card and the "Voice Selection".** Reason: their queries are dropped when
  their page or dialog is left, so each is asked for afresh. Sounds are cached by audio id, and a deleted id is never given again.
- **`SelectionActions.tsx`**: "Delete audio N" stands between "Delete N" and "Mark N as known", in the group shown without drafts.
  It has the `outline` look. Reason: red stays the mark of losing cards; the question has its red "Yes" anyway.
- **The questions become a record by action**, with "Are you sure you want to delete audio for N card(s)?" added. Reason: three texts no
  longer fit one condition.
- **The row's height stays.** Reason: four buttons take two lines on a phone, which it already reserves, and one line from `sm` on.

### External services and how the test pod mocks them

- Nothing new. `mock_ai` reads the texts in "Audio is made anew with another voice", as for every other test of making audio.

## Scenario coverage

`deletion` is the new `test/tests/card-audio-deletion.ui.test.ts`, `cards` is `test/tests/cards.ui.test.ts` and `cards api` is
`test/tests/cards.api.test.ts`. Reason for the new file: its tests need cards with audio, `cards` has none and is long. Only `cards api`
is an `api` test, since the page cannot send a request without the permission.

| Scenario | Test |
| --- | --- |
| Deletes audio for selected cards with confirmation | `deletion`: "deletes the audio of the selected cards after confirmation" |
| Declining keeps the audio | `deletion`: "declining or dismissing the question keeps the audio" |
| Only the selected cards lose their audio | `deletion`: "deletes chosen and other audio of the selected card only" |
| Cards without audio are counted too | `deletion`: "counts selected cards without audio too" |
| Cards keep their readiness and learning progress | `deletion`: "cards keep their readiness and learning progress" |
| Deleting audio does not free the daily limit | `deletion`: "deleting audio does not free the daily limit" |
| Audio is made anew with another voice | `deletion`: "audio is made anew with another voice" |
| A session already started goes on in silence | `deletion`: "a started session goes on in silence" |
| Ready cards offer delete, known and draft | `cards`: "selecting ready cards offers every action but completion" (renamed; now also checks the order) |
| Draft cards hide the known and draft actions | `cards`: "selecting a draft offers only deletion and completion" (extended) |
| Complete button visible for draft cards outside the draft view | `cards`: "selecting a draft outside the draft view offers completion" (extended) |
| One draft in the selection limits the actions | `cards`: "one draft in the selection limits the actions" (extended) |
| Actions are visible at the end of a large source | `cards`: "the actions stay visible at the end of a large source" (extended) |
| Actions on a phone-sized screen | `cards`: "the actions fit a phone screen" (extended) |
| Filters and sorting stay after an action | `cards`: "an action keeps the filters and the sorting" (exists) |
| Cards stay in the table after deleting their audio | `deletion`: "cards stay in the table with its filters and sorting" |
| A failed action changes nothing | `cards`: "a failed deletion changes nothing", "a failed marking as known changes nothing" and "a failed move to draft changes nothing" (exist) |
| A card deleted meanwhile does not stop the others | `cards`: "a card deleted meanwhile does not stop the others" (exists) |
| Deleting audio fails | `deletion`: "a failed deletion of audio changes nothing" |
| Deleting audio when a card was deleted meanwhile | `deletion`: "deletes the other audio when a card was deleted meanwhile" |
| Changing cards requires permission to create decks | `cards api`: "refuses to delete cards / to mark cards as known / to move cards to draft without permission to create decks" (three tests, exist) |
| Deleting audio requires permission to create decks | `cards api`: "refuses to delete audio without permission to create decks" |

- **What is stored** is read with `cardAudio`, `findCardAudio`, `getCard`, `getReviewLogs` and `audioCallTimes` of `db.ts`.
- **"Without reloading the app"** is done with `goWithinApp`. What is heard is recorded with `listen` of `test/audio.ts`.
- **The failure** is answered by `page.route`, as in the tests of the other actions.
- There are no unit tests. Reason: nothing here is a complex utility.

## Risks / Trade-offs

- [A long selection holds the locks of many cards] → only for one `DELETE` by the index `card_audio_card_idx`; a grading waits that long.
- [Another window already shows a card whose audio is deleted] → audio it has fetched is still heard; audio it has not is left out and
  reported, as for any audio that cannot be fetched. The next card is right again.

## Open questions

- **Drafts in a request**: the page never sends them, and the server does not refuse them, as with the other actions.
- **Audio being made for a selected card in another window**: what is saved after the deletion stays. If the card then misses texts that had
  audio when the work began, saving fails with "The card was changed meanwhile", and the card can be tried again.
- **The look of the button**: the specs give none; `outline`, as above.
