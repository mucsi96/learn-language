# Design

## Context

The change adds an Edit Card page (`card-editing` specs) and opens it from a row of the Cards
table (`card-management` delta). This change makes only vocabulary cards editable; other kinds get
the page, its heading and "Delete card" (F16 and F17 add their fields).

What exists on `rewrite` (F01-F14):

- `cards` table (`db` skill `schema.sql`): content in `data` (JSONB) by `type`, readiness and the
  FSRS schedule in their own columns. `review_logs.card_id` references `cards(id)` **without**
  `ON DELETE`; `study_session_cards.card_id` has `ON DELETE CASCADE`.
- A vocabulary card's stored `data` (read by `server/src/study/store.rs` `VocabularyData`):
  `{ "word", "wordType"?, "gender"?, "forms": [], "translation": { "hu"?, "en"?, "ch"? },
  "examples": [{ "de", "translation": {…}, "isSelected"?, "images": [{ "id", "isFavorite"? }] }] }`.
  Word types and genders are stored in upper case (`VERB`, `NOUN`, …; `MASCULINE`, …).
- Server `server/src/cards/`: `GET /api/cards` (list), `POST /api/cards` (import),
  `POST /api/cards/complete`; the source identifier travels in the query because it may be empty.
  `auth::{ReadDecks, CreateDeck}` role extractors, `extract::{Query, Json}`, `AppError`.
- Client: `App.tsx` picks the page from the path (`sourceIdIn`); `lib/location.ts` (`navigate`
  with history `state`); `cards/CardsPage.tsx` (table rows, no click behaviour yet) and
  `cards/api.ts`; `study/vocabulary.ts` (`wordTypeNames`, `wordTypeColors`, `genderNames`,
  `genderColors`); `study/ExamplePictures.tsx` (`<img alt={name}>` from `/api/images/{id}`);
  `lib/query-client.ts` reports every failed query or mutation as the toast "An error occurred."
  with the server's reason. shadcn `dialog`, `select`, `radio-group`, `input`, `label`, `field`,
  `button`, `spinner` are installed.
- `client/src/index.css` defines `--word-type-*` colours mixed from the `--bt-*` palette; they do
  not yet follow the hues the spec names (today verb is blue and noun green).
- Tests: `test/db.ts` (`createSource`, `createCard` with `data`, `getCard`, `createReviewLog`,
  `getReviewLogs`, `createExampleImage`), `test/pictures.ts` (green and yellow PNGs),
  `test/app.ts` (`tableData`, `expectNoSidewaysScrolling`, `themeColor`, `pictureColor`),
  `test/auth.ts` (`getReaderAccessToken`, `getAccessTokenWithoutRoles`).

## Goals / Non-Goals

**Goals:** every scenario of the change's `card-editing` and `card-management` specs; existing
tests keep passing.

**Non-Goals:** editing simple, sentence and grammar cards (F16, F17); flagging and editing while
studying (F18); adding, generating or favouriting pictures (F53); adding or removing examples.

## Decisions

### Data model

- No schema change and no migration. Editing rewrites only `cards.data`; every other column
  (source, readiness, schedule, `flagged`) is untouched. Reason: the spec keeps progress and
  readiness, and the JSONB shape already holds everything editable.
- Saving merges the edit into the stored `data` instead of replacing it: `word`, `wordType`,
  `gender`, `forms` and `translation` are replaced; each stored example keeps every key it has
  (notably `images`) and gets the edited `de`, `translation` and `isSelected`. Reason: pictures and
  any stored key this page does not edit survive (persisted-data compatibility).
- Absent or blank translations are left out of `translation` (as the import stores them); forms and
  sentences are saved as typed. `gender` is saved whatever the word type (the spec keeps it when the
  type changes); a cleared choice is left out.
- Deleting removes the card's `review_logs` rows and the card in one transaction;
  `study_session_cards` rows go by their cascade. Reason: `review_log_card_id_fkey` has no
  `ON DELETE`, and the spec deletes the card "for good".

### API

