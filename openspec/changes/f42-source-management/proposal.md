# Proposal

## Why

Backlog item **F42 `source-management` (extend)** - Sources that need attention. The Sources page
tells the learner how many drafts a source holds, but not that some of its cards are flagged, miss
information or are known well enough to stop studying them. The learner has to open the views of the
Cards page source by source to find out, and with many sources the few that need work are easy to
overlook.

## What Changes

- The "Attention" column shows, next to the draft count, how many cards of the source are flagged,
  suggested as known and unhealthy.
- Each of these counts, the draft count included, is a link to the Cards page of the source showing
  exactly the cards counted.
- A source with nothing to look at shows "All clear".
- A "Needs attention only" switch hides the sources that are all clear. When none is left the page
  says "No sources need attention."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `source-management`: the reasons a source needs attention with links to the cards concerned, "All
  clear", and the "Needs attention only" switch of the Sources page.

## Impact

- Learners see at a glance which sources need work and reach the cards concerned with one click.
- Nothing new has to be remembered: every count follows from the source's cards, by the rules that
  `card-management` and `card-health` already define. The switch is not remembered.
- Who may see the counts does not change: whoever may list the sources sees them.
- Words waiting to be triaged become a further reason for attention in F100.
