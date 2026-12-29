# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **A day's session** is built by `start_session` in `server/src/study/store.rs`: it locks the source, reads its
  limits and partner, picks cards with `session_cards::select`, and for a partner ranks them
  (`rank_by_hardness`) and shares them out (`take_turns`) before inserting them. `today_session` finds the
  session of the learner's day, `lock_session` locks it for `grade` and `skip`, which change the order.
- **`select`** takes cards in a given order up to the card limit, and of those the new ones up to the new-card
  limit. With a new-card limit it puts cards that are not new first; without one it keeps the given order.
- **The browser makes the audio** in `client/src/cards/audio-making.ts`, card by card. Only it knows which cards
  belong to one click and when all of them are finished. It then shows the messages and calls `onDone`, which
  counts the cards missing audio again.
- **Cards missing audio** are the query `["cards-missing-audio"]` (`client/src/cards/card-audio.ts`), and the
  cards on the Cards In Review page the query `["cards-in-review"]`, which `useApproveCard` and
  `useDeleteReviewCard` in `client/src/cards/api.ts` change in place.
- **Home page counts, the next card, the preview of new cards and the change of hands** already read the
  session's cards as they are, so they need no change for cards that joined.

## Goals / Non-Goals

**Goals:** starting a session and joining one share the rules for limits, ranking and turns; the browser decides
only when cards join, and the server which ones.

**Non-Goals:** no new table, column, component or dependency. Saving a card's audio stays as it is.

## Decisions

### API

`POST /api/study/sessions/today/cards` has cards join the session of one source:

```json
{ "sourceId": "goethe-a1", "dayStart": "2026-12-28T23:00:00Z", "cardIds": ["new-card-1", "new-card-2"] }
```

- It answers 204, also when no card joins: there is no session of that day, no room, or no card fits. An unknown
  source has no session, so it is no error either. Reason: the specs treat all of these as normal.
- It requires `CreateDeck` (403 otherwise); a malformed body is 400 as everywhere.
- The browser sends every card of the click, and the server takes those that belong to the source, are ready and
  are not in the session. Reason: the browser cannot know how ready a failed card is by now.
- One request per source, not one for all. Reason: it mirrors starting a session, needs one lock on one source,
  and a failure for one source leaves the others alone.
- *Joining when a card's audio is saved*: rejected, as cards join only once the whole click is finished, in an
  order and within limits that depend on all of them.

### Server: `study/session_cards.rs` (pure)

- **`Limits::left_beside(self, held: &[CardState]) -> Limits`** is new: what a session holding cards in these
  states still has room for. Cards: the card limit minus all held ones, never below 0. New cards: the new-card
  limit minus the held ones still new, never below 0; a source without a new-card limit gives a limit that is
  never reached instead of `None`. Reason for the last: joining cards that are not new always come first, and
  that is how `select` orders cards whenever there is a new-card limit.
- **`select` is reused as it is**, given the joining cards in ascending order of identifier. That yields both
  "Limits for cards joining today's session" and "Place of joining cards in the session". Its doc comment then
  speaks of the given order instead of the due order.

### Server: `study/store.rs`

**`join_today_session(conn, source_id, day_start, card_ids, now)`**, in one transaction:

1. Lock the source and read its limits and partner, as `start_session` does. This keeps two joins, a start and the
   deletion of the partner apart.
2. Find the session with `today_session` and lock it with `lock_session`, so no grading or skip takes the same
   place. Without a session, or when it was discarded meanwhile, stop.
3. Read the identifier and state of every card in the session, whatever its readiness.
4. Read the ready cards of the source among `card_ids`, ordered by `cards::id.collate(C)` as in
   `cards/audio/store.rs`, and leave out those in the session.
5. `select` them within `limits.left_beside(held)` and insert them behind the last place.

- **`hold_cards(conn, session_id, first_position, selected, partner, now)`** is extracted from `start_session`:
  ranking, the random starter, the turns, `swap_applies` and the insert. Starting passes position 0, joining the
  place behind the last card. Reason: "shared out like the cards of a starting session" is then one piece of code.
- **The partner passed when joining** is the source's partner if the session is `WithPartner`, else none. This
  alone gives all of "Joining cards that are all the learner's": without a partner the cards keep their order, are
  the learner's and have no change of hands ahead. The session's `study_mode` never changes.
- **`next_position`** (the last position plus 1, or 0 in an empty session) is shared with `move_to_back`.
- `StartSessionError` becomes `SessionCardsError`, used by both, with a variant for an unknown stored study mode.