All three routes take the source and card identifiers in the query, like the other card routes
(the source's may be empty), on a singular path so that no card identifier can collide with
`/cards/complete`. The card must belong to that source, else `404`.

- `GET /api/card?sourceId=<source>&id=<card>` (`ReadDecks`) → `200`, a `type`-tagged union:
  - `{ "type": "VOCABULARY", "id", "sourceId", "word", "wordType"?, "gender"?, "forms": [],
    "translation": { "hu"?, "en"?, "ch"? }, "examples": [{ "de", "translation": {…},
    "isSelected": bool, "pictureIds": [] }] }` - `pictureIds` are all the example's pictures.
  - `{ "type": "SIMPLE" | "SPEECH" | "GRAMMAR", "id", "sourceId" }` - F16/F17 add their fields.
  - `404` when the source has no such card; `500` for unreadable stored content.
  - Reason: the page needs every editable field plus the pictures; the shape mirrors what is stored,
    so the edit body below is the same shape minus `pictureIds`.
- `PUT /api/card?sourceId=<source>&id=<card>` (`CreateDeck`), body
  `{ "type": "VOCABULARY", "word", "wordType"?, "gender"?, "forms": [], "translation": {…},
  "examples": [{ "de", "translation": {…}, "isSelected": bool }] }` (`deny_unknown_fields`,
  parsed with `try_from`) → `204`.
  - `400` for a blank `word`, more than one chosen example, a number of examples other than the
    stored one, or a card that is not a vocabulary card; `404` when there is no such card.
  - Reason: one request saves the whole page as shown ("Update" saves everything); `204` because
    the page keeps its own state.
- `DELETE /api/card?sourceId=<source>&id=<card>` (`CreateDeck`) → `204`; `404` when none.
- Wire enums reuse the stored upper-case names (`VERB` … `OTHER`, `MASCULINE` … `NEUTER`), as the
  study API does.

### Server modules

- `server/src/cards/edit.rs` (new): the wire types `CardDetails` (the `GET` union, built from a
  stored row) and `VocabularyEdit` (the `PUT` body, `try_from` input validation), and the pure
  `apply_vocabulary_edit(stored: serde_json::Value, edit: &VocabularyEdit) ->
  Result<serde_json::Value, EditError>` that does the merge above. Its `#[cfg(test)]` unit tests
  (table-driven) cover: pictures and unknown keys kept per example, blank translations dropped,
  chosen example moved, mismatched example count refused. Reason: the merge is the one piece with
  edge cases worth pinning down without the pod; it stays pure.
- `server/src/cards/store.rs`: `find(conn, source_id, id) -> Option<(String /* type */, Value)>`,
  `replace_data(conn, id, data)`, `delete(conn, source_id, id) -> bool` (transaction: review logs,
  then the card). `update` reads and writes inside one `conn.transaction`.
- `server/src/cards/mod.rs`: `.route("/card", get(show).put(update).delete(remove))`; handlers
  extract, call `store`/`edit` and map the result (`DieselError::NotFound`-style `None` → 404,
  `EditError` → 400).
- `WordType` and `Gender` move from `study/mod.rs` into `cards` as `pub(crate)` enums used by both
  modules (Boy Scout: one place for the stored names).

### Client

- Route: `/sources/{sourceId}/cards/{cardId}` (both URI-encoded), parsed in `App.tsx` next to
  `sourceIdIn`, rendering `<EditCardPage key=… sourceId cardId />`. `cards/api.ts` exports
  `cardPagePath(sourceId, cardId)`.
- `cards/api.ts`:
  - `useCard(sourceId, cardId)` - query key `["card", sourceId, cardId]` (outside `["cards", …]`,
    so refreshing a list never refetches a deleted card).
  - `useUpdateCard(sourceId, cardId)` - `PUT`; on success toast "Card updated successfully" and
    invalidate `["card", …]`, `["cards", sourceId]` and `["study"]` (the flashcard shows the new
    content). Failure goes through the global toast; nothing else happens.
  - `useDeleteCard(sourceId, cardId)` - `DELETE`; on success toast "Card deleted successfully",
    remove `["card", …]`, invalidate `["cards", sourceId]`, `["sources", sourceId]` and
    `["study"]`, then go back (below).
  - `EditableCard` types mirror the `GET` union.
- `cards/EditCardPage.tsx`: `<title>` "Edit Card | Learn language"; a `Spinner` named
  "Loading card" while pending; nothing but the title when the query failed (the toast reports it,
  so no "Update"/"Delete card"). Otherwise a header row (`flex flex-wrap items-center`): `h1` with
  the kind's name (`wordTypeNames[wordType]` or "-" for vocabulary; "Simple", "Sentence",
  "Grammar"), then "Delete card" and "Update". For a vocabulary card the body is
  `VocabularyEditor`; "Update" is disabled for other kinds until F16/F17 give them fields.
