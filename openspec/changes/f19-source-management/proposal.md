## Why

Backlog item **F19 `source-management` (extend)** - Edit and delete sources.

Learners can add sources but cannot correct them afterwards. A typo in a source's name, a card type
that turns out to be needed later (grammar cards for a word list, for example), the language the AI
should use when talking about the source's cards, or typing practice that has become a chore: all
of these are fixed today only by starting over. And a source that is no longer wanted, with all its
cards, stays in the way for good. Learners need to change a source's settings and to remove a
source together with its cards, deliberately and after confirming.

## What Changes

- The actions menu of every source on the Sources page offers, after "Cards" and "Pages", "Edit"
  and "Delete".
- "Edit" opens an "Edit Source" dialog filled with the source's current settings, where the learner
  can change the name, the card types (at least one), the language level, the AI interaction
  language (Hungarian or English) and typing practice, and save with "Update". The source type is
  shown but cannot be changed, and the source keeps its identifier (and so its page addresses) when
  renamed.
- The source dialog offers the "AI Interaction Language" choice, Hungarian or English, both when
  adding a source (Hungarian at first) and when editing one.
- "Delete" asks for confirmation, warning that all the source's cards will be deleted too; "Yes"
  removes the source and all its cards, "No" keeps everything. A source with any card that has
  already been graded cannot be deleted: the attempt fails with an error notification and the
  source and its cards stay.
- Changing and deleting sources need the same permission as adding them, and a source can never be
  left without card types or switched to another source type.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `source-management`: the source actions menu also offers "Edit" and "Delete"; sources can be
  edited in an "Edit Source" dialog and deleted with their cards after confirmation; the source
  dialog gains the "AI Interaction Language" choice.

## Impact

- Learners can keep their sources accurate over time instead of recreating them, without losing a
  source's cards or study progress when they change its settings.
- Learners can remove sources they no longer need, with a clear warning that the cards go with them,
  so nothing is deleted by accident.
- The AI interaction language, until now always Hungarian, becomes a choice per source, which later
  AI-assisted features follow.
