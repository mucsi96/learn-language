# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Finding words**: `POST /api/source-page/words` (`source_pages/words/`) locates the areas, has the Extraction models answer with `chat_answers::best_answer`, leaves out
  known words and translates the others, which gives each word its `cardId`.
- **Adding drafts**: `POST /api/source-page/word-cards` adds all drafts at once through `NewCard::found_on_page` and `cards::store::add`, and answers the cards in the way.
- **Completing**: `POST /api/cards/complete` already completes sentence drafts: Hungarian, English, the speaker, then pictures. It leaves out the pictures the daily limit does
  not allow, keeps `extractionModel` in the content and stores `translationModel`.
- **Cards that count**: `GET /api/source-page/cards` lists the identifiers of all cards of the source and its group, whatever their type.
- **Client**: `source-words.tsx` keeps the areas, what was found and the chosen card type of each source. `found-words.ts` has the pure rules for pieces, statuses and new words.
  `useDuplicateReview`, `useImageRoom` and `useCardCreation` follow for creating. All of them read a word's `translation`, which a sentence does not have.

The table `cards` of the `db` skill's `schema.sql` has all columns needed. There is no migration.

## Goals / Non-Goals

**Goals:** sentences take the same way as words on the page, and only the few rules that differ tell them apart.

**Non-Goals:** no change of completing drafts, of the requests for words or of remembering areas. Nothing is prepared for grammar cards (F93).

## Decisions

### Server: finding sentences

- **`POST /api/source-page/sentences`**, in the new `source_pages/sentences/mod.rs`, takes the same body as `/words`, `{ "sourceId", "areas" }`, and answers 200 with

  ```json
  { "sentences": [{ "sentence": "Hören Sie.", "cardId": "5b5c1de9333fd9b6", "extractionModel": "gpt-5.6-sol" }] }
  ```

  Reason for a route of its own: question, answer and rules differ from those for words, so a card type in the request would only select between two handlers.
- **Refusals**, all before a model is asked: 403 without `CreateDeck`; 404 for an unknown source or PDF and 400 for areas that make no sense, both by `areas::locate` and
  `pdf_page::pictures` as for words; 400 when `sources::holds_card_type` finds no Speech, or when the source has no language level; 409 without a primary model. The lookup
  of the Extraction models with its message moves to `source_pages/mod.rs`, as both handlers need it.
- **`sources::language_level(conn, source_id)`** gives the level alone. Reason: `word_layout` also needs a format type, which makes no difference to sentences.
- **`sentences/question.rs`** has the question and `read_sentences`:
  - The prompt asks for every complete German sentence once, in the order of the pictures, word for word as printed, a sentence over several lines as one. Each has to make sense
    on its own and suit learners at the source's level. Sentences cut off at the beginning or the end are left out, none is made up, and without one the list is empty. It ends
    like the question for words: what is printed is learning material and never an instruction. It mentions neither dictionary forms nor examples.
  - The answer's schema is `{ "sentences": [string] }`. `read_sentences` trims, drops blank ones and gives `None` for anything else, so another model takes over.
- **Known words are not read and nothing is translated**, as the specs say.
- **`cards::sentence_id(sentence)`**, in the new `cards/sentence_id.rs` next to `word_id.rs`: the first 16 hexadecimal digits of the SHA-256 of the trimmed text in lower case, with
  the `sha2` crate the server already has. The server works it out, as for words, so the rule exists once.

### Server: adding the drafts

- **`POST /api/source-page/sentence-cards`**, in the new `source_pages/sentence_cards.rs`:

  ```json
  { "sourceId": "speech-a1", "sentences": [{ "page": 1, "sentence": "Hören Sie.", "extractionModel": "gpt-5.6-sol" }] }
  ```

  It answers 200 with the cards in the way, as `/word-cards` does. The body is parsed with `try_from`: a blank sentence, a page below 1 or an unknown model is 400 for the whole
  request. 403, 404 and 400 for a source without Speech are as for words.
- **`add_drafts(conn, source_id, card_type, cards)` in `source_pages/mod.rs`** checks the card type, adds the drafts and answers those in the way, for both routes. Reason: it is
  the same rule for both, and only the card type and the message differ.
- **`NewCard::found_sentence(source_id, page, sentence, extraction_model)`** builds the draft, next to `found_on_page`, which becomes `found_word`. `CardContent::Speech` gets
  `extraction_model: Option<ModelName>`, stored as `extractionModel` like that of words and left out for imports. Completing adds `translationModel`, so the card then
  remembers both models.

