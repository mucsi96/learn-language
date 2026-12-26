# Design

## Context

See `proposal.md` for the motivation and `specs/card-study/spec.md` for the behavior. What exists:

- `client/src/App.tsx`: the shell, a `min-h-svh` column of the header and a centred, padded `main`
  (`max-w-7xl p-6`). Every page scrolls the document, header included.
- `client/src/study/StudyPage.tsx`: a `max-w-2xl` column with the start screen, `LoadingCard`, or
  `StudySession`: a grid of the card, the grading buttons (rendered only once revealed) and
  `StudyQueue`. `StudyTurn` is keyed by the card and unmounted while the next card is fetched.
- `client/src/study/Flashcard.tsx`: a bordered, padded section with the fixed height
  `flashcardHeight`, which scrolls. Its faces come from `SimpleFaces`, `VocabularyFaces`,
  `SentenceFaces` and `GrammarFaces`.
- `client/src/components/example-pictures.tsx`: square pictures in a grid, each with a placeholder
  while loading. The card editors use it too.
- `index.html` has a plain viewport, so nothing knows about the device's own areas.

The layout below was tried as a static page in Chromium at every screen size of the specs, with short
and long texts and with safe areas: all measures of the specs come out as asked.

## Goals / Non-Goals

**Goals:** one CSS layout for all card types, whose fixed rows keep everything in place; no measuring
in JavaScript.

**Non-Goals:** the layout of pages other than the study page, apart from staying clear of the
device's own areas; what the cards show; session, grading and scheduling.

## Decisions

### API, data model, external services

- None change. Reason: this is layout only, so the server, the database and the test pod's mocks stay
  as they are.

### Shell (`client/index.html`, `client/src/App.tsx`)

- **`viewport-fit=cover`** in the viewport meta tag, and the shell's `div` padded on all four sides
  with `env(safe-area-inset-*)`. Reason: one place keeps the header, the card and the controls clear
  of the device's areas, and all margins inside are then measured from the free part of the screen.
  Every page gets this, because the viewport setting applies to the whole app.
- **`apple-mobile-web-app-capable` = `yes` and `apple-mobile-web-app-status-bar-style` = `black`**.
  Reason: iOS then puts its status bar above the app, white on black, never over it.
- **The study page's shell is exactly as high as the screen**: `h-dvh`, with `main` as
  `relative min-h-0 flex-1 overflow-y-auto` and without the other pages' width and padding. All other
  pages keep `min-h-svh` and scroll the document. `App` already knows whether it shows a study page
  (`studyPageOf`). Reason: the header stays by construction, not by `sticky`, and `dvh` follows a
  phone browser's own bars.
- **Every scrolling element is `relative`**. Reason: visually hidden texts (`sr-only`) are absolutely
  positioned, and without a positioned scroller around them they would make the page itself higher.
- **`Toaster`** gets `offset` and `mobileOffset` of its default distance plus the safe area. Reason:
  `viewport-fit=cover` would otherwise move notifications under the home bar.

### Study page (`client/src/study/StudyPage.tsx`)

- **`StudyLayout`**, a small component in this file, is the grid used by the loading state and by
  `StudySession` while a card is studied:

  ```text
  mx-auto grid h-full w-full max-w-300 p-4 gap-x-2 gap-y-4
  phones:   columns minmax(0,1fr)
            rows    minmax(0,1fr)  2.75rem (buttons)  2.25rem (dots)
  from md:  columns calc(55% + 0.5rem)  minmax(0,1fr)
            rows    minmax(0,1fr)  3rem (dots | buttons)
  ```

  - `max-w-300` (1200 px) less the padding is the card's 1168 px.
  - The first column's 55% plus 8 px, and the 8 px gap, make "Incorrect" start 16 px right of the
    picture area and the dots end 8 px before it.
  - The rows of the controls are fixed. Reason: they keep their room while the answer is hidden, while
    the next card is loading and as the queue shrinks, so the card has one size on a screen.
- The start screens and `AllCaughtUp` keep their centred `max-w-2xl` column, now with its own `p-6`,
  and scroll in `main`.
- **Grading controls**: one `flex gap-3` row over the grid cell. "Incorrect" and "Correct" are
  `min-w-0 flex-1` and `h-11 md:h-12`, so equally wide and high; "Card actions" is `size-11 md:size-12`
  and ends at the card's right edge.
