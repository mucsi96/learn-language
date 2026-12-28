# Proposal

## Why

Backlog item **F41 `source-management` (extend)** - Card counts on the sources page. The Sources
page lists a source's name and level only. To learn how many cards a source holds, how far along
they are and whether drafts are waiting to be finished, the learner has to open the Cards page of
one source after another.

## What Changes

- Every row of the "Sources" table also shows, for that source:
  - "Cards": how many cards it holds, not counting drafts;
  - "States": how many of its ready cards are new, learning, in review or relearning;
  - "Readiness": how many of its cards are ready, known, in review and reviewed;
  - "Attention": how many drafts are waiting, for example "1 draft".
- The counts are up to date whenever the learner comes back to the page.
- On a phone the wider table scrolls sideways inside itself, and the page still fits the screen.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `source-management`: the card count, learning state counts, readiness breakdown and draft count of
  each source in the "Sources" table, how fresh they are, and the table's columns and its layout on a
  phone.

## Impact

- Learners see the size and progress of all their sources at a glance, and notice forgotten drafts.
- Nothing new has to be remembered: every count follows from the cards a source holds.
- Who may see the counts does not change: whoever may list the sources sees them.
- The draft count is plain information here. Linking it to the draft cards, the other reasons a
  source needs attention, "All clear" and the "Needs attention only" switch follow in F42.
