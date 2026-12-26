# Proposal

## Why

Backlog item **F26 `card-study` (extend)** - Study queue dots: the grading area shows the remaining
queue as coloured dots. While studying, a learner sees one card at a time and cannot tell how many
are left, whether they are mostly new or repeated ones, or what became of the card just graded. A
row of dots by the grading buttons answers this at a glance and makes progress visible with every
answer.

## What Changes

- While a session is studied, the grading area below the flashcard shows one dot for each card
  still to be studied in the session, in the order the cards will come.
- Each dot has the colour of its card's learning state: New blue, Learning green, Review amber,
  Relearning red. The state is also available as a label to assistive technology and on hover.
- The dot of the card being shown is larger, outlined and marked as the current one.
- The dots follow the session: a graded or skipped card's dot moves to the end or disappears, and
  the dots are right again after continuing the session or switching to another source.
- The dots move smoothly, or change at once for people who prefer reduced motion.
- However many cards there are, the dots stay in a small area that scrolls inside itself. It sits
  beside the grading buttons on tablets and desktops, and below them on phones.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `card-study`: the study page shows the cards left in the session as coloured dots.

## Impact

- Learners see how much is left today, in which states, and that each answer moves them forward,
  whether they study alone or with a partner.
- Which cards a session holds, their order, grading and scheduling stay as they are, and the
  product remembers nothing new.