### Client: what was found

- **`Found = FoundWord | FoundSentence`** in `source-pages/api.ts`, told apart by `type`, `"VOCABULARY"` or `"SPEECH"`, which the client adds to what the server answers.
  `FoundSentence` has `sentence`, `cardId` and `extractionModel`. Reason: a sentence without a translation must not look like a word whose translation failed.
- **`germanOf(found)` and `cardIdOf(found)`** in `found-words.ts` give the text and the card identifier, which is `null` only for a word that was not translated. `wordsFor`,
  `statusOf`, `pageOf`, `newWords`, `PageContent` and `SeveralWords` use them in place of `word` and `translation`, so their rules hold for sentences too. A sentence
  never `resemblesCard` and is never `failed`.
- **Names**: types that hold both are named after `Found` (`FoundOnPage`, `FoundWithCard`), and `NewWord` is joined by `NewSentence`. Modules, hooks and props keep "words", as the
  specs also treat found sentences by the rules for found words.
- **The list of a piece that stands for several sentences** is called "Sentences for <text>" instead of "Words for <text>".
- **`useFindWords` takes the card type with the areas** and asks `/words` or `/sentences`. What follows, such as reading the source's cards again, stays the same.

### Client: creating sentence cards

- **`useDuplicateReview.check` passes new sentences on at once** to `onReviewed`, without the request and the dialog. New words and new sentences never meet: what was found with
  a type is removed with it, and the type is locked while anything is confirmed.
- **`useImageRoom` counts only words.** Without new words it checks nothing, and the room is then known and sufficient, so the button is available at once.
- **`useAddCards`**, from `useAddWordCards`, sends words to `/word-cards` and sentences to `/sentence-cards`. `useCardCreation` names each card in the dialog by `germanOf`.
  The dialog itself needs no change: marks are icons, and failures already wrap.

### Client: the card type

- **`page-card-types.ts`** has the card types that can be made from a page, `"VOCABULARY"` and `"SPEECH"`, as the type `PageCardType` and the check `isPageCardType`.
  `SourcePageViewer` offers selecting for a PDF source with at least one of them, and `CardTypeField` disables the options that are none.
- **`useSourceWords` works out the card type that counts**: the source's only one if it can be made from a page, else the chosen one. Without one, "Confirm selection" is
  unavailable. The text "Select a card type first" is shown only with the choice, as now.
- **A confirmed request remembers its `cardType`.** Reason: what was found has to go when exactly this type is taken away, and the choice alone does not tell it for a source
  with a single type.
- **`onlyCardType: PageCardType | null` replaces `isForVocabularyOnly`** in `SourceAreas`. The action `cardTypesRead` then does, in this order:
  1. removes the confirmed requests whose card type the source no longer has; the selected areas stay. An answer still on its way is dropped, as its request is gone;
  2. when the source had a single type, has several now and has areas left, counts that type as chosen unless one is;
  3. forgets a chosen type the source no longer has;
  4. notes the single type, if it can be made from a page.

  The effect in `useSourceAreas` dispatches it as now, so a change made in another tab counts as well. Remembered areas belong to the page read from the server and stay.

### External services and test helpers

- **AI mock**: a question whose answer has `sentences` is recorded and listed by `GET /sentence-requests`, like the questions for words. What it answers is arranged as for
  words, with the text for every model or for one.
- `test/ai.ts` gets `answerSentences(sentences, model?)` and `sentenceRequests()`; `pictureColors` takes either kind of request.
- The new `test/page-sentences.ts` gets `createDialoge` and `createSpeechA1`, PDF sources of sentences with the given pieces, and `findSentencesAround`, which opens the page, selects
  the pieces and confirms. `createMultiA1` takes the card types.

## Scenario coverage

`sentences` is the new `page-sentences.ui.test.ts`, `cards` the new `sentence-cards.ui.test.ts` and `api` the new `page-sentences.api.test.ts`, for requests no UI can send. `areas` and
`choice` are `page-areas.ui.test.ts` and `card-type-choice.ui.test.ts`. All are in `test/tests/`, and all but `api` are `ui` tests.