- **`StudyQueue`**: the area fills its row on phones (36 px, two rows of dots) and is at most 48 px
  high and vertically centred from `md`; more rows scroll inside it, as today. Reason: a 60 px area
  would push the 48 px buttons away from the card, and a height that follows the queue would resize
  the card on phones.
- `LoadingCard` fills the card's cell. `flashcardHeight` goes away.
- The next card starts at its top without extra code, because `StudyTurn` and its scroller are
  mounted anew for each card shown.

### Flashcard and faces (`client/src/study/`)

- **`Flashcard`**: `relative min-h-0 overflow-y-auto rounded-xl bg-card ring-1 ring-border`, spanning
  the grid's columns. The outline is a ring, without border and shadow. Reason: a border would keep
  pictures 1 px off the card's edges, and `DESIGN.md` asks for no shadow beside an outline. The
  padding moves into the faces, so pictures reach the edges. Long words wrap (`break-words`).
- **New `PicturedFace({ pictureIds, name, children })`** in `PicturedFace.tsx`, used by
  `VocabularyFaces` and `SentenceFaces`: the picture area, then the text area.
  - Phones: a grid of `min-h-full` with the rows `minmax(min(10rem,25dvh),1fr)` and `auto`. The
    picture takes what the text leaves, keeps its minimum, and scrolls with the text in the card.
  - From `md`: `h-full` with the columns 55% and 45%. The text area scrolls by itself, with `pt-14`
    (56 px), so the card doesn't.
  - The picture area is always there, empty without pictures. Reason: the text keeps its place.
  - Several pictures share the area equally, side by side on phones and one below the other from `md`.
  - Texts are centred from left to right on all screens.
- **`ExamplePicture`** is exported from `example-pictures.tsx` and takes a `className` for its box. The
  square, rounded shape moves to `ExamplePictures`, which the editors keep using unchanged. The `img`
  fills its box absolutely with `object-cover`. Reason: loading, placeholder and naming stay in one
  place, and a picture's own size can't stretch the layout.
- **`VocabularyFaces`** shows the word first, then the word type label, the forms and the sentence, the
  sentence in `text-lg`. Reason: the word itself has to start 56 px below the top of the card, for
  cards with and without a label.
- **`GrammarFaces`**: a column of `min-h-full`; the grammar topic stays at the top, and hint,
  translation and sentence are centred in the rest with `my-auto`, text centred. Reason: auto margins
  centre short content and never cut off the top of long content. A gap is at most as wide as the
  card.
- **`SimpleFaces`**: unchanged content, padded, from the top left. Code blocks already scroll sideways
  inside themselves (`.markdown pre`).

### Tests

- New `test/tests/study-layout.ui.test.ts` for the layout; the existing tests of the modified
  requirements stay in `card-study.ui.test.ts`.
- `createPictures`, `createVocabularyCard`, `createSentenceCard` and `createGrammarCard` move from
  `card-study.ui.test.ts` to a new `test/cards.ts` when the new file first needs each. Reason: both
  files arrange the same cards, and the stored shape should be written down once.
- `test/app.ts` gains:
  - `edges(locator)`, moved from `study-queue.ui.test.ts`.
  - `keepScreenAreas(page, { top, right, bottom, left })`, which sets the safe areas with the
    DevTools command `Emulation.setSafeAreaInsetsOverride`. It holds across navigation, reload and
    resizing, also in the headless browser.
  - `expectPageFillsScreen(page)`: the document is exactly as wide and high as the viewport and is not
    scrolled.
- "Nothing on the card needs scrolling" is checked over the flashcard and its descendants: none that
  scrolls has more content than room. "Not distorted" is the computed `object-fit` `cover`.
- Scrolling is done with `page.mouse.wheel` with the pointer over the card, never by script.
- Tests over several screens run once per screen where a card is graded, so each has fresh state, and
  otherwise resize the page and wait with `expect(...).toPass()`, as `study-queue.ui.test.ts` does.
- `pictures.ts`: `solidPicture` takes a width and a height, and gives an 800 by 600 picture.

## Scenario coverage

All of type `ui`. In `test/tests/study-layout.ui.test.ts`, unless another file is named.
"[screen]" stands for one test per screen of the scenario, "[type]" for one per card type.

