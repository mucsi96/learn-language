# Proposal

## Why

Backlog item **F46 `known-lemmas` (new)** - Known lemmas for other apps. The learner also uses Film
Tracker, which shows how many of a film's words they already know. That knowledge lives here, in the
known words and the cards. Film Tracker should be able to ask for it, so the learner keeps their
vocabulary in one place only.

## What Changes

- Film Tracker can ask which German words the learner knows: every known word, and the words of the
  cards of one card type in the source groups it names, however far those cards are.
- The words come in the form in which they are compared with other texts: lowercase, without article,
  and with the variants of a reflexive verb, each only once.
- Film Tracker can ask which source groups and card types there are, so the learner can choose among
  them in its settings.
- Both answers need no sign-in and are available only to apps in the same cluster, never from the
  internet.

## Capabilities

### New Capabilities

- `known-lemmas`: the words the learner knows, and the source groups and card types to ask for them
  by, for other apps in the same cluster.

### Modified Capabilities

None.

## Impact

- The learner sees in Film Tracker how familiar a film's words are, and a new source group can be
  chosen there without changing Film Tracker.
- Film Tracker relies on this interface as it is described, so its addresses, names and values are
  fixed.
- Nothing changes on the learner's own screens. Asking never changes known words, cards or groups.
- Any app in the cluster can read the learner's known words and group names. The hosting platform must
  never make these two addresses reachable from outside.
- The export of known words for tools outside the cluster is a separate increment (F48).
