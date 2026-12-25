# Tasks

## 1. Studying sentence cards

- [x] 1.1 Sentence faces with the chosen sentence: `study/store.rs` decodes a speech card's `data` into `CardContent::Speech(SentenceData)`; `study/mod.rs` gains `StudyCard::Speech { id, example }` and the shared `chosen_example` function (also used by the vocabulary arm); client `api.ts` exports `StudyExample` and adds `SpeechStudyCard` to the `StudyCard` union; new `SentenceFaces.tsx` shows the Hungarian sentence on the front and the German sentence once revealed, each as plain text and omitted when absent; `Flashcard.tsx` dispatches `SPEECH` to it. Verify: `cargo clippy`/`cargo test`, and these tests in `test/tests/card-study.ui.test.ts` (with the `speechA1` source and a `createSentenceCard` helper) pass along with every existing study test. Scenarios: A sentence card without pictures shows only its sentence; A sentence without a Hungarian translation shows no front sentence; A card whose sentence is not chosen shows no sentence; A sentence card is graded until it is learned; A sentence card is revealed and graded with the keyboard.
- [x] 1.2 Pictures on sentence cards: `SentenceFaces` shows the chosen sentence's favourite pictures above the sentence on both faces with `ExamplePictures`, each named by the sentence the face shows (empty name on a front without a Hungarian sentence). Verify: these tests in `test/tests/card-study.ui.test.ts` pass (colours via `pictureColor`). Scenarios: The front shows the Hungarian sentence and its picture; The back shows the German sentence and its picture; Hiding the answer shows the Hungarian sentence again; Only favourite pictures are shown.

## Workflow follow-up

- Archive the change in its own pull request once every checkbox is merged.