| Scenario | Test title |
| --- | --- |
| Grammar card without image keeps the same size as image cards | `card-study.ui.test.ts`: "a grammar card's flashcard has the same size as a sentence card's with a picture" |
| Revealing a card does not change its size | "revealing a card does not change the flashcard's size" |
| The front shows the Hungarian sentence and its picture | `card-study.ui.test.ts`: "a sentence card's front shows the Hungarian sentence and its picture" |
| Only favourite pictures are shown | `card-study.ui.test.ts`: "a sentence card shows only its favourite pictures" |
| A sentence card without pictures shows only its sentence | `card-study.ui.test.ts`: "a sentence card without pictures shows only its sentence" |
| A vocabulary card fits every screen | "a vocabulary card fits the screen: [screen]" |
| A sentence card fits every screen | "a sentence card fits the screen: [screen]" |
| A grammar card fits every screen | "a grammar card fits the screen: [screen]" |
| A simple card fits every screen | "a simple card fits the screen: [screen]" |
| The flashcard's margins on each screen | "the flashcard keeps its margins on each screen" |
| Vocabulary study fits between the status bar and the home bar | "vocabulary study fits between the status bar and the home bar: [screen]" |
| A phone held sideways with a cutout | "everything is clear of the cutout on a phone held sideways" |
| A long vocabulary card scrolls on a phone | "a long vocabulary card scrolls inside itself on a phone" |
| A long sentence card scrolls on a phone | "a long sentence card scrolls inside itself on a phone" |
| A long grammar card scrolls on a phone | "a long grammar card scrolls inside itself on a phone" |
| A long simple card scrolls on a phone | "a long simple card scrolls inside itself on a phone" |
| A long front can be read before revealing | "a long front can be read before revealing" |
| The next card starts at its top | "the next card starts at its top" |
| A long line of code stays inside the card | "a long line of code scrolls inside its block" |
| The picture fills the left part of the card | "the picture fills the left part of a vocabulary card" and "... of a sentence card" |
| A long text scrolls beside its picture | "a long text scrolls beside its picture" |
| The word and the sentence start near the top | "the word starts near the top on a wide screen" and "the sentence starts near the top on a wide screen" |
| Long vocabulary cards keep their picture while scrolling | "a long vocabulary card's picture scrolls with the text on a phone" |
| A short text leaves the rest of the card to the picture | "a short text leaves the rest of the card to the picture on a phone" |
| A sentence card without pictures | "a sentence without a picture keeps its place" |
| Grammar and simple cards use the whole card | "a grammar card's sentence is in the middle of the card" and "a simple card's text starts at the top left" |
| Controls line up with the card on tablets and desktops | "the controls line up with the card on wide screens: [type]" |
| Controls line up with the card on phones | "the controls line up with the card on narrow screens: [type]" |
| Grading buttons are large enough to tap | "the grading buttons are large enough to tap" |
| Dots do not move when a card is revealed | "the card and the dots stay in place when revealing and hiding" |
| Reading long statistics on a small phone | "long statistics scroll below the header on a small phone" |

"On an iPhone the status bar is above the header" has no scenario and can't be emulated; the step that
adds the meta tags says so in its pull request.

## Risks / Trade-offs

- [On a phone held sideways the card is only about 210 px high, 56 px of which are above the word] →
  the text scrolls beside the picture, and the place of the word is what the specs ask for.
- [Between the steps, vocabulary and sentence cards have the new card size but the earlier order of
  picture and text] → everything stays readable and gradable, since the card scrolls.
- [Tests measure pixels] → they compare elements with each other or with the numbers of the specs, and
  allow for fractions of a pixel (`toBeCloseTo`).

## Open questions

What the specs leave open, and the simplest choice made:

- **Rotating the installed app**: the `app-shell` specs say it opens in portrait orientation, so the
  install manifest stays as it is. The sideways layout is for browsers, and for devices that rotate
  installed apps anyway. The owner may want to relax that requirement.
- **Long queues**: the specs allow 60 px; two rows of dots (36 px) show on phones, about 38 cards, and
  up to 48 px on wide screens. The rest is reached by scrolling the area.
- **Several pictures**: equal shares of the picture area, stacked on wide screens and side by side on
  phones.
- **Place of the word type label**: below the word.
- **A grammar card with a topic**: the topic stays at the top, and the rest is centred in the room
  below it, so slightly below the card's middle.
- **Scroll position when revealing**: it is kept, since the specs only have the next card start at its
  top. A simple card's answer then appears below the question being read.
- **Other pages** keep scrolling as a whole; the specs ask for a fixed header on the study page only.