The lock order is source, then session. `grade` locks a card and then the session, but never one that is joining,
as only cards outside the session are inserted.

### Data model

`study_sessions`, `study_session_cards`, `sources`, `cards` and `review_logs` of the `db` skill's `schema.sql` are
used as they are. No migration.

### Client: joining after the last card

- **`useJoinTodaySession()`** in `client/src/study/api.ts` is a mutation of `{ sourceId, cardIds }`. It adds
  `dayStart` from `learnerDay` at that moment. Reason: sessions and the learner's day are known there.
- **`useAudioMaking`** calls it after all cards are finished, when the page was not left and at least one card got
  its audio: once per source of the click, at the same time, with all the click's cards of that source. The
  messages follow when all requests have ended, however they ended.
- **`onDone` moves before joining.** Reason: the dialog can be closed as soon as all cards are finished, and the
  button would else show the outdated number while cards join.
- **A failure is not reported**: the mutation has `meta: { silent: true }`, and the mutation cache in
  `client/src/lib/query-client.ts` leaves such mutations out of its notification. Reason: it stays a mutation, so
  rate-limited requests are still retried quietly. *A plain request with a `catch`* would lose the retries.
- **What was known of sessions is forgotten**: inactive `["study"]` queries are removed before the others are
  invalidated, as `refreshCard` does for a card. Reason: after "All caught up!" the study page would else show
  that again for a moment before the card that joined.

### Client: when the cards are counted

- **`changeCardsInReview(queryClient, change)`** in `client/src/cards/api.ts` replaces the two direct changes of
  `["cards-in-review"]`. After the change, when the list is loaded and no card in it is `IN_REVIEW`, it
  invalidates `["cards-missing-audio"]`. The button already hides while that query is fetching.
- *An effect on the number of cards left*: rejected, as deleting an already approved card when none is left to
  approve must count again too, and the number does not change then.
- Approving on the Edit Card page changes nothing here, as the list is not loaded there.

### Test pod and test helpers

- The mocks need no change: `refuseSpeech` and `holdSpeech` cover the failures, and a failing join is arranged with
  `page.route`, like a failing count.
- The helpers of `card-audio.ui.test.ts` that other files now need (`generateButton`, `generateAudio`,
  `expectSuccess`, `closeDialog`, `createBothVoices` and what they use) move to `test/audio-making.ts`.
- `test/study.ts` gets `createTodaySession(sourceId, cardIds)`, a session started now and studied alone, on top of
  `createStudySession`.

## Scenario coverage

`ui` tests, in `test/tests/`: `joining` is the new `joining-cards.ui.test.ts`, `audio` is `card-audio.ui.test.ts`,
`turns` is `taking-turns.ui.test.ts`, `dashboard` is `study-dashboard.ui.test.ts`, `study` is
`card-study.ui.test.ts`. `api` is `card-audio.api.test.ts`. The order and persons of a session are read with
`todaySession`, as no page shows them.

New scenarios:

| Scenario | Test |
| --- | --- |
| A new card joins the session of its source | `joining`: "a new card joins the session of its source" |
| No session today | `joining`: "without a session today none is started" |
| Studying goes on with the card that joined | `joining`: "studying goes on with the card that joined" |
| Every card joins the session of its own source | `joining`: "every card joins the session of its own source" |
| A reviewed card that fails joins only when its audio is made | `joining`: "a reviewed card that fails joins only when its audio is made" |
| A ready card that fails joins beside one that succeeds | `joining`: "a ready card that fails joins beside one that succeeds" |
| No card joins when none got its audio | `joining`: "no card joins when none got its audio" |
| A card already in the session and a card due later | `joining`: "a card due later joins but is neither counted nor shown" |
| Joining cards come last, in the order of their identifiers | `joining`: "joining cards come last, in the order of their identifiers" |
| Joining cards that are not new come before new ones | `joining`: "joining cards that are not new come before new ones" |
| One place is left in the session | `joining`: "only one card joins when one place is left" |
| Cards already done today keep their places | `joining`: "cards already done today keep their places" |
| Only cards still new count for the new-card limit | `joining`: "only cards still new count for the new-card limit" |
| The card limit is applied before the new-card limit | `joining`: "the card limit is applied before the new-card limit" |
| A card due later takes the last place | `joining`: "a card due later takes the last place" |
| A limit raised since the session started | `joining`: "a limit raised since the session started counts" |
| Adding to the session fails | `joining`: "a failure to join is not reported and keeps the audio" |
| Reloading before all cards are finished | `joining`: "no card joins when the page is reloaded before all are finished" |
| A card that joined the session is counted | `dashboard`: "counts a card that joined the session" |
| Joining a session requires permission to create decks | `api`: "refuses to have cards join a session without permission to create decks" |
| The button appears once the only card is reviewed | `audio`: "the button appears once the only card is reviewed" |
| The button appears after the last of several cards | `audio`: "the button appears after the last of several cards" |
| Deleting the last card left to approve | `audio`: "the button appears once the last card left to approve is deleted" |
| A single joining card goes to either person | `turns`: "a single joining card goes to either person" |
| The source has another partner by then | `turns`: "joining cards are shared with the source's partner at that moment" |
| Two joining cards are shared out | `turns`: "two joining cards are shared out" |
| The source has no partner any more | `turns`: "joining cards are the learner's once the source has no partner" |
| A session studied alone stays so | `turns`: "cards joining a session studied alone are the learner's" |
| A new card that joined later changes hands | `turns`: "a new card that joined later changes hands" |

