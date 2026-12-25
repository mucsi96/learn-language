## Why

Backlog item **F10 `json-card-import` (extend)** - Vocabulary, sentence and grammar imports: the
learner can create JSON sources for any card type and import those cards.

So far a JSON source can only hold simple question and answer cards. Learning German is mostly
about words, whole sentences and grammar patterns, and the learner often already has these
prepared as lists (from a course, a word list or another tool). Typing them in one by one is slow.
The learner needs to create a JSON source for vocabulary, sentence or grammar cards and paste a
whole list of them at once, with the same immediate checking the simple-card import already gives.

## What Changes

- The "Card Types" choice of the "Add Source" dialog offers "Vocabulary", "Speech" (sentence
  cards), "Grammar" and "Simple", and a JSON source can have any combination of them.
- The import dialog's "Card type" choice lists only the source's own card types and starts with
  the source's first card type. Changing it changes the expected JSON structure shown and checks
  the pasted text again against the newly chosen type.
- Each card type has its own entry fields and rules:
  - Vocabulary: `word` required; `hu`, `en`, `ch` (Hungarian, English and Swiss German
    translations) and `example` (a German example sentence) optional.
  - Speech: `sentence` (the German sentence) required; `hu`, `en`, `ch` optional.
  - Grammar: `sentence` (the German sentence) required; `hu`, `grammarTopic` and `hint` optional.
- Imported cards get the chosen card type and become drafts, exactly as imported simple cards do.
- The dialog's introduction names the required fields of every card type.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `source-management`: the "Add Source" dialog offers the Vocabulary, Speech and Grammar card types
  besides Simple.
- `json-card-import`: the import dialog's card type choice, the expected structure and the entry
  rules of vocabulary, speech and grammar cards, and what an imported card of each type holds.

## Impact

- The learner can bring prepared word lists, sentence lists and grammar exercises into the app in
  one step, as drafts to complete and check before studying them.
- A source mixing several card types can be filled type by type from the same page.
- Studying these new card types comes in later items; until then they wait as drafts.
- When this change is archived, the Purpose of the `json-card-import` capability is updated to
  name vocabulary, speech and grammar cards besides simple question and answer cards.
