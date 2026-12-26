# Design

## Context

See `proposal.md` for the motivation and `specs/` for the rules. The change builds on these parts:

- `server/src/study/session_cards.rs`: the pure rules of a session. `select` applies the limits and
  gives the session's order; `take_turns(held, people)` then gives the cards to the two people
  alternately, in that order.
- `server/src/study/store.rs`: `start_session` reads the source's limits and partner under its lock,
  loads the due cards, selects them, draws the starter and stores each card's place and person.
  `grade` writes one `review_logs` row per grading, with the partner who answered or `NULL`.
- `review_logs` holds everything the rules need: `rating` (Again 1 to Easy 4), `review` (a UTC moment
  without a time zone) and `learning_partner_id`, with the index `(card_id, review DESC)`.
- `test/tests/taking-turns.ui.test.ts` covers studying together, with helpers for noting the starter
  (`turnOf`) and forcing one (`startStudyingWith`). Several of its tests expect the earliest due card
  first, which now holds only when the learner starts.

## Goals / Non-Goals

**Goals:** rank a starting session's cards by how much harder each is for the learner than for the
partner, and deal them from both ends of the ranking, as pure functions over one extra query.

**Non-Goals:** any change to which cards a session takes, who starts, the change of hands of new
cards, studying alone, the API or the client.

## Decisions

### Data model

- **No migration, `schema.sql` unchanged.** The change uses `review_logs`, `study_sessions` and
  `study_session_cards` as they are. How hard a card is gets computed when a session starts and is
  not stored: only the resulting place and person are needed later, and they are stored already.

### Server (`server/src/study/`)

- **`session_cards::take_turns(ranked, people)` deals from both ends**: on the learner's turn
  (`None`) it takes the first remaining card, on a partner's turn the last, from a `VecDeque`, until
  none is left. Reason: this one rule gives the even split, the starter's extra card, each person's
  hardest cards first and "as many as the even split gives them" without counting. A session studied
  alone passes `[None, None]`, so it takes every card from the front and keeps its order.
  Alternative: split the ranking in two, reverse the partner's half and interleave; more steps for
  the same result.
- **`session_cards::hardness(grading: Option<Grading>, now) -> TimeDelta`**, with
  `Grading { rating: Rating, at: DateTime<Utc> }`: `(now - at).max(1 day) * weight`, the weights being
  Again 3, Hard 2, Good 1, Easy 0, and 120 days for `None`. Reason: weighted days are a duration, and
  `chrono::TimeDelta` is exact and ordered, so equal cards compare equal; with floating-point days,
  rounding could break a tie that the due order must decide.
- **`session_cards::rank(held)`** takes the selected cards in the session's order, each with its
  `Hardness { learner, partner }`, and returns the cards sorted by the difference learner − partner,
  then by the greater of the two values, both descending. Reason: the sort is stable, so remaining
  ties keep the order of a session studied alone, as the spec asks, with no third key.
- **`store::counting_gradings(conn, card_ids, partner)`** returns, for each card and person, the
  grading that counts: `DISTINCT ON (card_id, learning_partner_id)` over the held cards' rows whose
  `learning_partner_id` is `NULL` or the partner's, ordered by those two columns, then
  `date(review) DESC`, `review`, `id`. Reasons: `review` holds UTC without a time zone, so
  `date(review)` is the UTC day whatever the database session's or the learner's time zone;
  `DISTINCT ON` treats `NULL`s as one person; and the Diesel DSL expresses it (checked against the
  locked Diesel version), so no `sql_query` is needed. Alternative: load every grading of the cards
  and choose in Rust; it reads each card's whole history to keep two rows.
- **`store::start_session`**: after `select`, a source with a partner loads the counting gradings,
  computes both hardnesses with the session's own `now`, and passes the ranked cards to `take_turns`.
  A source without a partner skips the query and the ranking. It stays inside the existing
  transaction and source lock. Reason: the limits decide first which cards are held, and all values
  use one moment.
- **A stored rating becomes a `Rating`** through a small inverse of `rating_number` next to it in
  `store.rs`. A number outside 1 to 4 fails the start with a new `StartSessionError::Rating(i32)`,
  answered with 500 and logged, exactly as an unknown stored card state is.

### API, screens and external services

- **No change to routes, payloads or status codes, and no client change.** The study page shows
  whatever card and turn the server returns next.
- **No external service**, so the test pod stays as it is.

### Tests

- **`ui` tests in `test/tests/taking-turns.ui.test.ts`**: every scenario starts a session through the
  UI, and `todaySession` reads whose card each is, as the existing tests there do. The new tests
  reuse that file's helpers, so they go into the same file.
- **New helpers in that file**: `createGrading({ cardId, rating, review, partner })`, which names the
  grades ("Again", "Hard", "Good", "Easy") and fills in the schedule fields these tests do not care
  about (the card-limit test uses it too), and `cardsOf(person)`, the identifiers of a person's cards
  in the session's order. "At the same moment" means one shared `Date`.
- **Days in a time zone**: the two midnight tests run in their own `describe` with
  `timezoneId: "Europe/Budapest"`. UTC moments come from `Date.UTC`; Budapest ones from a local date
  and time with the offset `Intl.DateTimeFormat` reports for it, so they hold in summer and winter.
  The 9:00 and 9:10 of "the first grading of the day" are UTC.
