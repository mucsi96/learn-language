# Proposal

## Why

Backlog item **F24 `learning-partners` (extend)** - Fair card assignment: a session with a partner
splits the cards evenly. Since F23 the learner and their partner take turns, but the learner always
takes the first card, so with an odd number of cards the learner always gets one more, and a new
card stays with whoever saw it first even after they have learned it. Studying together should feel
fair: either person may start, both get the same share of the session, and a new card that one
person has just learned is handed to the other person so that both of them learn it.

## What Changes

- When a session studied together starts, who starts is drawn at random, each person equally
  likely. Turns alternate from the starter, so the cards are split evenly and, with an odd number of
  cards, the starter gets the extra one. A single card goes to whoever starts.
- The card limit and the new-card limit of the source apply to a session studied together exactly
  as to a session studied alone; the even split applies to the cards the session takes.
- The first time a card that was new when the session started is answered "Correct", it goes to the
  other person for its next turn: a partner's card goes to the learner, a learner's card goes to
  the source's learning partner at that moment (it stays the learner's when the source has no
  partner then). This happens at most once per card and session: an "Incorrect" answer, a skip, or
  a further "Correct" answer leaves the card with its person.
- The scenarios of studying together no longer assume that the learner starts.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `learning-partners`: a random starter and an even split of a session studied together, the card
  limits in such a session, and handing a newly learned card to the other person once.

## Impact

- Both people get the same number of cards in a session; who gets the odd card changes from session
  to session instead of always being the learner.
- Each new card is practised by both people on the day it is introduced, once one of them has
  answered it correctly.
- Studying alone is unchanged, and so is what is remembered for every grading: the person whose turn
  it was when the card was answered.
- Later items rely on this split to give each person the cards they find harder (F25).
