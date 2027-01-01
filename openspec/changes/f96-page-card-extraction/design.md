# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on, all in `client/src/source-pages/` unless told otherwise:

- **`useSourceWords`** already gives the `newWords` of a source: words and sentences found on all its pages, in the order of confirming and then of the answer, each card identifier once, without those that have a card, were removed or were not translated. "Create N Cards" counts exactly these.
- **`removeWords(cardIds)`** leaves words out by the identifier their card would get, for the whole source and until the app is loaded anew. "Remove" on a possible duplicate and skipping in the review use it. Two meanings of a word have different identifiers.
- **`useCardMaking`** serves the viewers of PDFs and of page images alike, and `CardMakingSteps` shows its `steps` below every page, also an empty or a loading one. `SelectionBar` is fixed at the bottom right of the screen and keeps a guessed height free below the page.
- **Known words**: `POST /api/known-words` imports a pasted text, where a comma ends the word. `store::add` keeps a word that is already known as it is. Finding words leaves out those whose lowercase is a known word; finding sentences does not look at known words.
- **The format type** of a source comes with `useSource`. Adding or editing a source without vocabulary stores `FLOWING_TEXT`.

## Goals / Non-Goals

**Goals:** one list of new words behind both the chips and the number in "Create N Cards", so that they can never differ.

**Non-Goals:** no new state for ignored words, no migration, no new dependency or container, no change to what the models are asked or to the import on the "Known Words" page.

## Decisions

### Data model

- **No change.** A word added from a chip is a row of `known_words` with `hungarian_translation` null. Ignored words are not stored, as they come back after a reload.

### Server: adding one known word

- **`POST /api/known-words/word`** with `{"word": "nicht nur, sondern auch"}`, for `CreateDeck`, in `known_words/mod.rs`. Answers 204, also when the word is known already, whose translation then stays. Reason: that is what the learner asked for, and the page needs nothing back.
  - 400 `{"error": "A known word needs some text"}` for a blank word; 400 with a reason for one of more than 255 characters, the size of the column; 403 without the role.
  - Not chosen: sending the word to the import. Its format gives the comma a meaning, and quoting would change how pasted lines are read.
  - Not chosen: a second shape of the import's body. Two requests with different answers are clearer as two routes.
- **`NewWord::new(word, translation)`** makes the lowercase word without surrounding whitespace and checks the lengths, for `read_line` and the new route alike. Reason: the rules for a known word stay in one place, and a word is recognised the next time only if both sides lower it in the same way. Nothing else in the word is changed, so its commas, full stops and square brackets stay.

### Client: which items are listed

- **`useCardMaking` gives a further step `extractedItems`** with the `items` and `onRemove`. The items are the `newWords` when `source.formatType` is `FLOWING_TEXT`, otherwise none. While cards are being created there are none either. That is the same rule as for `newWordCount`, so both read one value. Reason: chips and count agree by construction, and both viewers get the chips without a change of their own.
- **During the check for duplicates the chips stay and can be used.** `useDuplicateReview` already goes on only with the words that are still new.

### Client: `ExtractedItems.tsx`

- **A `<section>` named by its visible heading "Extracted items"** with a `<ul>` of chips, and nothing at all without items. Each chip is a `Button` (`variant="outline"`, `size="sm"`) with `lang="de"` that reads `germanOf(found)`, keyed by `cardIdOf(found)`.
- **Long texts wrap inside the chip** (`h-auto max-w-full whitespace-normal break-words text-left`), so a sentence never makes the page wider.
- **The chip is the trigger of a `DropdownMenu`** that opens upwards and has the items "Add to known words" and "Ignore once". Reason: the component brings Escape, the arrow keys and the roles `menu` and `menuitem`.
- **"Ignore once"** calls `onRemove(cardId)`, which is `removeWords([cardId])`.
- **"Add to known words"** calls `useAddKnownWord()` of `known-words/api.ts` with the text of the chip, and `onRemove(cardId)` once that has succeeded. It uses the promise of `mutateAsync`, as `confirm` in `useSourceWords` does. Reason: the callbacks of `mutate` are skipped once the viewer has been left, and the word must be gone then too. The hook has the list of known words read again, as the import does.
- **When adding fails** the chip just stays. The app's notification with the reason comes from the shared `QueryClient`.
- **No waiting state.** Adding the same word twice does no harm, so the chip stays as it is until the answer comes.
- **The focus** goes to the dock (below) when a chip goes away while it or nothing has the focus. Reason: the keyboard must not start again at the top of the app. `ImagePageViewer` treats "Delete image" in the same way. The menu's `finalFocus` must not bring it back to the chip that is gone.

### Client: `BottomDock.tsx`

- **One fixed dock at the bottom of the screen holds `SelectionBar` and, below it, `ExtractedItems`.** `CardMakingSteps` renders it. `SelectionBar` loses its own fixed position and guessed height, and stays at the right. Reason: two parts in one column cannot cover each other, whatever lines the bar needs on a phone.
- **The dock keeps its own height free below the page**, measured with a `ResizeObserver` on it and given to an empty element in the page. Reason: the height depends on the number of chips, and the end of the page must stay reachable above them.
  - Not chosen: `position: sticky`. On a page shorter than the screen, such as an empty one, the dock would end up in the middle of it unless the layout of the whole app changed.
- **`ExtractedItems` takes at most a third of the screen's height** (`max-h-[33dvh]`); its list scrolls inside (`min-h-0 overflow-y-auto overscroll-contain`) below the heading. Reason: the allowed half would, together with the bar, leave too little of the page on a phone.
- **Beside the bar the dock lets the pointer through** (`pointer-events-none`, with `pointer-events-auto` on its parts), so the page there can be clicked and selected on as now. It has `tabIndex={-1}` for the focus, is always rendered, and keeps clear of the device's own areas as the bar does now.
- Colours and shadow are those of the bar: `bg-card`, `shadow-overlay`.

