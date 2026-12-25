# Design

## Context

The change makes sentence cards and simple cards editable on the Edit Card page, adds a live
Markdown preview for simple cards, and makes a second "Update" without changes a no-op
(`card-editing` delta). Grammar cards stay heading-only (F17); adding pictures is F53.

What exists on `rewrite` (F01-F15):

- `cards` table (`db` skill `schema.sql`): content in `data` (JSONB) by `type` (`SIMPLE`,
  `VOCABULARY`, `SPEECH`, `GRAMMAR`); readiness and the FSRS schedule in their own columns.
- Stored `data` of the two kinds edited here (written by `server/src/cards/store.rs` `card_data`,
  read by `server/src/study/store.rs`):
  - sentence (`SPEECH`): `{ "examples": [{ "de", "translation": { "hu"?, "en"?, "ch"? },
    "isSelected"?, "images": [{ "id", "isFavorite"? }]? }] }` - the import writes exactly one
    example, not chosen; studying shows the first chosen one (`study::chosen_example`).
  - simple (`SIMPLE`): `{ "frontText", "backText", "topic"?, "category"? }`.
- Server `server/src/cards/edit.rs`: `CardDetails` (the `GET /api/card` union; `SIMPLE`, `SPEECH`,
  `GRAMMAR` carry only `id` and `sourceId` so far), `VocabularyEdit` (the `PUT /api/card` body,
  vocabulary only) and the pure, unit-tested `apply_vocabulary_edit` that merges an edit into the
  stored JSON, keeping every key it does not edit. `cards/mod.rs` `update` refuses any card that is
  not vocabulary with `400`.
- Client `client/src/cards/`: `EditCardPage.tsx` (picks the editor by `type`; other kinds get only
  `CardHeader`, whose "Update" is disabled without `onUpdate`), `VocabularyEditor.tsx`
  (`TextField`, `Section`, `useReducer` over `vocabulary-edit.ts`, whose state `{ draft, saveable }`
  keeps the last version with a German word), `api.ts` (`useCard`, `useUpdateCard` typed for
  vocabulary only, `EditableCard` union). `components/example-pictures.tsx` shows pictures by id,
  named by a sentence. `study/Markdown.tsx` formats a simple card's texts on the flashcard
  (`card-study` "Formatted card text"). shadcn `textarea` is installed.
- Tests: `test/tests/card-editing.ui.test.ts` (vocabulary helpers and scenarios), `test/db.ts`
  (`createSource`, `createCard`, `getCard`, `createExampleImage`), `test/pictures.ts`
  (`greenPicture`, `yellowPicture`, …), `test/app.ts` (`pictureColor`), and in
  `card-study.ui.test.ts` the way a study session is started for a sentence source.

## Goals / Non-Goals

**Goals:** every scenario of the change's `card-editing` delta; existing tests keep passing.

**Non-Goals:** editing grammar cards (F17); adding, generating or favouriting pictures (F53);
recording or choosing a speaker gender (F73) - this change only drops it when the German sentence
changes; editing a Swiss German translation of a sentence.

## Decisions

### Data model

- No schema change and no migration. Saving rewrites only `cards.data`, so source, readiness,
  schedule and history stay (as for vocabulary cards).
- Saves merge into the stored JSON, as `apply_vocabulary_edit` does: every key this page does not
  edit survives. Reason: the sentence's pictures (with `isFavorite`) and the card's recorded audio
  stay whatever keys hold them.
- **Sentence card**: the *shown sentence* is the first chosen example, else the first example.
  Saving writes `examples` as a one-element array holding that example with: `de` replaced,
  `translation` replaced by `{ "hu"?, "en"? }` (blank ones left out, so `ch` is removed),
  `isSelected: true`, its other keys (`images`, …) kept; when `de` changed, its speaker gender
  `speakerGender` key is removed. Other examples are dropped ("a sentence card holds one sentence").
  Reason: one rule makes the sentence the studied one, removes Swiss German and keeps pictures.
- **Speaker gender** is the example key `speakerGender` (`"MALE"` / `"FEMALE"`); nothing writes it
  yet (F73 will), tests arrange it. Reason: it belongs to the sentence it is spoken for.
- **Simple card**: `frontText` and `backText` replaced as sent; `topic` and `category` trimmed and
  set, or removed when blank; other keys kept.

### API

- `GET /api/card?sourceId&id` (`ReadDecks`, unchanged route) - two variants gain fields:
  - `{ "type": "SPEECH", "id", "sourceId", "sentence": { "de", "translation": { "hu"?, "en"? },
    "pictureIds": [] } }` - the shown sentence; `pictureIds` are all its pictures, favourite or
    not; `ch` is never sent. A stored sentence card without any example is unreadable → `500`.
  - `{ "type": "SIMPLE", "id", "sourceId", "frontText", "backText", "topic"?, "category"? }`.
  - Reason: exactly what each editor shows; the `PUT` body is the same shape minus `pictureIds`.
