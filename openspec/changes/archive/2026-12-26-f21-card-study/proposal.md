# Proposal

## Why

Backlog item **F21 `card-study` (extend)** - Switch sources while studying. A learner who finishes
or tires of one source today wants to move straight on to another without going back to the home
page, and wants to see at a glance which sources still have cards waiting. The study page
therefore gets a source switcher in the header that names the source being studied, lists every
source with its due counts, and opens the chosen source's study page.

## What Changes

- On every study page, the header shows a button named after the source being studied. While the
  sources and their due counts are being found out, a placeholder stands in its place.
- Pressing it opens a menu listing every source of the learner by name, in the order of the
  Sources page, each with the same due counts per learning state as its home page tile.
- Choosing a source in the menu opens that source's study page, which offers to start (or
  continue) that source's study session; the previous source's card is no longer shown.
- The counts in the menu follow the learner's grading as they study.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-study`: the study page gains a source switcher in the header, with every source and its
  due counts, that opens the chosen source's study page.

## Impact

- Learners move between sources while studying without returning to the home page, and see
  which sources still have cards due today.
- Nothing the product remembers changes; the counts are those the home page already shows.
- Later items reuse the same switcher on other per-source pages (the card list, the page viewer).
