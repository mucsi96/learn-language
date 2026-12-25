# Design

## Context

The change makes grammar cards editable on the Edit Card page: the German sentence with its gaps in
square brackets, its Hungarian translation and the hint, a gaps list with "Remove gap", "Add Gap
from Selection" and a live "Preview (with gaps)" (`card-editing` delta). "Update" saves grammar
cards like the other kinds, keeping the grammar topic, recorded audio and learning progress.

What exists on `rewrite` (F01-F16):

- `cards` table (`db` skill `schema.sql`): content in `data` (JSONB) by `type`; readiness and the
  FSRS schedule in their own columns, so rewriting `data` keeps the learning progress.
- Stored grammar `data` (written by `server/src/cards/store.rs` `GrammarCardData`, read by
  `server/src/study/store.rs` `GrammarData`): `{ "examples": [{ "de", "translation": { "hu"? },
  "isSelected"?, "images"? }], "grammarTopic"?, "hint"? }`. The import writes one example, not
  chosen; studying shows the first chosen one (`study::chosen_example`), its gaps parsed by the
  client.
- Server `server/src/cards/edit.rs`: `CardDetails` (the `GET /api/card` union; `Grammar` carries
  only `id` and `sourceId`), `SentenceDetails` built from `StoredSentenceCard` (first chosen example,
  else the first; none → `ContentError::NoSentence`), `CardEdit` (the `PUT /api/card` body:
  `VOCABULARY`, `SPEECH`, `SIMPLE`), `apply_edit` dispatching to the pure `apply_vocabulary_edit`,
  `apply_sentence_edit` (one example kept and chosen, translation replaced, `speakerGender` removed
  when `de` changed, other keys kept) and `apply_simple_edit`, with table-driven unit tests.
  `cards/mod.rs` `update` maps `EditError::OtherKind` to `400` (grammar edits are refused so far).
- Client `client/src/cards/`: `EditCardPage.tsx` (grammar gets only `CardHeader`),
  `SentenceEditor.tsx` and `SimpleEditor.tsx` on `useCardEditor.ts` / `edit-state.ts` (the
  "keeps its required fields" and "Update again" rules), `fields.tsx` (`TextField` with `multiline`,
  `Section`), `api.ts` (`EditableCard`, `CardEdit`). `client/src/study/gaps.ts` `sentenceParts`
  splits a sentence into text and gaps (a gap: brackets holding at least one character and no other
  bracket), unit-tested in `gaps.test.ts`; `study/GrammarFaces.tsx` uses it on the flashcard.
- Tests: `test/tests/card-editing.ui.test.ts` (helpers `openCard`, `field`, `updated`,
  `notifications`, `startStudying`, `createSentenceCard`, …), `test/db.ts` (`createSource`,
  `createCard`, `getCard`), and in `card-study.ui.test.ts` `createGrammarCard` and the flashcard
  locators for gaps (`img` "Gap") and labels (`group` by term).

## Goals / Non-Goals

**Goals:** every scenario of the change's `card-editing` delta; existing tests keep passing.

**Non-Goals:** editing the grammar topic; pictures of grammar sentences (none shown); recording or
choosing a speaker gender (F73) - this change only drops it when the German sentence changes.

## Decisions

### Data model

- No schema change and no migration. Saving rewrites only `cards.data`, so source, readiness,
  schedule and history stay.
- **Grammar card save**: the *shown sentence* is the first chosen example, else the first - the same
  rule as sentence cards. Saving writes `examples` as a one-element array holding that example with
  `de` replaced, `translation` replaced by `{ "hu"? }` (blank left out, so any other translation
  goes), `isSelected: true`, its other keys kept, and `speakerGender` removed when `de` changed.
  `hint` is set (trimmed) or removed when blank; `grammarTopic` and every other key stay. Reason:
  identical sentence rules to sentence cards, plus one optional key.

### API

- `GET /api/card?sourceId&id` (`ReadDecks`, unchanged route) - the grammar variant gains fields:
  `{ "type": "GRAMMAR", "id", "sourceId", "sentence": { "de", "translation": { "hu"? } },
  "hint"? }` - the shown sentence; a stored grammar card without any example → `500` (the import
  never stores one). Reason: exactly what the editor shows; the `PUT` body has the same shape.
- `PUT /api/card?sourceId&id` (`CreateDeck`, unchanged route) - `CardEdit` gains
  `{ "type": "GRAMMAR", "de", "translation": { "hu"? }, "hint"? }` (`deny_unknown_fields`,
  `try_from`): `400` for a blank `de`; `hint` trimmed, blank → none; blank `hu` → none. Other
  status codes as today (`400` for another kind, `404`, `204`). Reason: one route saves every kind.

### Server modules