- `PUT /api/card?sourceId&id` (`CreateDeck`, unchanged route) - the body becomes a `type`-tagged
  union `CardEdit` (`deny_unknown_fields`, each variant validated with `try_from`):
  - `VOCABULARY` - as today.
  - `{ "type": "SPEECH", "de", "translation": { "hu"?, "en"? } }` - `400` for a blank `de`.
  - `{ "type": "SIMPLE", "frontText", "backText", "topic"?, "category"? }` - `400` for a blank
    `frontText` or `backText`.
  - `400` when the edit's type is not the stored card's type (grammar cards included); `404` for
    a card the source does not hold; `204` on success.
  - Reason: one route saves every kind; the server re-checks what the page guarantees.

### Server modules

- `server/src/cards/edit.rs`:
  - `CardDetails::Speech` gains `sentence: SentenceDetails`, `CardDetails::Simple` gains
    `#[serde(flatten)] content: SimpleDetails`, each built from its stored shape.
  - `CardEdit` enum (`Vocabulary(VocabularyEdit)`, `Speech(SentenceEdit)`, `Simple(SimpleEdit)`)
    replaces the `VocabularyEdit` request type at the handler.
  - `pub fn apply_edit(card_type: &str, stored: Value, edit: &CardEdit) -> Result<Value,
    EditError>` dispatches to `apply_vocabulary_edit`, `apply_sentence_edit` and
    `apply_simple_edit` (all pure) and returns `EditError::OtherKind` when the types differ. Reason:
    the handler stays one transaction (`find_for_update`, `apply_edit`, `replace_data`) and the
    rules live in one tested module.
  - Table-driven `#[cfg(test)]` cases: sentence - pictures and unknown keys kept, `ch` removed,
    made chosen, other examples dropped, `speakerGender` kept when `de` is unchanged and removed
    when changed, first chosen example used over the first; simple - topic and category trimmed or
    removed, unknown keys kept; mismatched kind refused; blank required texts refused.
- `server/src/cards/mod.rs` `update`: takes `Json<edit::CardEdit>`, maps `EditError::OtherKind` and
  `ExampleCount` to `400`.

### Client

- `cards/api.ts`: `EditableSentenceCard` (`type: "SPEECH"`, `sentence: { de, translation:
  { hu?, en? }, pictureIds }`), `EditableSimpleCard` (`type: "SIMPLE"`, `frontText`, `backText`,
  `topic?`, `category?`), added to `EditableCard`. `useUpdateCard` takes `CardEdit`, the `PUT` body
  union (each editor builds its own); otherwise unchanged.
- `cards/edit-state.ts` (new, generic, pure): `EditState<T> = { draft: T; saveable: T; saved?: T }`;
  `startEditing(card)` (nothing saved yet, so the first "Update" always saves);
  `change(state, draft, canSave)` - `saveable` becomes a new value following the draft only while
  `canSave(draft)`; `markSaved(state, card)`; `needsSaving(state)` = `saveable !== saved`
  (identity, so changing a field back still counts as a change, as the scenario needs). Reason:
  the "keeps its German word / its front and back" and "Update again" rules are the same for every
  kind; `vocabulary-edit.ts` reuses it instead of its own `{ draft, saveable }`.
- `cards/useCardEditor.ts` (new hook): `useCardEditor(card, canSave, toEdit)` → `{ draft, change,
  headerProps }`, wrapping `useReducer` over `edit-state` and `useUpdateCard`; `onUpdate` sends
  `toEdit(saveable)`; task 3.1 adds `saved`, `markSaved` (on success, with the version sent) and the
  `needsSaving` check before sending. `VocabularyEditor` keeps its action reducer and uses `edit-state` directly the same way.
- `cards/SentenceEditor.tsx` (new): `CardHeader` ("Sentence"), then three `Textarea` fields in
  one column - labels "German Sentence", "Hungarian Translation", "English Translation", names
  (`aria-label`) "German sentence", "Hungarian translation", "English translation" - then
  `ExamplePictures` with `sentence.pictureIds`, named by the current German field. `canSave`: the
  German sentence is not blank.
- `cards/SimpleEditor.tsx` (new): `CardHeader` ("Simple"), then "Category" and "Topic" `Input`s
  (label and name the same), "Front (Markdown)" / "Front text" and "Back (Markdown)" / "Back text"
  `Textarea`s, then a `Section` "Preview": `<section aria-label="Front preview">` with `Markdown`
  of the front field, a `Separator`, and `<section aria-label="Back preview">` with the back.
  `canSave`: front and back not blank. Topic and category are sent as typed (the server trims).
- `TextField` and `Section` move from `VocabularyEditor.tsx` to `cards/fields.tsx`, `TextField`
  gaining `multiline` (renders `Textarea`). Reason: second and third users.
- `study/Markdown.tsx` moves to `components/markdown.tsx`, imported by `Flashcard.tsx` and
  `SimpleEditor.tsx`. Reason: the preview formats exactly as the flashcard (one place).
