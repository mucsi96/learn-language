# Design

## Context

See `proposal.md` for the motivation and `specs/learning-partners/spec.md` for the rules. The change
builds on these parts:

- `server/src/study/session_cards.rs`: the pure rules of a session. `select` applies the card and
  new-card limits and orders the cards; `take_turns(held, partner)` always gives the first card to
  the learner.
- `server/src/study/store.rs`: `start_session` locks the source, reads its limits and partner once,
  and stores the session with each card's person. `grade` schedules the card, moves it to the back,
  and records the session card's person as the one who answered. `next_card` reads the shown card's
  turn from its session card, by the partner's name.
- `schema.sql` (db skill) and the existing `create_study_sessions` migration already hold
  `study_session_cards.swap_applies boolean DEFAULT false NOT NULL`, not used so far, and
  `schema.rs` has it.
- Client: the turn indicator shows the `turn` that comes with each fetched card, and the next card is
  fetched afresh after every grading and skip.
- Tests: `test/tests/taking-turns.ui.test.ts` covers taking turns, assuming that the learner starts;
  `test/db.ts` has `todaySessionCards` (identifiers only) and `createReviewLog` (always without a
  partner).

## Goals / Non-Goals

**Goals:** draw the starter when a session starts; hand a new card over on its first "Correct", in
the same transaction as the grading; tests that hold whoever starts, and that reach both outcomes of
the draw where they differ.

**Non-Goals:** giving cards to the person who finds them harder (F25); any change to the limits, the
session's order, studying alone, the API or the client.

## Decisions

### Data model

- **No migration, `schema.sql` unchanged.** `study_session_cards.swap_applies` says whether the card
  still has its change of hands ahead: `true` for a card in the `NEW` state when a session studied
  together starts, `false` for every other card and once the change is used up. Reason: the column
  exists for this, and the card's own state cannot tell, because it leaves `NEW` at its first
  grading, also an Incorrect one.
- **The starter is not stored.** It is the person of the first card at the start, and each card's
  stored person keeps the outcome for the day. Reason: nothing reads the starter later.

### Server (`server/src/study/`)

- **`session_cards::take_turns(held, people: [Option<i32>; 2])`** pairs the held cards, in the
  session's order, with the two people alternately, `people[0]` taking the first; `None` is the
  learner. Reason: the rule stays pure, with the draw made by its caller. Alternation from the
  starter gives the even split, the starter's extra card and the single card without special cases.
  A source without a partner passes `[None, None]`.
- **`store::start_session` draws the starter** with `rand::random::<bool>()`, giving
  `[None, partner]` or `[partner, None]`, only when it creates a session, so continuing never draws
  again. It keeps each selected card's `CardState` through `take_turns` and stores `swap_applies` as
  `partner.is_some() && state == CardState::New`. The limits are untouched: `select` runs first, and
  the split applies to what it returns.
- **New direct dependency `rand = "0.10"`**, the version already in `Cargo.lock` through other
  crates. Reason: the standard, unbiased way to draw. Taking a bit of the session's UUID would hide
  the draw in an identifier.
- **`session_cards::hand_over(person: Option<i32>, source_partner: Option<i32>) -> Option<i32>`**: a
  partner's card goes to the learner (`None`), a learner's card to the source's partner, or stays the
  learner's when there is none. Pure and small, so the e2e scenarios cover it and it needs no unit
  test.
- **`store::grade`** reads `swap_applies` together with the session card's `learning_partner_id`.
  The review log keeps the person read there, the one who answered. When `swap_applies` is set and
  the rating is `Rating::Good` ("Correct"), it reads the source's current `learning_partner_id`
  (`study_sessions` joined with `sources`) and updates the session card with the result of
  `hand_over` and `swap_applies = false`, in the same transaction. Reason: the grading, the move to
  the back and the change of hands happen together or not at all, and the session lock taken by
  `move_to_back` keeps two gradings from both using the change. Clearing the flag also when the card
  stays the learner's uses the change up, as the spec says.
- **Incorrect, `skip` and a card that was not new** need no code: none of them reaches the update.
- **Deleting a partner** needs no code: `ON DELETE SET NULL` makes their cards the learner's and
  leaves `swap_applies` as it was.

### API, screens and external services

- **No change to routes, payloads or status codes.** `next-card` already names the shown card's
  person through its join on `learning_partners`, so a card handed to a partner who was not in the
  session at its start ("Bob") shows that name.
- **No client change.** The indicator follows each freshly fetched card, also when the same card
  comes back.
- **No external service**, so the test pod stays as it is.

### Tests

All scenarios are visible in the UI or in what the product remembers after UI actions, so all are
`ui` tests in `test/tests/taking-turns.ui.test.ts`, with its existing time-zone choice.

- **`test/db.ts`**: `todaySession(sourceId)` returns the latest session's cards in order as
  `{ cardId, position, learningPartnerId }`, and `todaySessionCards` maps it to identifiers;
  `createReviewLog` takes an optional `learningPartnerId`; `deleteStudySessions(sourceId)` removes the
  source's sessions, so that a test can start a new one.