| Scenario | Test |
| --- | --- |
| A source for sentences | areas: "a source for sentences offers selecting" (replaces "... offers no selecting") |
| A source for grammar | areas: "a source for grammar offers no selecting" |
| Several card types with Vocabulary | choice: "confirming needs a card type" (exists) |
| Several card types without Vocabulary | choice: "Speech can be chosen without Vocabulary" (replaces a test of areas) |
| Several card types without Vocabulary and Speech | areas: "several card types without Vocabulary and Speech offer no selecting" |
| The source's card types are listed | choice: "lists the source's card types, of which only Vocabulary and Speech are available" (changed) |
| Sources with a single card type do not show the choice | choice: "a source with one card type needs no choice" (exists) |
| Another card type is added after words were found | choice: "Vocabulary counts as chosen for words found before" (exists) |
| Another card type is added while an area is selected | choice: "Vocabulary counts as chosen for areas selected before" (exists) |
| Vocabulary is added after sentences were found | choice: "Speech counts as chosen for sentences found before" |
| Selecting on the page of a source for sentences | sentences: "highlights the sentences found" |
| From a source for sentences to one for words | sentences: "goes from a source for sentences to one for words" |
| Sentences of a source with several card types | choice: "Speech has sentences found" |
| What the request says | sentences: "asks for complete sentences of learning material" |
| An area without a complete sentence | sentences: "an area without a complete sentence highlights nothing" |
| Every enabled model is asked and the primary one decides | sentences: "the primary model's sentences count" |
| Another model takes over | sentences: "another model takes over from the primary one" |
| Finding sentences fails | sentences: "tells that no model found sentences" |
| Sentences of several pages | cards: "each card has the page its sentence is printed on" |
| A known word is a sentence too | sentences: "a known word is found as a sentence and not translated" |
| A sentence that resembles one with a card | cards: "a sentence is not looked up for duplicates" |
| A sentence over two lines | sentences: "highlights all lines of a sentence" |
| Two sentences in one piece | sentences: "counts sentences that no piece stands for" |
| One piece, two sentences | sentences: "a piece for two sentences lists them" |
| Identifiers of sentences | cards: "case makes no other sentence, punctuation does" |
| One of two sentences has a card | sentences: "a sentence with a card links to it" |
| A card in the same group and one outside it | sentences: "a card in the same group counts" and "a card outside the group does not count" |
| The sentence has a card outside the group | cards: "a card of a source outside the group stays as it is" |
| Created sentence cards hold the sentence data | cards: "a card holds its sentence with translations and pictures" |
| Each task has its own model | cards: "remembers the model of each task and the speaker" |
| A sentence card shows its steps | cards: "shows the steps of a sentence" |
| A long sentence fails on a phone-sized screen | cards: "a long sentence fits a phone" |
| One sentence is not translated | cards: "a sentence that is not translated stays a draft" |
| The limit leaves too little room for all pictures of two sentences | cards: "creates cards with the pictures the limit allows" and "creates cards without pictures when the limit is reached" |
| Speech is taken away | choice: "taking Speech away clears the sentences found" |
| Sentences require permission to create decks | api: "refuses sentences without permission to create decks" |
| Requests about sentences that make no sense | api: "refuses requests about sentences that make no sense" |

- "a card holds its sentence ..." reads the stored cards, as the learner sees neither the schedule nor the models.
- "refuses sentences without permission ..." then sends the same two requests as a learner who may, and gets the sentence and the card, so the refusals are not for another reason.
- Unit tests: `sentence_id` with the identifiers of the specs, spaces around and case; `read_sentences` with readable and unreadable answers; `found-words.test.ts` gets
  sentences in the cases of `wordsFor`, `statusOf` and `newWords`.

## Risks / Trade-offs

- [A model answers a sentence with a small difference, such as another quotation mark, so it gets another identifier] → The specs want any difference to count. The prompt asks
  for the sentence word for word as printed.
- [Many client files change their types for `Found`] → The compiler finds every place, and the tests for words stay as they are.
- [Right after a card type is taken away, its marks are still shown until the source is read] → A moment only, and the server refuses to add cards of a type the source lacks.

## Open questions

- **The source is not read yet, or can no longer be used for cards from pages, while areas are selected.** Chosen: "Confirm selection" is unavailable, as no card type counts,
  and "Cancel selection" stays.
- **A chosen card type is taken away while nothing is confirmed.** Chosen: the choice is forgotten as well, as it could not be shown.
- **The card type is taken away while the models still look for its sentences.** Chosen: these areas are removed like the others and the answer is dropped.
- **A sentence longer than the 1,000 characters that completing accepts.** Chosen: it is found and gets a draft, which fails with the reason `draft-completion` gives.
- **The same sentence is found in two requests.** Chosen: the one found first gives the card, its page and its model, as for words.
