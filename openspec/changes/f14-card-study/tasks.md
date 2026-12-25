# Tasks

## 1. Studying grammar cards

- [x] 1.1 Grammar faces with the gapped sentence and its Hungarian translation: `study/store.rs` decodes a grammar card's `data` into `CardContent::Grammar(GrammarData)`; `study/mod.rs` gains `StudyCard::Grammar { id, example, grammarTopic?, hint? }` (topic and hint sent, shown in 1.2); client `api.ts` adds `GrammarStudyCard` to the `StudyCard` union; new `gaps.ts` (`sentenceParts`) with its table-driven `gaps.test.ts`; new `GrammarFaces.tsx` shows the "Hungarian translation" (a `dd` named by its `dt`) above the sentence, each gap a textless `img` named "Gap" on the front and a `mark` with its words once revealed, both omitted without a chosen sentence; `Flashcard.tsx` dispatches `GRAMMAR` to it. Verify: `cargo clippy`/`cargo test`, `npm test` in `client/`, and these tests in `test/tests/card-study.ui.test.ts` (with the `grammarA1` source and a `createGrammarCard` helper) pass along with every existing study test. Scenarios: Several gaps in one sentence; A sentence without gaps is shown whole on both faces; Grammar card study shows sentence with gaps on front, full sentence on reveal; Hiding the answer shows the gaps again; Grammar card shows Hungarian translation above the sentence on both sides; A sentence without a Hungarian translation shows only the sentence; Grammar card grading functionality; A grammar card is revealed and graded with the keyboard.
- [ ] 1.2 Hint and grammar topic on grammar cards: `GrammarFaces` shows the "Grammar topic" (a label at the top, cut short on one line) and the "Hint" (above the translation) on both faces, each a `dd` named by its `dt`, and nothing for a part the card lacks. Verify: these tests in `test/tests/card-study.ui.test.ts` pass. Scenarios: Grammar card study shows German hint on front when present; Grammar card study omits hint element when card has no hint; Grammar card shows hint above the sentence; Grammar card shows grammar topic name on both sides; Grammar card without grammar topic shows no topic; A card whose sentence is not chosen shows no sentence.

## 2. Flashcard size

- [ ] 2.1 One flashcard size: `Flashcard.tsx` takes a fixed height (`h-[28rem]`, exported as `flashcardHeight`) with content scrolling inside (`overflow-y-auto`) instead of `min-h-48`, and `StudyPage.tsx`'s `LoadingCard` uses the same height. Verify: this test in `test/tests/card-study.ui.test.ts` passes along with every existing study test; screenshots of a grammar, a sentence and a vocabulary card at desktop and phone size. Scenarios: Grammar card without image keeps the same size as image cards.

## Workflow follow-up

- Archive the change in its own pull request once every checkbox is merged.
