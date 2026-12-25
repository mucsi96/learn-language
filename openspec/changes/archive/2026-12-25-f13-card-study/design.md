# Design

## Context

The `card-study` delta (see proposal.md - Why) gives sentence cards (card type Speech) their own
faces while studying: the chosen sentence's favourite pictures with its Hungarian sentence below on
the front, and the same pictures with the German sentence on the back. Parts a card lacks are left
out; revealing, grading, skipping, the study keys and the session order stay as they are.

What exists on `rewrite` (F06-F12):

- Server `server/src/study/store.rs`: `next_card` selects `cards.type_` and `cards.data` and decodes
  `data` into `CardContent::Simple(SimpleTexts)` or `CardContent::Vocabulary(VocabularyData)`; any
  other type (a ready sentence card today) is `NextCardError::UnsupportedType`, a 500.
  `StoredExample { de, translation: { hu }, is_selected, images: [StoredImage { id, is_favorite }] }`
  already decodes the stored example shape.
- Server `server/src/study/mod.rs`: `StudyCard` is a `type`-tagged union (`SIMPLE`, `VOCABULARY`);
  the vocabulary conversion picks the first chosen example as a `StudyExample { german, hungarian?,
  pictureIds }` holding only favourite picture ids.
- Server `server/src/cards/store.rs` stores a sentence card's `data` (JSONB) as
  `{ "examples": [{ "de", "translation": { "hu"?, "en"?, "ch"? } }] }`; a JSON import never marks
  the example chosen.
- Server `server/src/images/`: `GET /api/images/{id}` serves a stored picture (`example_images`).
- Client `client/src/study/`: `api.ts` (`StudyCard` union), `Flashcard.tsx` (the clickable
  `section` named "Flashcard", dispatching by `card.type`), `VocabularyFaces.tsx` and
  `ExamplePictures.tsx` (one `img` per picture id, named by the given text, with a placeholder until
  loaded). `StudyPage.tsx` owns revealing, grading, skipping and the keys for any `StudyCard`.
- Tests: `test/tests/card-study.ui.test.ts` has `startStudying`, the `flashcard`, `correctButton`,
  `incorrectButton` and `gradingButtons` locators, `createVocabularyCard`, `createPictures` with
  `greenPictureId`/`yellowPictureId`, and `pictureColor` (`test/app.ts`); `test/db.ts` has
  `createSource`, `createCard`, `getCard`, `getReviewLogs` and `createExampleImage`.

## Goals / Non-Goals

**Goals:** every scenario of the change's `card-study` delta, with every existing study test still
passing.

**Non-Goals:** choosing a sentence or making pictures (later items); the queue dots (F26); reading
sentences aloud; grammar faces and card sizes (F14).

## Decisions

### Stored sentence data (JSONB `cards.data`)

The shape written by the JSON import is kept and read with the same optional keys vocabulary
examples use:

```json
{
  "examples": [
    { "de": "Guten Morgen, wie geht es Ihnen?",
      "translation": { "hu": "Jó reggelt, hogy van?", "en": "Good morning, how are you?" },
      "isSelected": true,
      "images": [{ "id": "<uuid>", "isFavorite": true }] }
  ]
}
```

- The card's chosen sentence is its first example with `isSelected`; `isSelected`, `isFavorite`
  absent mean false, `images` absent means none.
- Reason: one stored example shape across card types; imported cards stay readable with no data
  migration, and an imported card is "not chosen" exactly as the spec describes.
- No schema change and no migration.

### API

- `GET /api/study/sessions/{id}/next-card` (unchanged route, `readDecks`) gains a third variant:
  - `{ "type": "SPEECH", "id", "example"?: { "german", "hungarian"?, "pictureIds": ["<uuid>"] } }`
  - `example` is the chosen sentence (first with `isSelected`), absent without one; `pictureIds`
    hold only its favourite pictures, in stored order. English and Swiss German translations and
    other examples are never sent.
  - Reason: same payload part as the vocabulary card's `example`, so the client renders both with
    the same types and picture component.
- Pictures keep coming from `GET /api/images/{id}`.

### Server modules

- `server/src/study/store.rs`: `CardContent::Speech(SentenceData)`, where `SentenceData` is
  `{ #[serde(default)] examples: Vec<StoredExample> }`; `next_card` decodes `data` as it for
  `CardType::Speech`. Grammar stays `UnsupportedType` until F14.
