# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Page viewer**: `SourcePageViewer` reads the source with `useSource`, whose `cardTypes` come with it. It offers selecting only when Vocabulary is the only one. The choice
  "Document" is `DocumentField`, a native select.
- **Areas**: `SourceWordsProvider` keeps, per source, the areas selected and confirmed until the app is reloaded. `useSourceWords` gives them to the viewer, and
  `SelectionBar` shows the buttons for them. Remembered areas are not among them: they belong to the page read from the server.
- **Server**: finding words needs only a format type and a level, which the source form asks for whenever Vocabulary is among the card types. Adding word cards
  requires that the source's card types include Vocabulary (`sources::holds_card_type`), not that it is the only one.

## Goals / Non-Goals

**Goals:** the choice lives with the areas of its source, so it lasts exactly as long as they can.

**Non-Goals:** no change of the server, its API, the schema or the AI mock. The requests do not name the card type: there is only one that can be chosen, and F91 decides how
sentences are asked for.

## Decisions

### The choice

- **`CardTypeField` in `source-pages/` is a native select** like `DocumentField`, named "Card type", with the labels of `cardTypes` in `cards/card-import.ts`. Every option but
  "Vocabulary" is `disabled`. Until a type is chosen it shows the hidden, disabled option "Choose a card type" with an empty value. Reason: a native select already handles
  unavailable options, keyboards and phones, and looks like the choice beside it. Alternative: the app's other select, which scrolls the window when opened with the keyboard.
- **The viewer derives two conditions from the source**: `offersSelecting` (a PDF source whose card types include Vocabulary) replaces `isForVocabularyOnly`, and the choice is shown
  when selecting is offered and there are several card types. The types are listed with `cardTypeOrder.filter`, as `EditSourceDialog` does, so the order is always the one of
  "Card types of a source".
- **Place**: first in the row of controls, before "Document". On a phone it takes the whole width, as "Document" does, and wraps with the rest of the row.

### What is kept

- **`SourceAreas` in `source-words.tsx` gets `cardType: CardType | null`**, set by the new action `cardTypeChosen`. Cancelling, failing, removing an area and replacing a PDF keep it.
  Reason: this state is already kept per source, on all pages and PDFs, across visits to other pages, and is forgotten on reloading, which is what the choice needs.
- **`useSourceWords` also returns `cardType` and `chooseCardType`.** The viewer stays the only place that combines them with the source.

### Confirming and locking

- **`SelectionBar` gets `needsCardType`**: true while the choice is shown and nothing is chosen. With selected areas, "Confirm selection" is then disabled and described by the
  text "Select a card type first", placed first in the bar like the text about the image limit. The button stays focusable (`focusableWhenDisabled`), as "Create N Cards" does, so
  that keyboard and screen reader users learn why it is unavailable. The room the bar keeps on a phone already holds a line of text above the buttons.
- **The choice is disabled while `confirmed` is not empty.** Reason: an area is in `confirmed` from the click on, stays there after its cards are created, and leaves it by
  cancelling, failing or a newer edition of its PDF, so no further state is needed. Remembered areas are not in it.

### A source that gets further card types

- **`SourceAreas` gets `isForVocabularyOnly`**, and the new action `cardTypesRead` keeps it up to date with the card types of the source as they are read:
  - only Vocabulary: it becomes true;
  - Vocabulary among several: when it was true, nothing is chosen and there are selected or confirmed areas, `cardType` becomes `VOCABULARY`; then it becomes false;
  - without Vocabulary: nothing changes, as no choice is shown.

  The reducer returns the same state when nothing changes.
- **An effect in `useSourceAreas(sourceId, cardTypes)` dispatches it** whenever the source's card types are read. It is skipped until they are. Reason: the card types are
  server state and may also change in another tab. What counts is the change from one type to several while there are areas, which only something that remembers the time before
  can tell. Alternatives: choosing Vocabulary whenever an area is selected on a page of a source with one type would leave it chosen after the areas are gone. Doing it in
  `useUpdateSource` would miss changes made in another tab, and leave the choice locked there with nothing chosen.

### Test helpers

