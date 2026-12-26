# Tasks

UI tests go in `test/tests/study-layout.ui.test.ts` with the titles from design.md "Scenario
coverage", unless a checkbox names another file. Each checkbox is done when its tests and the existing
suites pass.

## 1. The study page fills the screen

- [x] 1.1 Keep the header in place and everything clear of the device's own areas. Client: `viewport-fit=cover` and the iOS status bar tags in `index.html`; safe-area padding on the shell; on study pages a shell as high as the screen with a scrolling `main`; the start screens and `AllCaughtUp` with their own padding; `Toaster` offsets. The card keeps its fixed height for now. Scenarios: Reading long statistics on a small phone.
- [x] 1.2 Let the flashcard take all the room the controls leave. Client: `StudyLayout` with its fixed control rows, used while loading and studying; `Flashcard` and `LoadingCard` fill their cell, with a ring instead of border and shadow; the grading controls as high as their row (44 px, and 48 px from 768 px); `StudyQueue` within its row's height; `flashcardHeight` removed. Tests: `edges` moved to `app.ts`, `keepScreenAreas`, `createSentenceCard` and `createPictures` moved to `test/cards.ts`. Scenarios: Revealing a card does not change its size; The flashcard's margins on each screen; A phone held sideways with a cutout; Dots do not move when a card is revealed; Grammar card without image keeps the same size as image cards (`card-study.ui.test.ts`).
- [x] 1.3 Line the grading controls up with the card. Client: the row of controls fills its cell on every screen, "Incorrect" and "Correct" share it equally, and "Card actions" ends at the card's right edge. Tests: `createVocabularyCard` and `createGrammarCard` moved to `test/cards.ts`. Scenarios: Controls line up with the card on tablets and desktops; Controls line up with the card on phones; Grading buttons are large enough to tap.

## 2. Cards without pictures

- [x] 2.1 Lay out simple cards over the whole card. Client: the flashcard's padding moves into the faces, long words wrap, and simple cards start at the top left. Tests: `expectPageFillsScreen`. Scenarios: A simple card fits every screen; A long simple card scrolls on a phone; A long front can be read before revealing; The next card starts at its top; A long line of code stays inside the card; Grammar and simple cards use the whole card (the simple card).
- [x] 2.2 Put a grammar card's sentence in the middle of the card. Client: `GrammarFaces` with the topic at the top and the rest centred, gaps no wider than the card. Scenarios: A grammar card fits every screen; A long grammar card scrolls on a phone; Grammar and simple cards use the whole card (the grammar card).

## 3. Cards with pictures

- [x] 3.1 Show a sentence card's picture beside its text, and above it on phones. Client: `ExamplePicture` exported with its box's `className`, `PicturedFace`, and `SentenceFaces` on it. Scenarios: A sentence card fits every screen; A long sentence card scrolls on a phone; A long text scrolls beside its picture; A short text leaves the rest of the card to the picture; A sentence card without pictures; The picture fills the left part of the card (the sentence card); The word and the sentence start near the top (the sentence); and in `card-study.ui.test.ts`: The front shows the Hungarian sentence and its picture; Only favourite pictures are shown; A sentence card without pictures shows only its sentence.
- [x] 3.2 Lay out vocabulary cards the same way. Client: `VocabularyFaces` on `PicturedFace`, the word first and its type label below it. Tests: an 800 by 600 picture in `pictures.ts`. Scenarios: A vocabulary card fits every screen; Vocabulary study fits between the status bar and the home bar; A long vocabulary card scrolls on a phone; Long vocabulary cards keep their picture while scrolling; The picture fills the left part of the card (the vocabulary card); The word and the sentence start near the top (the word).