- **Whoever starts**: `turnOf(page, partner)` waits for the indicator to show "Test" or the partner's
  name and returns it, and `other(person, partner)` gives the other one. Expected values are computed
  from the person noted.
- **A chosen starter**: `startStudyingWith(page, starter)` starts the session through the UI and,
  while someone else was drawn, deletes the session and starts again, at most 20 times. Tests whose
  expectations differ by starter run once per starter with it. Reason: each run then checks both
  outcomes, without a switch in the product to control the draw. It also fails if one person never
  starts (a fair draw misses a person in 20 tries about once in a million).

## Scenario coverage

All in `test/tests/taking-turns.ui.test.ts` (ui). "Per starter" means one test for each of the two
people starting, with the starter's name appended to the title.

| Requirement | Scenario | Test title |
| --- | --- | --- |
| Card limits when studying together | The card limit applies when studying together | "the card limit applies when studying together" |
| A new card answered correctly changes hands | A new card answered Correct goes to the other person | "a new card answered Correct goes to the other person" (per starter) |
| A new card answered correctly changes hands | A learner's card goes to the source's partner at the time of grading | "a new card changes hands with the source's partner at the time of grading" (per starter) |
| A learner's new card with no partner to go to | A learner's new card stays the learner's after the partner is deleted | "a new card stays the learner's after the partner is deleted, also with a later partner" (per starter) |
| Who starts a session studied together | Either person starts and the other gets the second card | "either person starts and the other gets the second card" (per starter) |
| Who starts a session studied together | A single card goes to whoever starts | "a single card goes to whoever starts" (per starter) |
| A card changes hands at most once | A new card answered Incorrect keeps its person | "a new card answered Incorrect keeps its person" |
| A card changes hands at most once | A card that has changed hands keeps its new person | "a card that has changed hands keeps its new person" (per starter) |
| A card changes hands at most once | A new card first answered Incorrect changes hands when answered Correct | "a new card first answered Incorrect changes hands when answered Correct" |
| A card changes hands at most once | A card that was not new when the session started keeps its person | "a card that was not new when the session started keeps its person" (per starter) |
| Studying together with the source's partner | Turns alternate between the learner and the partner | "turns alternate between the learner and the partner, also after a reload" (updated) |
| Studying together with the source's partner | Four cards are split two and two | "four cards are split two and two" |
| Studying together with the source's partner | With an odd number of cards the starter gets the extra card | "with an odd number of cards the starter gets the extra card" (per starter) |
| Studying together with the source's partner | Six never-graded new cards alternate three and three | "six never-graded new cards alternate three and three" |
| Studying together with the source's partner | A source without a partner is studied alone | "every card of a source without a partner is the learner's" |
| A card keeps its person | A card keeps its person, so a person can have two turns in a row | "a card keeps its person when skipped or graded Incorrect" (updated) |
| Name shown for the learner's turn | The partner's turn shows the partner's name | "the partner's turn shows the partner's name" (updated) |
| Name shown for the learner's turn | The learner's turn shows their first name | "the learner's turn shows their first name, else the first word of their name, else Me" (updated: two cards, a fresh session for each of the three profiles) |
| Who answered each grading | Review log records learning partner when grading | "each grading remembers who answered" (updated, per starter) |
| Who answered each grading | Review log has null learning partner when source has no partner | "a grading without a partner remembers no partner" (exists) |
| A session keeps its partner for the day | Changing the source's partner does not change today's turns | "changing the source's partner does not change today's turns" (updated) |
| A session keeps its partner for the day | A partner given after the session started does not join it | "a partner given after the session started does not join it" (exists) |
| Deleting a partner who took turns | Deleting the partner hands their turns to the learner | "deleting the partner hands their turns and gradings to the learner" (updated) |

The fairness of the draw itself is not tested statistically: the per-starter tests show that both
people can start, and the equal chance comes from a single `rand::random::<bool>()`.

## Risks / Trade-offs

- [A partner is deleted at the very moment a card is handed to them] → The foreign key or
  PostgreSQL's deadlock detection fails one of the two requests, which is rolled back whole; the app
  shows its error notification and trying again works. Extra locking is not worth it for one
  learner's app.
- [Starting again until the wanted person is drawn adds page loads] → Two starts on average.
- [A session already started when this ships has `swap_applies = false` on every card] → Its cards
  keep their person for that day, and the next session follows the new rules. No data to convert.

## Open questions

- **A deleted partner's new card that was not yet answered Correct**: it is the learner's from then
  on with its change still ahead, so its first "Correct" gives it to the source's partner at that
  moment, if there is one. This is the plain reading of the two requirements together.
- **A session studied alone whose source is given a partner the same day**: its cards never change
  hands, because the rule covers only sessions studied together.
- **A card made new again or changed during the day**: what counts is its state when the session
  started, stored then in `swap_applies`.