- `server/src/study/mod.rs`: `StudyCard::Speech { id, example: Option<StudyExample> }`; the
  "first chosen example with its favourite picture ids" logic moves out of the vocabulary arm into
  one function `chosen_example(Vec<StoredExample>) -> Option<StudyExample>` used by both variants.
  Reason: one rule for which sentence and pictures a card shows (DRY), still a pure conversion.
- Grading, skipping, sessions and scheduling are untouched: they already work on any card id.

### Client

- `client/src/study/api.ts`: export `StudyExample` (`{ german, hungarian?, pictureIds }`), used by
  `VocabularyStudyCard.example` and the new `SpeechStudyCard = { type: "SPEECH", id, example?:
  StudyExample }`; `StudyCard` becomes the three-way union.
- New `client/src/study/SentenceFaces.tsx` (`{ card, revealed }`), top to bottom:
  - `ExamplePictures` with `example.pictureIds`, named by the sentence the face shows; nothing
    without a chosen sentence or without favourite pictures;
  - one `<p className="text-2xl font-medium">` with the sentence as plain text: front
    `example.hungarian`, back `example.german`; omitted when absent.
- `client/src/study/Flashcard.tsx` dispatches `SPEECH` to `SentenceFaces` (a `switch` on
  `card.type`).
- `StudyPage.tsx` is unchanged: revealing by click or keys, grading, skipping and the session order
  already work on any `StudyCard`.

### Tests

- `test/tests/card-study.ui.test.ts`: `speechA1 = { id: "speech-a1", name: "Speech A1",
  languageLevel: "A1", cardTypes: "SPEECH" }` and a `createSentenceCard({ id, german, hungarian?,
  english?, chosen = true, pictures?, ...card })` helper that builds `data` in the stored shape and
  calls `createCard({ type: "SPEECH", readiness: "READY", ... })`. Pictures reuse `createPictures`,
  `greenPictureId`, `yellowPictureId` and `pictureColor`; a picture is found with
  `flashcard(page).getByRole("img", { name, exact: true })`; "not shown" is
  `page.getByText(text, { exact: true })` with count 0; stored state via `getCard` and
  `getReviewLogs`.
- No API test: the payload is only reachable through the study page, and no new route or
  permission is added.

## Scenario coverage

All tests are `ui` tests in `test/tests/card-study.ui.test.ts`.

| Scenario | Test title | Task |
| --- | --- | --- |
| The front shows the Hungarian sentence and its picture | "a sentence card's front shows the Hungarian sentence and its picture" | 1.2 |
| The back shows the German sentence and its picture | "a sentence card's back shows the German sentence and its picture" | 1.2 |
| Hiding the answer shows the Hungarian sentence again | "hiding a sentence card's answer shows the Hungarian sentence again" | 1.2 |
| Only favourite pictures are shown | "a sentence card shows only its favourite pictures" | 1.2 |
| A sentence card without pictures shows only its sentence | "a sentence card without pictures shows only its sentence" | 1.1 |
| A sentence without a Hungarian translation shows no front sentence | "a sentence without a Hungarian translation shows no front sentence" | 1.1 |
| A card whose sentence is not chosen shows no sentence | "a sentence card whose sentence is not chosen shows no sentence" | 1.1 |
| A sentence card is graded until it is learned | "a sentence card is graded until it is learned" | 1.1 |
| A sentence card is revealed and graded with the keyboard | "a sentence card is revealed and graded with the keyboard" | 1.1 |

The "graded until it is learned" scenario arranges its favourite yellow picture in 1.1 already
(the server sends its id); its THENs are about the sentence and the stored schedule, so it passes
before the client shows pictures.

## Risks / Trade-offs

- [A sentence card whose stored `data` does not match the shape fails the next card with 500] →
  only this product writes it; strict decoding finds mistakes early, as for the other types.
- [Grammar cards still fail with 500 when due] → F14 gives them faces; until then only sources the
  learner studies with grammar cards are affected, as today.

## Migration Plan

None: no schema or stored data changes.

## Open Questions

- Several sentences marked chosen: the first marked one is shown (same rule as vocabulary cards).
- A picture's name on the front when the chosen sentence has no Hungarian translation: the spec
  names pictures by the sentence the face shows and the front shows none, so the picture gets an
  empty name (`alt=""`, decorative). The German sentence must not leak onto the front; no scenario
  covers this case.
- The sentence is shown as plain text (not Markdown), as the spec requires "exactly as written".
- No heading: the sentence is the card's only text, so it is a paragraph; tests find it by text.