Scenarios of the modified requirements that exist already; their tests stay unchanged:

| Scenario | Test |
| --- | --- |
| A card just approved is counted when the page is opened again | `audio`: "counts a card just approved when the page is opened again" |
| Counting fails | `audio`: "reports that counting failed and keeps the page" |
| Generating audio requires permission to create decks | `api`: "refuses to generate audio without permission to create decks" |
| Continuing resumes the session where it was left | `study`: "continuing resumes the session where it was left" |
| Sessions of different sources are independent | `study`: "sessions of different sources are independent" |
| A card made ready after the session started does not join it | `study`: "a card made ready after the start does not join the session" |
| Changing the limits does not change a session already started | `study`: "changing the limits does not change today's started session" |
| Changing the source's partner does not change today's turns | `turns`: "changing the source's partner does not change today's turns" |
| A partner given after the session started does not join it | `turns`: "a partner given after the session started does not join it" |
| A new card answered Correct goes to the other person | `turns`: "a new card answered Correct goes to the other person: <starter> starting" |
| A learner's card goes to the source's partner at the time of grading | `turns`: "a new card changes hands with the source's partner at the time of grading: <starter> starting" |
| A new card answered Incorrect keeps its person | `turns`: "a new card answered Incorrect keeps its person" |
| A card that has changed hands keeps its new person | `turns`: "a card that has changed hands keeps its new person: <starter> starting" |
| A new card first answered Incorrect changes hands when answered Correct | `turns`: "a new card first answered Incorrect changes hands when answered Correct" |
| A card that was not new when the session started keeps its person | `turns`: "a card that was not new when the session started keeps its person: <starter> starting" |
| Due card counts are independent per source when study session exists | `dashboard`: "counts today's session of one source without changing another's" |
| A graded session card is counted under its new state | `dashboard`: "counts a graded session card under its new state" |
| A card made ready after the session started is not counted | `dashboard`: "does not count a card made ready after the session started" |
| A session of an earlier day does not count | `dashboard`: "ignores a session of an earlier day" |

Unit tests (`cargo test`) in `session_cards.rs` cover `left_beside` together with `select`, table-driven: a full and
an overfull session, a lowered limit, held new cards beside graded ones, no card limit, and no new-card limit with
the cards that are not new still first.

## Risks / Trade-offs

- [The messages wait for the joining, so a slow or rate-limited server delays them] → required by the specs, as
  cards have joined once the message is shown. The dialog already shows every card as finished.
- [A learner who leaves while cards are joining sees no message, though the cards join] → accepted: nothing is lost,
  and leaving never shows messages.
- [A failed join is invisible to the learner] → required by the specs. The server logs the failure.
- [Anyone allowed to create decks could send other ready cards to join] → accepted: the server still keeps the
  limits, the source and the readiness.

## Open questions

- **The day ends while audio is made**: the learner's day is the one when the cards join. Yesterday's session gets
  none.
- **A card in today's session that is no longer ready**: it still takes a place, and counts as new while its state
  is, as the session holds it.
- **A source without limits**: there is no limit for joining cards either, as for a starting session.
- **A source that previews its new cards**: new cards that joined are previewed on continuing, like the session's
  other new cards.
- **The joining cards' first person** is drawn anew, so the same person can have two turns in a row where the
  joining cards begin.
- **Deleting a card while others are left to approve** does not count again, as the specs name only the moment when
  none is left. Making audio for a deleted card fails with its reason, as it does now.
