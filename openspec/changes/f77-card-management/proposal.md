# Proposal

## Why

Backlog item **F77 `card-management` (extend)** - Delete card audio. Once a card has audio, "Generate
audio" passes it over. A learner who changed voices, or who dislikes how some cards are read, can only
replace the audio of one card at a time while studying it. Deleting the audio of many cards at once
lets it be made anew for all of them, or lets the cards be studied in silence.

## What Changes

- Selecting cards that are not drafts also offers "Delete audio N", which after a confirmation deletes
  all recorded audio of the selected cards for good.
- Everything else about the cards stays as it was: they keep their readiness, learning progress and
  history. Those that are ready or reviewed are offered for generating audio again.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-management`: the learner can delete the audio of the selected cards.

## Impact

- Learners can have whole sources read anew, for example after enabling another voice, in a few clicks.
- Deleted audio cannot be brought back. Making it again costs new AI calls and counts for the daily
  audio limit; deleting does not give back what was already used today. A confirmation is asked first.
- Generating audio, choosing a card's voice and studying cards without audio work as they do already.
- Not part of this change: removing media that no card refers to (F80).