- `server/src/cards/edit.rs`:
  - `CardDetails::Grammar` gains `sentence: GrammarSentenceDetails` (`de`, `translation`
    with only `hu`) and `hint: Option<String>`, built from a `StoredGrammarCard` (`examples`,
    `hint`). The "first chosen, else first" pick moves into one `fn shown_example(Vec<StoredExample>)
    -> Result<StoredExample, ContentError>` used by both sentence and grammar cards.
  - `CardEdit::Grammar(GrammarEdit)` with `GrammarEditInput` (`de`, `translation: { hu? }`,
    `hint?`) and `TryFrom`.
  - `apply_sentence_edit`'s example rewrite becomes `fn edit_shown_sentence(data: &mut Map, de,
    translation) -> Result<(), EditError>`, shared by `apply_sentence_edit` and the new
    `apply_grammar_edit` (which also sets or removes `hint`). `apply_edit` maps `Grammar` to
    `CardType::Grammar`. Reason: one place for the one-sentence, chosen and speaker-gender rules.
  - Table-driven `#[cfg(test)]` cases: grammar details (chosen sentence, no `en`/`ch`, hint present
    and absent, no example unreadable); grammar edit (gaps and translation saved, `grammarTopic` and
    unknown keys kept, made chosen, other examples and translations dropped, hint set, trimmed and
    removed, `speakerGender` kept when `de` unchanged and removed when changed); invalid grammar
    bodies (blank `de`, unknown field) refused; the "grammar edit refused" case of
    `refuses_an_edit_of_another_kind_of_card` changes to a grammar edit of a sentence card.

### Client

- `cards/api.ts`: `EditableGrammarCard` (`type: "GRAMMAR"`, `sentence: { de, translation:
  { hu? } }`, `hint?`) replaces the bare grammar member of `EditableCard`; `GrammarEdit` (`type:
  "GRAMMAR"`, `de`, `translation: { hu? }`, `hint?`) joins `CardEdit`.
- `study/gaps.ts` gains pure functions next to `sentenceParts`, so the page and the flashcard read
  gaps by one rule, unit-tested in `gaps.test.ts`:
  - `gapWords(sentence): string[]` - the gaps' words in order.
  - `withoutGap(sentence, index): string` - the sentence with the brackets of gap `index` removed
    (parts re-joined, other gaps bracketed again, so the rest stays as written).
  - `withGap(sentence, start, end): string` - the selection `[start, end)` with the spaces at its
    edges left outside, bracketed; the sentence unchanged when the selection is empty, only spaces,
    or holds `[` or `]`.
  - `gapPreview(sentence): string` - each gap replaced by one `_` per character (code point) of its
    words, the rest as written.
- `fields.tsx` `TextField` passes a `ref` through to its `Input` / `Textarea` (React 19 ref prop),
  so the grammar editor can read the German field's selection.
- `cards/GrammarEditor.tsx` (new), on `useCardEditor` like `SentenceEditor`: `CardHeader`
  ("Grammar"), then in one column: `TextField multiline` "German Sentence" / "German sentence"
  (with a ref), "Hungarian Translation" / "Hungarian translation" (multiline), "Hint (German)" /
  "Hint in German" (single line); a `Button` "Add Gap from Selection" that applies `withGap` with the
  field's `selectionStart` / `selectionEnd` (the selection survives the field losing focus) and
  changes nothing when the result equals the sentence; `Section` "Gaps": a `<ul>` with one `<li
  aria-label="Gap: <words>">` per `gapWords` entry showing the words and a `Button` "Remove gap"
  (`withoutGap`), or, without gaps, the paragraph 'Select text in the sentence above and click "Add
  Gap from Selection" to create gaps.'; `Section` "Preview (with gaps)" with a `<p lang="de">` of
  `gapPreview(de)` (`break-words`). `canSave`: the German sentence is not blank. `toEdit` sends
  `de`, `translation` and `hint` as typed (the server trims the hint).
- `EditCardPage.tsx` renders `GrammarEditor` for `GRAMMAR`, keyed by card id; the bare-heading
  branch goes.
- Layout: single column, fields `w-full min-w-0`, gap list items wrap, so a phone never scrolls
  sideways.

### External services

None. Studying after saving uses the real study routes.

### Tests

- `test/tests/card-editing.ui.test.ts` gains `grammarA1` and `createGrammarCard({ id, german,
  hungarian?, chosen = true, hint?, grammarTopic?, speakerGender?, ...card })` over `createCard`
  (the stored shape above), `storedGrammarCard(id)` over `getCard(id).data`, and locators
  `gapItems` (`listitem` named `/^Gap: /`), `gapItem(words)` (`listitem` "Gap: <words>"),
  `grammarPreview` (the paragraph in the region "Preview (with gaps)") and `noGapsText`.
- Selecting words: a helper `selectText(field, words)` that focuses the textarea and sets
  `selectionStart`/`selectionEnd` to the first occurrence of `words` (`locator.evaluate`), and
  `placeCursorAfter(field, words)` for an empty selection.
- Studying after saving reuses `startStudying(page, "grammar-a1")` and the flashcard's `img` "Gap"
  and `group` "Hint" locators, as `card-study.ui.test.ts` does.

