# Proposal

## Why

Backlog item **F44 `source-groups` (extend)** - Grouping sources. The learner can name groups of
related sources, but no source can be put into one yet. With many sources, the volumes of one
textbook series are scattered over the Sources page and the home page by their identifiers, and
nothing shows that they belong together.

## What Changes

- The source dialogs offer a "Group" choice: one of the learner's groups, or none.
- The Sources page shows one table per group under the group's name, and the sources without a group
  in a last table headed "Ungrouped".
- The home page shows the source tiles in the same sections.
- While no source belongs to a group, both pages look as they do without groups: no group headings.
- Deleting a group leaves its sources without a group.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `source-groups`: what deleting a group means for the sources in it.
- `source-management`: the "Group" choice in the source dialogs, the group a source remembers, and
  the Sources page by group.
- `study-dashboard`: the source tiles of the home page by group.

## Impact

- Learners find related sources together, both when maintaining and when studying them.
- The product remembers for every source which group it belongs to, if any. Existing sources start
  without a group.
- Studying, due counts, card counts and importing cards do not change: each source keeps its own
  cards and its own study session.
- Treating the cards of a group's sources as existing for each other has no visible effect until the
  product checks words against existing cards. The backlog items that do so (F85, F89, F91,
  F93, F97, F98 and F103) carry that rule. Other applications can ask about groups from F46 and F48
  on.