- **Two unit tests in `session_cards.rs`**, both table-driven, for edges the scenarios do not pin
  down: `hardness` (a day and a half counts as 1.5, exactly one day, just under one day, Easy, never
  graded) and `rank` (equal differences with different values, and full ties in a session whose
  not-new cards come first keep that order).

## Scenario coverage

All in `test/tests/taking-turns.ui.test.ts` (ui) unless the file is named. "Per starter" means one
test for each of the two people starting, with the starter's name appended to the title. "Updated"
tests work out the expected card from the starter they note.

| Requirement | Scenario | Test title |
| --- | --- | --- |
| How hard a card is for a person | The card one person finds harder goes to that person | "the card one person finds harder goes to that person" |
| How hard a card is for a person | A card only one person has graded goes to the other | "a card only one person has graded goes to the other" |
| How hard a card is for a person | The longer ago the grading, the harder the card | "the longer ago the grading, the harder the card" |
| How hard a card is for a person | The grade and the days since count together | "the grade and the days since count together" |
| How hard a card is for a person | A grading less than a day ago counts as one day | "a grading less than a day ago counts as one day" |
| How hard a card is for a person | A card graded Incorrect long ago is harder than one never graded | "a card graded Incorrect long ago is harder than one never graded" |
| The grading that counts for a person | The first grading of the day counts, not a later corrected one | "the first grading of the day counts, not a later corrected one" |
| The grading that counts for a person | Only the latest day counts | "only the latest day of grading counts" |
| The grading that counts for a person | Gradings around the learner's midnight can be of the same day | "gradings around the learner's midnight can be of the same day" |
| The grading that counts for a person | A new day starts at midnight UTC | "a new day of grading starts at midnight UTC" |
| Whose gradings count | Another partner's gradings do not count | "another partner's gradings do not count for the learner" |
| Whose gradings count | Another partner's gradings do not count for the source's partner | "another partner's gradings do not count for the source's partner" |
| Whose gradings count | Gradings from studying alone count for the learner | "gradings from studying alone count for the learner" |
| Each card goes to the person who finds it harder | The even split comes before the preference | "the even split comes before the preference" |
| Ranking cards with the same difference | Of equal differences the harder card ranks first | "of equal differences the harder card ranks first" |
| Each person's hardest cards come first | Each person starts with the hardest of their cards | "each person starts with the hardest of their cards" |
| Each person's hardest cards come first | Cards equally hard for both are shared out by due time | "cards equally hard for both are shared out by due time" (per starter) |
| Studying together with the source's partner | Turns alternate between the learner and the partner | "turns alternate between the learner and the partner, also after a reload" (updated) |
| Studying together with the source's partner | Four cards are split two and two | "four cards are split two and two" (exists) |
| Studying together with the source's partner | With an odd number of cards the starter gets the extra card | "with an odd number of cards the starter gets the extra card" (exists, per starter) |
| Studying together with the source's partner | Six never-graded new cards alternate three and three | "six never-graded new cards alternate three and three" (exists) |
| Studying together with the source's partner | A source without a partner is studied alone | "every card of a source without a partner is the learner's" (exists) |
| A card keeps its person | A card keeps its person, so a person can have two turns in a row | "a card keeps its person when skipped or graded Incorrect" (updated) |
| Who answered each grading | Review log records learning partner when grading | "each grading remembers who answered" (updated, per starter) |
| Who answered each grading | Review log has null learning partner when source has no partner | "a grading without a partner remembers no partner" (exists) |
| A session keeps its partner for the day | Changing the source's partner does not change today's turns | "changing the source's partner does not change today's turns" (updated) |
| A session keeps its partner for the day | A partner given after the session started does not join it | "a partner given after the session started does not join it" (exists) |
| Deleting a partner who took turns | Deleting the partner hands their turns to the learner | "deleting the partner hands their turns and gradings to the learner" (updated) |
| Card limits when studying together | The card limit applies when studying together | "the card limit applies when studying together" (updated: which cards, not their order) |
| Card limits when studying together | A harder card that is due later is left out | "a harder card that is due later is left out" |
| Order of the session (`card-study`) | Most recently reviewed card moves to back of queue | `card-study.ui.test.ts`: "the most recently graded card moves to the back" (exists) |
| Order of the session (`card-study`) | Card graded with Incorrect reappears after other due cards | `card-study.ui.test.ts`: "a card graded Incorrect comes back after the other due cards" (exists) |
| Order of the session (`card-study`) | Cards that are not new come before new cards | `card-study.ui.test.ts`: "cards that are not new come before new cards" (exists) |

Three tests of requirements this change leaves alone also expect the earliest due card first and are
updated the same way: "the partner's turn shows the partner's name", "the learner's turn shows their
first name, else the first word of their name, else Me" and "a new card answered Correct goes to the
other person" (per starter).

## Risks / Trade-offs

- [Starting a session reads the gradings of its cards] → One query, limited to the held cards and
  served by the `(card_id, review DESC)` index, once per source and day.
- [A session already started when this ships keeps its order for that day] → Its places and people
  are stored; the next session follows the new rules. No data to convert.

## Open questions

- **A deleted partner's gradings**: they are remembered without a partner from then on (see "Deleting
  a partner who took turns"), so they count as the learner's. This is the plain reading of "Whose
  gradings count", and needs no code.
- **Two gradings of one card by one person at the very same moment**: the one recorded first counts.
- **A grading later than the session's start**, possible only if the clock was set back: it counts as
  less than a day ago, so as one day.