- `cards/VocabularyEditor.tsx`: mounted once per loaded card (keyed by id), so its local state is
  the page's unsaved changes; leaving the page discards them. Sections:
  - word and translations: four `Input`s with visible labels "German", "Hungarian", "Swiss German",
    "English" and `aria-label`s "German translation", "Hungarian translation",
    "Swiss German translation", "English translation" (the label text is part of each name).
  - "Type" `Select` named "Word type", options in `wordTypeNames` order, each `SelectItem` with its
    `wordTypeColors` class; "Gender" `Select` (masculine/feminine/neuter in `genderColors`) only
    while the type is `NOUN`; gender stays in state when hidden.
  - "Forms" heading, one `Input` named "Form" per form with icon buttons "Insert form below" and
    "Remove form", then "Add form". Forms are kept as `{ key, value }` so inserting keeps React
    identity right.
  - "Examples" heading, a `RadioGroup` named "Chosen example": per example a `fieldset` with a
    `RadioGroupItem` named "Example N", the four inputs (labels "German", "Hungarian",
    "Swiss German", "English"; names "Example in German", "Example in Hungarian",
    "Example in Swiss German", "Example in English") and `ExamplePictures` with the example's
    `pictureIds`, named by the example's current German sentence. No radio is selected when none
    is chosen.
- `cards/vocabulary-edit.ts`: the editor's pure reducer over `{ draft, saveable }`. Every action
  updates `draft`; `saveable` becomes the new draft whenever its German word is not blank, and stays
  as it was otherwise (initially the card as opened). "Update" sends `saveable`, which implements
  "A vocabulary card keeps its German word" exactly. Not unit tested (plain state updates; the e2e
  scenarios cover it).
- `ExamplePictures` moves from `study/` to `components/example-pictures.tsx` (second user).
  `wordTypeNames`/`wordTypeColors`/`gender*` stay in `study/vocabulary.ts` and are imported.
- Delete confirmation: shadcn `Dialog` titled "Confirmation" with "Are you sure you want to delete
  this card?", "No" (closes) and "Yes" (deletes, buttons disabled while pending).
- Going back after deleting: a row click navigates with history state `{ fromCardsPage: true }`;
  after deleting the page calls `history.back()` when that state is present, else
  `navigate(cardsPagePath(sourceId), { replace: true })` (opened by address). Reason: returns to
  exactly the view the learner came from, including the draft view's query.
- Cards table (`CardsPage.tsx`): a non-draft row gets `onClick` → `navigate(cardPagePath(…),
  { state })`, `cursor-pointer`, `tabIndex={0}` and Enter to open it (keyboard access); the ID cell
  and the checkbox cell stop the click's propagation. Draft rows get none of this.
- Layout: one column on phones; translations and each example's inputs in
  `grid gap-3 sm:grid-cols-2`; inputs `w-full min-w-0`; the header wraps, so 390 px never scrolls
  sideways.

### Word type colours

- `client/src/index.css` `--word-type-*` are re-mixed from `--bt-*` tokens (no literal colours) to
  the spec's hues: verb green (`--bt-success-soft`), adjective blue (`--bt-link`), adverb purple,
  pronoun orange, preposition brown, conjunction blue-grey, interjection deep orange, article amber
  (`--bt-warn`), numeral light blue (`--bt-link-hint`), determiner deep purple, noun pink,
  expression teal, other grey (`--bt-text-muted`), each a `color-mix` of palette tokens. Reason:
  one colour per word type for the flashcard label and the editor alike; card-study names no hues,
  so its label simply follows.
- The shared shadcn `SelectItem` (`components/ui/select.tsx`) no longer forces
  `text-accent-foreground` onto its descendants on focus; the item itself still turns
  `text-accent-foreground`. Reason: the highlighted option (the chosen one when the list opens)
  would otherwise lose its word type or gender colour. Plain-text options in every other `Select`
  inherit the item's colour, so they look as before.

### External services

None. The failed save is produced in the UI test by `page.route` on `**/api/card?*` (`PUT` only)
answering `503 { "error": "Service unavailable" }`, as the existing study tests do.

### Tests

- `test/tests/card-editing.ui.test.ts` (new) with helpers `createVocabularyCard({ id, …, data })`
  over `createCard`, locators `field(page, name)`, `updateButton`, `deleteButton`,
  `formFields`; `test/pictures.ts` gains `redPicture` and `bluePicture`; `test/app.ts` gains
  `hueOf(color)` / `saturationOf(color)` for asserting named colours by hue range (green 90-160°,
  pink 300-350°, grey saturation < 15 %) besides equality with the `--word-type-*` theme colour.
- `test/tests/card-editing.api.test.ts` (new) for the role checks no UI can reach.
- `test/tests/cards.ui.test.ts` for the `card-management` row-click scenarios.

## Scenario coverage