- `test/source-pages.ts` gets `cardTypeChoice(page)`, the combobox "Card type".
- `test/page-areas.ts` gets `createMultiA1()`, the source "Multi A1" with the textbook of 29 pages, last visited at page 9, with the card types Vocabulary and Grammar and the
  format type word list with forms and examples. `openMultiA1(page)` opens its page 9 and waits for the choice.
- `test/pdf-sources.ts` gets `goToEdit(page, name)`, which opens "Edit" like `openEdit` but without loading the app anew.

## Scenario coverage

`choice` is the new `test/tests/card-type-choice.ui.test.ts`. `areas`, `pages` and `pdfs` are `page-areas`, `source-pages` and `several-pdfs` (`.ui.test.ts`). All are `ui` tests, as the
UI shows everything.

| Scenario | Test |
| --- | --- |
| The source's card types are listed | choice: "lists the source's card types, of which only Vocabulary is available" |
| Sources with a single card type do not show the choice | choice: "a source with one card type needs no choice" |
| Sources with several card types require choosing one | choice: "confirming needs a card type" |
| Cancelling without a card type | choice: "areas can be cancelled without a card type" |
| Confirming on a phone-sized screen | choice: "the choice and the buttons fit a phone" |
| Locked while the words are being found | choice: "is locked on all pages while words are being found" |
| Cancelling the selection unlocks it | choice: "cancelling unlocks it" |
| A failure unlocks it | choice: "a failure unlocks it" |
| Still locked after creating cards | choice: "stays locked after creating cards until the app is reloaded" |
| Turning pages keeps the chosen card type | choice: "is kept while turning pages" |
| Another PDF of the source | choice: "is kept in another PDF of the source" |
| Each source has its own card type | choice: "each source has its own" |
| Reloading forgets the card type | choice: "reloading forgets it" |
| Another card type is added after words were found | choice: "Vocabulary counts as chosen for words found before" |
| Another card type is added while an area is selected | choice: "Vocabulary counts as chosen for areas selected before" |
| Dragging selects an area | areas: "dragging selects an area" (exists) |
| Dragging upwards | areas: "dragging upwards selects the same area" (exists) |
| A source for sentences | areas: "a source for sentences offers no selecting" (exists) |
| Several card types with Vocabulary | choice: "confirming needs a card type", which begins with this drag and checks that the area is around both texts |
| Several card types without Vocabulary | areas: "several card types without Vocabulary offer no selecting" |
| Displays the current page | pages: "Pages opens the last visited page with its controls" (exists) |
| View all cards is offered as text | pages: "View all cards opens the source's cards" (exists) |
| Add PDF is offered as text | pages: "Pages opens the last visited page with its controls" (exists) |
| Card type and document come first | pdfs: "Card type comes before Document" |
| Card type and document on a phone | pdfs: "both choices fit a phone screen" |

- "lists the source's card types, ..." also checks that no AI model was asked after "Vocabulary" was chosen on multi-a1.
- "cancelling unlocks it" and "areas can be cancelled without a card type" stay apart: the first needs found words, the second no model.
- No unit tests: the reducer's rules are few, and each is seen in a test above.

## Risks / Trade-offs

- [Right after a source got further card types, the viewer shows for a moment that nothing is chosen] → The effect runs directly after the types are read; nothing can be lost meanwhile.
- [The choice offers only one available type for now] → Intended by the proposal. F91 and F93 enable further options.

## Open questions

- **What the choice says before anything is chosen.** Chosen: "Choose a card type", like "Choose a PDF" of "Document".
- **The source is not read yet.** Chosen: the choice appears together with the source's name and "Document", as the card types are unknown before.
- **The areas are gone before the viewer reads the further card types**, such as after a failure while the learner is on the Sources page. Chosen: nothing is chosen, as there
  is nothing to go on with.
- **A chosen source is reduced to Vocabulary alone.** Chosen: the choice is hidden but kept, and is there again when the source gets further types.
- **A source loses Vocabulary while it has areas.** Chosen: as today, its areas and their buttons stay, no further ones can be selected, and the server refuses to add word cards.
- **A newer edition of a PDF removes the last confirmed area.** Chosen: the choice is available again, as the source has no confirmed area left.
