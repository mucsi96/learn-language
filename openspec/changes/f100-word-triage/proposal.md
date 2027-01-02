# Proposal

## Why

Backlog item **F100 `word-triage` (extend)** - Undo and resume. Deciding takes a second per word, so a slip of the finger
happens easily, and today it means hunting for the word on another page. A long list also takes more than one sitting, but
nothing on the Sources page says that words are left, and the counts start at 0 on every visit.

## What Changes

- "Undo last decision", Backspace or U takes back the latest decision, and further ones before it. The word is on the
  flashcard again, and the known word or draft card that the decision added is gone.
- The Sources page shows "N to triage" for a source at which words wait, as a reason for attention. It leads straight back
  to the next word.
- Decisions are remembered until the triage is finished, so the counts and the progress go on where the learner left.
- "Triage complete" stays, also after leaving the page, until "Import another list" finishes the triage and clears it.

Deliberate decisions:

- Undo reaches back to when the page was opened, not further, and is not offered on "Triage complete". Earlier
  decisions are corrected on the Known Words page and the Cards page.
- Undo only removes what the decision added. A known word or card that existed before stays, and so does a card that is no
  longer a draft; in the last case undoing fails with the reason.
- Undoing a decision that could not be saved settles it: it no longer counts as unsaved.
- Finishing forgets decisions only. Words uploaded from another tab in the meantime keep waiting and are shown.
- Decided words count as duplicates in a further list until the triage is finished, and are forgotten 14 days after their
  upload like waiting words.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `word-triage`: undoing decisions by button and key, counts and progress that survive leaving the page, "N to triage" on
  the Sources page, and finishing a triage.
- `source-management`: words to triage are the first reason a source needs attention.

## Impact

- A wrong decision costs one key press instead of a search through known words or cards.
- Learners can work through the words of a whole book in several sittings and see how far they are.
- Undoing costs nothing. Learning a word again after undoing asks the Translation model again.
- Known words and cards that a triage did not add are never removed.