### External services and test helpers

The mock of the AI providers stays as it is. Adding fails in the tests by one answer of `page.route` with 503 `{"error": "Service unavailable"}`.

- New `test/extracted-items.ts`: the locators `extractedItems` (region), `chips` (its buttons) and `chooseFor(page, chip, entry)`; `openLesebuch(page, texts)` and `findOnLesebuch(page)`, which has "hören" and "das Lied" found and translated on page 1.
- `createLesebuch` moves there from `areas-across-pages.ui.test.ts`, which then imports it.
- `test/page-sentences.ts`: `createGrammatik` stores the format type `FLOWING_TEXT`, as the app does for a source without vocabulary.

## Scenario coverage

New `ui` tests in `test/tests/`: `chips` is `extracted-items.ui.test.ts`, `sentences` is `extracted-sentences.ui.test.ts`. Existing files go by their names without the ending.

| Scenario | Test |
| --- | --- |
| Extracted items appear as chips for flowing text format after selection | chips: "words found on a page image appear as chips" |
| Only new words have a chip | chips: "only new words have a chip" |
| Word lists have no chips | chips: "word lists have no chips" (one test for each format type) |
| Chips stay while another area is selected | chips: "chips stay while another area is selected" |
| Created words lose their chips | chips: "created words lose their chips" |
| Words of several pages are listed on every page | chips: "lists the words of all pages in the order found" |
| Words of several page images are listed on every page | chips: "lists the words of all page images, also on an empty page" |
| Another source has its own chips | chips: "another source has its own chips" |
| Many chips on a phone-sized screen | chips: "many chips scroll in their own part on a phone" |
| Closing the menu | chips: "Escape closes the menu and changes nothing" |
| Ignoring with the keyboard | chips: "ignores a word with the keyboard" |
| Can add word to known words from chip context menu | chips: "adds a word to the known words" |
| A noun is added with its article | chips: "adds a noun with its article" |
| An expression with a comma | chips: "adds an expression with a comma as a whole" |
| The word is known by then | chips: "a word that is known by then keeps its translation" |
| The word is left out from then on | chips: "an added word is left out after a reload" |
| Trying again | chips: "a word that could not be added can be tried again" |
| Can ignore word once from chip context menu | chips: "ignores a word once" |
| An ignored word gets no card | chips: "an ignored word gets no card" |
| Ignoring the only word | chips: "ignoring the only word leaves nothing to create" |
| Ignored until the app is reloaded | chips: "an ignored word comes back after a reload" |
| One of two meanings | chips: "ignores one of two meanings" |
| Removing a possible duplicate on the page | chips: "a possible duplicate removed on the page loses its chip" |
| Ignoring a sentence | sentences: "ignores a sentence" |
| Sentences with gaps on a phone-sized screen | sentences: "sentences with gaps fit a phone" |
| Sentences of a source for word lists | sentences: "sentences of a source for word lists have no chips" |
| An added sentence is found again after a reload | sentences: "an added sentence is found again after a reload" |
| Adding a sentence with a gap and a comma | sentences: "adds a sentence with a gap and a comma as a whole" |
| Words of several pages count together | creating-cards.ui: "counts the words of all pages, each once" (exists) |
| Words of another source do not count | creating-cards.ui: "words of another source do not count" (exists) |
| A word that could not be translated does not count | creating-cards.ui: "a word that is not translated does not count" (exists) |
| Only one new word | chips: "word lists have no chips" |
| A possible duplicate counts | possible-duplicates.ui: "a possible duplicate counts on every page" (exists) |
| Only new words are counted | page-image-words.ui: "only new words are counted" (exists) |
| Every word has a card | page-image-words.ui: "nothing is offered when every word has a card" (exists) |
| A possible duplicate is left out in the review | page-image-cards.ui: "a possible duplicate is left out in the review" (exists) |
| Selecting on the page of a source for sentences | page-sentences.ui: "highlights the sentences found" (exists) |
| From a source for sentences to one for words | page-sentences.ui: "goes from a source for sentences to one for words" (exists) |
| Sentences of a source with several card types | card-type-choice.ui: "Speech has sentences found" (exists) |
| Sentences with gaps of a source with several card types | card-type-choice.ui: "Grammar has sentences with gaps found" (exists) |

Two tests go beyond the scenarios: known-words.api "refuses a blank word" and "refuses learners without permission to create decks" (extended) check the new route for what no page sends, and sentences "a sentence that is too long to be a known word keeps its chip" shows the reason given for it.

## Risks / Trade-offs

- [A notification about a failure lies over the dock for some seconds, as it now does over the bar] → It goes away by itself or can be dismissed, and the chips are still there.
- [The free space follows the dock only after it was measured] → The observer reports before the browser paints, and the space is at the end of the page, so nothing above it moves.
- [Existing tests of page images use sources of flowing text and now meet chips with the same words] → Locators of pieces and pictures are already scoped to "Page content"; any that are not get scoped in the step that adds the chips.

## Open questions

- **A word or sentence of more than 255 characters.** Chosen: refused with the reason, as on the "Known Words" page. The chip stays and "Ignore once" still works.
- **Creating cards while a word is still being added to the known words.** Chosen: the word counts as new until it is saved, so it gets its card.
- **A word added from a chip is deleted from the known words before a reload.** Chosen: it stays removed until the app is reloaded, like every removed word.
- **Chips of possible duplicates.** Chosen: they look like the others. The page and the review tell which ones they are.
- **Chips while cards are being created.** Chosen: none, as nothing is counted then and the progress dialog is open.
- **The format type is changed after words were found.** Chosen: the current one decides whether they are listed; what was found stays.