| Spec | Scenario | Test (file - title) | Type |
| --- | --- | --- | --- |
| card-editing | Card page title | card-editing.ui - "the Edit Card page opened by its address shows its title" | ui |
| card-editing | The Edit Card page survives a reload | card-editing.ui - "the Edit Card page survives a reload" | ui |
| card-editing | Opening a card that does not exist | card-editing.ui - "opening an unknown card reports an error and offers no buttons" | ui |
| card-editing | A verb's heading | card-editing.ui - "a verb's heading is Ige with Delete card and Update" | ui |
| card-editing | A simple card's heading | card-editing.ui - "a simple card's heading is Simple" | ui |
| card-editing | Card editing page | card-editing.ui - "shows the vocabulary card's word, translations, type, gender, forms and examples" | ui |
| card-editing | The word type choice offers every word type | card-editing.ui - "the word type choice offers every word type in order" | ui |
| card-editing | Word type options are coloured by word type | card-editing.ui - "word type options are coloured by word type" | ui |
| card-editing | Word type editing | card-editing.ui - "changes a verb into a masculine noun" | ui |
| card-editing | Gender is offered only for nouns | card-editing.ui - "offers the gender only for nouns and keeps it" | ui |
| card-editing | Forms list editing - add, insert and remove | card-editing.ui - "adds, inserts and removes forms" | ui |
| card-editing | Choosing a different example and changing translations | card-editing.ui - "chooses another example and changes translations" | ui |
| card-editing | Changing an example sentence | card-editing.ui - "changes an example sentence and its translation" | ui |
| card-editing | Each example shows its own pictures | card-editing.ui - "each example shows its own pictures" | ui |
| card-editing | An example without pictures | card-editing.ui - "an example without pictures shows none" | ui |
| card-editing | A card without a chosen example | card-editing.ui - "chooses an example for a card without one" | ui |
| card-editing | Card edits stored locally until save | card-editing.ui - "changes are saved only on Update" | ui |
| card-editing | Leaving without Update discards the changes | card-editing.ui - "leaving without Update discards the changes" | ui |
| card-editing | Saving keeps the learning progress | card-editing.ui - "saving keeps the learning progress" | ui |
| card-editing | The studied card shows the saved content | card-editing.ui - "the studied flashcard shows the saved translation" | ui |
| card-editing | Saving fails | card-editing.ui - "a failed save keeps the changes on the page" | ui |
| card-editing | Emptying the German word keeps the last version that had one | card-editing.ui - "emptying the German word saves the last version that had one" | ui |
| card-editing | Editing on a phone-sized screen | card-editing.ui - "the Edit Card page fits a phone screen" | ui |
| card-editing | Card deletion | card-editing.ui - "deletes a card after confirmation and returns to the Cards page" | ui |
| card-editing | Declining the confirmation keeps the card | card-editing.ui - "declining the confirmation keeps the card" | ui |
| card-editing | Changing a card requires permission to create decks | card-editing.api - "refuses to change a card without permission to create decks" | api |
| card-editing | Deleting a card requires permission to create decks | card-editing.api - "refuses to delete a card without permission to create decks" | api |
| card-editing | Opening a card requires permission to read decks | card-editing.api - "refuses to read a card without permission to read decks" | api |
| card-management | Draft cards do not navigate on row click | cards.ui - "clicking a draft card's row stays on the Cards page" (exists) | ui |
| card-management | Navigates to card editing on row click | cards.ui - "clicking a card's row opens its Edit Card page" | ui |
| card-management | Clicking the ID cell does not open the card | cards.ui - "clicking a card's ID cell stays on the Cards page" | ui |
| card-management | Going back returns to the Cards page | cards.ui - "going back from the Edit Card page returns to the Cards page" | ui |

Server unit tests (`cards/edit.rs`) cover the merge's edge cases; they prove no scenario on their
own.

## Open questions

- **Address of the page**: `/sources/{sourceId}/cards/{cardId}`, nested under the Cards page it is
  opened from.
- **"Update" on cards whose kind has no fields yet** (simple, sentence, grammar): shown, as the
  heading requirement asks, but disabled until F16/F17 give them fields; "Delete card" works.
- **Blank translations and forms**: a blank translation is stored as absent (the field shows empty,
  as for a missing one); forms are kept exactly as shown, empty ones included ("the fields' values
  in the order shown").
- **Whitespace-only German word** counts as empty for "A vocabulary card keeps its German word";
  the server also refuses a blank word (`400`) as a guard.
- **Pictures' description** uses the example's German sentence as currently typed.
- **Delete when opened by address**: there is no Cards page to go back to in the history, so the
  page replaces itself with the source's Cards page.
- **Gender of a non-noun**: stored as chosen even while hidden, per "keep the card's gender".
- **Word type colours**: the spec names hues, not values; they are mixed from the DESIGN.md palette
  and the flashcard's word type label follows them (card-study names no hues).
- **Number of examples** cannot change on this page, so the server refuses an edit whose example
  count differs from the stored one.

## Risks / Trade-offs

- Merging into stored JSON instead of replacing it keeps unknown keys forever; acceptable, since
  only this product writes `data`.
- Recolouring `--word-type-*` changes the flashcard label colours too; no card-study scenario
  asserts a hue, so no test changes.