- `EditCardPage.tsx` renders `SentenceEditor` for `SPEECH` and `SimpleEditor` for `SIMPLE`, keyed by
  card id; grammar keeps the bare `CardHeader`.
- Layout: single column, inputs and textareas `w-full min-w-0`, pictures `max-w-md`, preview
  `overflow-x-auto` for code blocks; a phone never scrolls sideways.

### External services

None. Sentence-card study after saving uses the real study routes.

### Tests

- `test/tests/card-editing.ui.test.ts` gains `speechA1`/`ckadPrep`-style source constants and
  helpers `createSentenceCard({ id, german, hungarian?, english?, swissGerman?, chosen?,
  speakerGender?, pictures?: { id, favourite }[] , ... })` and `createSimpleCard({ id, frontText,
  backText, topic?, category?, ... })` over `createCard`; assertions about stored content read
  `getCard(id).data`.
- Starting a study session follows `card-study.ui.test.ts` (open `/sources/speech-a1/study`).

## Scenario coverage

All tests are in `test/tests/card-editing.ui.test.ts` (ui), run against the test pod.

| Requirement | Scenario | Test title |
| --- | --- | --- |
| Sentence and translations of a sentence card | Sentence card editing page shows the sentence and its translations | "shows a sentence card's sentence, translations and picture" |
| Sentence and translations of a sentence card | A sentence without an English translation | "a sentence without an English translation shows an empty field" |
| Pictures of a sentence card | Every picture of the sentence is shown | "shows every picture of the sentence, favourite or not" |
| Saving a sentence card | Saving changed translations of a sentence card | "saves a sentence card's changed translations and keeps its picture" |
| Saving a sentence card | Saving makes the sentence the chosen one | "saving makes the sentence the one studied" |
| Saving a sentence card | Saving removes the Swiss German translation of the sentence | "saving a sentence card removes its Swiss German translation" |
| Speaker of a sentence | Changing the German sentence | "changing the German sentence drops its speaker gender" |
| Speaker of a sentence | Unchanged German sentence keeps its speaker | "an unchanged German sentence keeps its speaker gender" |
| A sentence card keeps its German sentence | Emptying the German sentence keeps the last version that had one | "emptying the German sentence saves the last version that had one" |
| Fields of a simple card | Editing a simple card | "edits a simple card's back, topic and category and clears them" |
| Fields of a simple card | A simple card without category and topic | "a simple card without category and topic shows empty fields" |
| Live preview of a simple card | The preview follows the typed text | "the back preview follows the typed Markdown before saving" |
| Live preview of a simple card | Bold text in the front preview | "the front preview shows bold text" |
| Saving a simple card | Category and topic are saved without surrounding spaces | "saves topic and category without surrounding spaces" |
| A simple card keeps its front and back | Emptying the back keeps the last version that had both | "emptying the back saves the last version that had both" |
| Update again after a save | Update again without a change saves nothing | "Update again without a change saves nothing" |
| Saving with Update | Card edits stored locally until save | "changes are saved only on Update" (exists) |
| Saving with Update | Leaving without Update discards the changes | "leaving without Update discards the changes" (exists) |
| Saving with Update | Saving keeps the learning progress | "saving keeps the learning progress" (exists) |
| Saving with Update | Saving a simple card keeps the learning progress | "saving a simple card keeps the learning progress" |
| Saving with Update | The studied card shows the saved content | "the studied flashcard shows the saved translation" (exists) |

Server unit tests in `cards/edit.rs` pin down the merge rules; they prove no scenario on their own.
The new `PUT` variants need no new `api` test: the role check is per route and already covered
("refuses to change a card without permission to create decks").

## Open questions

- **Which sentence a sentence card shows when several are stored or none is chosen**: the first
  chosen one, else the first; saving keeps only that one, chosen.
- **A sentence card without any sentence**: cannot be imported; treated as unreadable (`500`).
- **Where the speaker gender lives**: the example key `speakerGender`, removed when the saved German
  sentence differs from the stored one (exact comparison, as typed).
- **Blank vs empty**: whitespace-only German sentence, front or back counts as empty (as the import
  treats them); the server also refuses them (`400`) as a guard. Front and back are otherwise saved
  exactly as typed, untrimmed.
- **Blank Hungarian or English translation of a sentence**: left out of the stored translation, as
  for vocabulary cards.
- **"Update again" for vocabulary cards**: the requirement is written for the page as a whole, so it
  applies to every editable kind, vocabulary included. A failed save does not count as a save, so
  "Update" retries it.
- **Preview of an empty field**: renders nothing inside its named region.
- **Grammar cards**: still heading only, "Update" disabled (F17).

## Risks / Trade-offs

- Dropping the other stored sentences of a sentence card is irreversible; the spec asks for it and
  the import never stores more than one.
- `speakerGender` is chosen before the feature that writes it (F73); that change must use this key.
