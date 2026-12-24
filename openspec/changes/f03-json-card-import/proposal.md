## Why

Backlog item **F03 `json-card-import` (new)** - Import simple cards from JSON.

A JSON source (F02) is an empty shell: the learner can create it but cannot yet put a single card
into it. Learners often prepare question-and-answer cards elsewhere (by hand or with another tool)
and want to bring a whole set in at once instead of typing every card. This item gives every JSON
source its own page with an "Import JSON" action, where the learner pastes a JSON array of simple
question/answer cards, sees immediately what is wrong with it, and gets the cards as drafts that a
later item makes ready to study.

## What Changes

- Each row of the Sources table gets an actions menu ("Actions for <source name>") whose "Pages"
  entry opens the source's JSON page.
- The JSON page of a source shows the source's name, a way back to the Sources page, an
  explanation of how cards get into the source, how many (non-draft) cards it has, and an
  "Import JSON" button.
- The "Import cards from JSON" dialog shows the expected structure for simple cards (id, frontText,
  backText, optional topic and category), validates the pasted text as the learner types (invalid
  JSON, not an array, empty array, non-object entries, missing or non-string fields, unknown fields,
  duplicate ids) and offers "Import N cards" only when everything is valid.
- Importing creates every card as a new, never-studied draft of the source, trims the texts, leaves
  out empty optional fields, and reports "Imported N cards as drafts" or, when some cards could not
  be saved, "Failed to import F of N cards".
- Vocabulary, sentence and grammar imports come in F10; re-importing existing ids in F11.

## Capabilities

### New Capabilities

- `json-card-import`: getting cards into a JSON source by pasting a JSON array of cards - the JSON
  source page, the import dialog with its live validation, and the creation of the imported cards
  as drafts.

### Modified Capabilities

- `source-management`: each source in the Sources table gets an actions menu; its first entry,
  "Pages", opens the source's own page.

## Impact

- Learners can fill a JSON source with their own prepared cards in one step, the prerequisite for
  seeing (F04), completing (F05) and studying (F06) them.
- Mistakes in the pasted text are shown before anything is saved, so a bad paste never leaves half
  of a set behind; only failures while saving can leave part of a set imported, and the learner is
  told how many cards failed.