## Scenario coverage

All tests are in `test/tests/card-editing.ui.test.ts` (ui), run against the test pod. Utilities
are also unit-tested in `client/src/study/gaps.test.ts` and `server/src/cards/edit.rs`; those prove
no scenario on their own.

| Requirement | Scenario | Test title |
| --- | --- | --- |
| Fields of a grammar card | Grammar card editing shows the complete sentence and its gaps | "shows a grammar card's sentence with its gaps, translation and preview" |
| Fields of a grammar card | Grammar card editing displays the existing hint | "shows a grammar card's hint" |
| Fields of a grammar card | A grammar card without a hint shows an empty hint field | "a grammar card without a hint shows an empty hint field" |
| Gaps of a grammar card | Grammar card editing allows removing gaps | "removes a gap, keeping its words, before saving" |
| Gaps of a grammar card | Removing one of several gaps keeps the others | "removing one of several gaps keeps the others" |
| Gaps of a grammar card | The gaps follow the typed sentence | "the gaps list follows the typed sentence" |
| Adding a gap from a selection | Grammar card editing allows adding gaps from selection | "adds a gap from the selected words" |
| Adding a gap from a selection | Adding a gap without a selection does nothing | "adding a gap without a selection does nothing" |
| Adding a gap from a selection | A selection of only spaces or with a bracket is not turned into a gap | "a selection of only spaces or with a bracket is not turned into a gap" |
| Preview of a grammar sentence | The preview follows the typed sentence | "the grammar preview follows the typed sentence before saving" |
| Preview of a grammar sentence | Empty brackets are shown as written | "empty brackets are shown as written and are no gap" |
| Saving a grammar card | Grammar card editing saves gaps | "saves a grammar card's new gap and translation" |
| Saving a grammar card | Grammar card editing saves an edited hint | "saves a grammar card's edited hint" |
| Saving a grammar card | Grammar card editing allows adding a hint to a card without one | "adds a hint to a grammar card without one" |
| Saving a grammar card | The hint is saved without surrounding spaces, and an empty hint is removed | "saves the hint trimmed and removes an empty one" |
| Saving a grammar card | Saving keeps the grammar topic and the learning progress | "saving a grammar card keeps its topic and learning progress" |
| Saving a grammar card | Saving makes the grammar sentence the chosen one | "saving makes the grammar sentence the one studied" |
| A grammar card keeps its German sentence | Emptying the German sentence keeps the last version that had one | "emptying a grammar card's German sentence saves the last version that had one" |
| Saving with Update | Card edits stored locally until save | "changes are saved only on Update" (exists) |
| Saving with Update | Leaving without Update discards the changes | "leaving without Update discards the changes" (exists) |
| Saving with Update | Saving keeps the learning progress | "saving keeps the learning progress" (exists) |
| Saving with Update | Saving a simple card keeps the learning progress | "saving a simple card keeps the learning progress" (exists) |
| Saving with Update | The studied card shows the saved content | "the studied flashcard shows the saved translation" (exists) |
| Saving with Update | Leaving a grammar card without Update discards the changes | "leaving a grammar card without Update discards the new gap" |
| Speaker of a sentence | Changing the German sentence | "changing the German sentence drops its speaker gender" (exists) |
| Speaker of a sentence | Unchanged German sentence keeps its speaker | "an unchanged German sentence keeps its speaker gender" (exists) |
| Speaker of a sentence | A grammar sentence keeps its speaker until its German sentence changes | "a grammar sentence keeps its speaker until a gap is added" |

The new `PUT` variant needs no new `api` test: the role check is per route and already covered
("refuses to change a card without permission to create decks").

## Open questions

- **Which sentence a grammar card shows when several are stored or none is chosen**: the first
  chosen one, else the first (as for sentence cards); saving keeps only that one, chosen.
- **A grammar card without any sentence**: cannot be imported; treated as unreadable (`500`).
- **Spaces at the edges of a selection**: left outside the new gap, so selecting "trinkt " gives
  "[trinkt] "; a selection of only spaces adds nothing.
- **A selection inside an existing gap** (no bracket selected): bracketed as the requirement says;
  the gaps then follow the gap rule (innermost brackets holding no other bracket). Not otherwise
  prevented.
- **"Add Gap from Selection" that changes nothing** dispatches no change, so it neither moves the
  saveable version nor counts as a change for "Update again".
- **Blank Hungarian translation**: left out of the stored translation ("an empty translation removes
  it"); otherwise saved exactly as typed, untrimmed, like the German sentence.
- **Blank vs empty German sentence**: whitespace only counts as empty (as for sentence cards); the
  server also refuses it (`400`) as a guard.
- **Other translations of a grammar sentence** (any English or Swiss German one stored): removed on
  save ("with no other translation").
- **Underscore count**: one per Unicode code point of the gap's words, spaces included ("sehr
  schnell" → 12).
