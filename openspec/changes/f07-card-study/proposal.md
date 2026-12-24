## Why

Backlog item **F07 `card-study` (extend)** - Daily study session: a session lasts for the learner's
day and keeps a sensible order.

With F06 the learner can start a study session and grade cards, but a session is only as long-lived
as the open page, and the order in which cards come back after grading is left open. Learners study
in several sittings during a day: they need to close the page and later pick up the same session
where they left it, without starting over. Within a session, a card the learner just missed should
not be asked again straight away; it should come back after the other due cards, and the learner
needs a way to put a card aside for now without grading it.

## What Changes

- A study session belongs to a source and to the learner's day in their time zone: there is at most
  one per source per day, and it ends at the learner's midnight.
- Coming back to a source's study page the same day shows "Welcome back!", "You have an ongoing
  study session from today." and a "Continue study session" button that resumes the same session.
  On a later day the page offers a fresh "Start study session" again.
- The session holds the ready cards that are due any time before the end of the learner's day when
  it starts; cards due tomorrow are not included, and cards still waiting for the learner's review
  are never studied.
- The session keeps an order: earliest due first, and every card that is graded or skipped moves
  behind all the other cards of the session, so a card graded Incorrect returns after the other due
  cards.
- Next to the grading buttons, a "Card actions" menu offers "Skip Card", which moves the card to the
  back of the session without grading it.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `card-study`: the study page gains the "Welcome back!" state; starting a session becomes one
  session per source per learner day that can be continued; the session's order after grading is
  defined; skipping a card is added.

## Impact

- Learners can study a source in several sittings during the day without losing their place.
- Missed cards are practised again after the rest of the day's cards instead of immediately.
- Learners can postpone a card within the session without affecting its schedule or history.
- Later items build on the daily session: due counts on the home page (F08), card limits (F20) and
  session summaries.
