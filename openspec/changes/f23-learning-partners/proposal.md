# Proposal

## Why

Backlog item **F23 `learning-partners` (extend)** - Taking turns: with a partner, the study page
shows whose turn it is and remembers who answered. The learner can already name study partners and
give a source a partner (F22), but studying still works as if the learner were alone. When two
people study one source together on the same screen, they need to see whose turn each card is, and
the product needs to know which of them answered, so that later items can share the cards fairly,
give each person the cards they find harder and show each person's results.

## What Changes

- A study session of a source that has a learning partner becomes a session studied together: each
  of its cards belongs to the learner or to the partner, alternating in the session's order, the
  learner taking the first card.
- While a card of such a session is shown, the header of the study page shows, next to the source
  switcher, whose turn it is: the partner's name, or the learner's first name. It stays visible when
  the answer is revealed, follows each grading, and survives a reload and "Continue study session".
- A session of a source without a partner shows no turn indicator.
- Every grading remembers who answered: the partner when it was the partner's turn, otherwise no
  partner (the learner).
- A session keeps the partner it started with for the rest of the day; deleting the partner hands
  their turns to the learner, and their past gradings count as the learner's.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `learning-partners`: taking turns with the source's partner while studying, the turn indicator on
  the study page, and remembering for every grading whether the partner answered it.

## Impact

- Two people can study one source together on one screen, always seeing whose turn it is.
- The product remembers, for every grading, whether the learner or which partner answered. Later
  items rely on this to split the cards evenly (F24), give each person the cards they find harder
  (F25) and show a per-person breakdown of the session (F27).
- Studying alone is unchanged.
