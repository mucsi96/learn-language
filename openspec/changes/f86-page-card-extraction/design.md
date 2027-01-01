# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Finding words**: `POST /api/source-page/words` (`source_pages/words`) asks the Extraction models, translates each word into Hungarian
  and answers it with its forms, its examples and `cardId`, the identifier its card has. The translation itself is dropped, only the
  word is translated and not its examples, and the models that answered are not told.
- **Completing drafts**: `POST /api/cards/complete?id=` completes one draft and tells its progress as events. It asks only for
  what the draft misses, makes the pictures, logs the calls and leaves a card that fails an unchanged draft.
  `useDraftCompletion` runs it for several cards, four at a time, and `CompletionDialog` shows them, named by identifier.
- **Adding cards**: `NewCard` and `cards::store::add` add a draft unless its identifier is taken, without telling whether it was. A new
  card has page 0 and at most one example, which has no translation.
- **Client**: `useSourceWords` gives the confirmed areas of a source with their words and each word's card. `SelectionBar` is at
  the bottom right of the screen. An area does not know which texts are in it, and only the page shown has its pieces loaded.

The table `cards` has all columns needed. There is no migration. A card's identifier is unique across all sources.

## Goals / Non-Goals

**Goals:** creating adds drafts and then completes them exactly as the Cards page does, so the rules of `draft-completion` exist once.

**Non-Goals:** found words are not stored on the server. No change for the daily image limit or for words that failed to be
translated (F87), for remembering areas (F88) or for similar cards (F89).

## Decisions

### Server: what finding words answers

- **The word and its examples are translated in one question.** `cards::hungarian_translation` asks `questions::word_translations` for the
  word followed by all its examples and returns the `BestAnswer` with the texts in that order. Reason: the specs want the translations
  of the examples made when the word is found, and completing asks the same question. An answer that lacks one of them is unusable, as there.
- **`cardId` gives way to `translation`**: `{ "cardId", "word", "examples", "model" }`, or `null` when the word could not be translated. Each word
  also gets `"extractionModel"`. Reason: an identifier exists exactly when there is a translation, so one field tells both.

### Server: adding the drafts

- **`POST /api/source-page/word-cards`**, in the new `source_pages/word_cards.rs`, adds a draft for each word of a request and asks no model:

  ```json
  { "sourceId": "goethe-a1",
    "words": [{ "page": 9, "word": "abfahren", "forms": ["fährt ab"], "examples": ["Wir fahren um zwölf Uhr ab."],
                "extractionModel": "gpt-5.6-sol",
                "translation": { "word": "elindulni", "examples": ["Tizenkét órakor indulunk."], "model": "gpt-5.6-sol" } }] }
  ```

  - It answers 200 with `[{ "id", "sourceId" }]`, the cards that were already there and stay as they are. The list is empty when every
    draft was added. Reason: the client knows the identifiers it asked for, so only these are news. It is the type `SourceCard`.
  - It needs `CreateDeck` (403). An unknown source is 404, also when it is deleted meanwhile (foreign key violation). A source that does not
    hold vocabulary cards is 400 (`sources::holds_card_type`).
  - The body is parsed with `try_from`, and 400 refuses the whole request: a blank word or translation, a page below 1, another
    number of translated than of German examples, a model the product does not offer (`ModelName`), or an identifier above 255 characters.
  - The server works out each identifier with `cards::word_id`. Reason: a card must agree with its identifier, whatever a client sends.
- **All drafts are added at once, before the first is completed.** Reason: the specs keep everything found when the learner leaves before
  a card is finished, which then holds for the cards still waiting, too. Alternative: one request that adds and completes a
  card. It would leave out the waiting words and need a second way into the completion.
- **`cards::store::add` takes a slice** and returns the identifier and source of each card in the way. It is one `INSERT ... ON CONFLICT DO
  NOTHING RETURNING id`, then a query for the identifiers not returned. The dictionary passes one card and ignores the answer. Reason: one
  statement adds all or none, and the database decides what exists at that moment.
- **`NewCard` learns what a found word has**: a `source_page`, 0 for imports and lookups, and for vocabulary a list of examples, each with an
  optional Hungarian translation, in place of `example`, and the optional models. `NewCard::found_on_page` builds it next to `looked_up`. The schedule is
  that of every new draft: new and due now.
- **Content**: the models are kept in the card's `data` as `extractionModel` and `translationModel`, next to the `classificationModel` and
  `translationModel` that completing writes. Reason: the schema has no column for them, and editing a card keeps keys it does not know.

### Server: completing them

- `POST /api/cards/complete` stays as it is, with one rule more in `WordDraft::completed`: a draft with an `extractionModel` that misses no Hungarian
  keeps its `translationModel`. Reason: the specs want the model of the Hungarian translation there, while for any other draft
  `draft-completion` names the model of the first language asked for. The mark is in the card, so it also holds when the
  learner completes the draft later from the Cards page.

### Client: which words are new, and their page

- **`newWords(confirmed)`** in `found-words.ts` is a pure function: the words of all confirmed requests with a translation and without a card, the
  first of each `cardId`. `useSourceWords` returns its result. It sees the words of the source shown only, on whatever page or PDF.
- **An area keeps its texts.** `PlacedArea` gets `texts`, the texts of the pieces that belong to it, noted in `PageContent` when it is selected.
  They are not sent to the server. Reason: later the area's page may not be shown, and reading a page makes it the last visited one.
  Alternative: the server finds the page. It would read the PDFs once more and need the rule which text stands for a word a second time.
- **`pageOf(word, areas)`** in `found-words.ts`: the page of the first area with a text that stands for the word, else that of the first area. It
  shares `standsFor(text, word)` with `wordsFor`. `confirm` notes the page with each word when the words arrive, so it stays right when
  one of the PDFs is replaced.

### Client: creating the cards

- **`useAddWordCards(sourceId)`** in `source-pages/api.ts` is the mutation for the route above. It resolves to the cards that were in the way.
- **`useDraftCompletion`** serves both pages:
  - `start(cards, add?)` takes `{ id, name }` per card. `name` is what the dialog calls the card in its mark, while it is queued and when it fails:
    the identifier on the Cards page, the German word here. While working and when done, the hint already has the German word.
  - `add` is run first, with every card shown as queued, and resolves to the reasons of those not added, by identifier. They fail with
    their reason and are not completed. When `add` itself fails, all fail with its message. It is not given up when the learner leaves.
  - `onDone(completed)` gets the number of completed cards. The message "N card(s) completed" moves to `SelectionActions`. Reason: the page
    that wants the message shows it, without a switch in the hook.
- **`useCardCreation(sourceId, newWords)`**, the new `source-pages/useCardCreation.ts`, joins these: it words the reason "Card <id> already
  exists in source <source>", and when all are finished it has the source's cards read again through a function exported by `source-pages/api.ts`.
  It returns `progress`, `close`, `create` and `isCreating`, which is true until these cards are read. Reason: otherwise a quick
  "Close" would show the button with the count from before.
- **The button** is in `SelectionBar`, beside the indicator "Loading regions": "Create N Cards" when there are new words, no area is selected
  and nothing is being created. The bar already stays in view and leaves room at the end of the page.
- **The dialog** is `CompletionDialog`, shown by `SourcePageViewer`. The words become links when the cards are read again.
  No model is asked for that, as the identifiers are kept with the words.

### External services and test helpers

- The AI mock needs no change. `answerWords` arranges words with forms and examples, `answerDrafts` what is told about them, also for one model only.
  `holdAnswers` and `refuseWork` take a word, and are arranged after the words were found, as they also match the Hungarian translation.
- `test/page-areas.ts` gets `findTranslated`, `expectMarked` and `findWordsOfPage9` from the tests of existing cards, and `createButton(page)`.
- `test/cards.ts` gets the locators of the dialog "Creating Cards" (`progressDialog`, `mark`, `failures`) from the tests of completing drafts.
- `test/source-pages.ts` gets `goToSources` and `goToPagesOf` from the tests of areas across pages.
- `test/db.ts` gets `cardIds(sourceId)`, for "holds exactly these cards".

## Scenario coverage

`creating` is the new `test/tests/creating-cards.ui.test.ts`, a `ui` test file. `creating api` is the new
`test/tests/creating-cards.api.test.ts`, for requests no UI can send.

| Scenario | Test |
| --- | --- |
| The button appears when words without cards are found | creating: "offers to create the words without a card" |
| The button waits for the selected areas | creating: "the button waits for the selected areas" |
| The button stays in view on a phone-sized screen | creating: "the button stays in view on a phone" |
| Words of several pages count together | creating: "counts the words of all pages, each once" |
| Words of another source do not count | creating: "words of another source do not count" |
| A word that could not be translated does not count | creating: "a word that is not translated does not count" |
| Only one new word | creating: "asks only for what is missing and logs it" |
| Cards are created | creating: "creates a new card for every new word" |
| Created cards are on the Cards page | creating: "creates a new card for every new word" |
| A word with a card stays as it is | creating: "a word with a card stays as it is" |
| A created card holds the word data | creating: "a card holds what was found, with pictures" |
| Hungarian is not asked for again | creating: "asks only for what is missing and logs it" |
| The word found first gives the content | creating: "the word found first gives the content" |
| Each task has its own model | creating: "remembers the model of each task" |
| Another model gave the Hungarian translation | creating: "remembers the model that gave the Hungarian translation" |
| Source and page | creating: "creates a new card for every new word" |
| Words of several pages in one request | creating: "each card has the page its word is printed on" |
| New cards start from zero | creating: "creates a new card for every new word" |
| The progress dialog opens | creating: "shows the progress of every word" |
| Every word shows its own progress | creating: "shows the progress of every word" |
| Going on to review the created cards | creating: "goes on to review the created cards" |
| The words link to their cards | creating: "the words link to their new cards" |
| One card fails | creating: "a card that fails stays a draft" |
| Leaving before a card is finished | creating: "leaving keeps the draft" |
| The card belongs to a source outside the group | creating: "a card of a source outside the group stays as it is" |
| The card was created in another tab | creating: "a card created in another tab stays as it is" |
| Only enabled models classify | creating: "asks the models enabled for each task" |
| Only enabled models translate | creating: "every model enabled for Translation translates" |
| Each task has its own enabled models | creating: "asks the models enabled for each task" |
| Creating a card is logged | creating: "asks only for what is missing and logs it" |
| Creating cards requires permission to create decks | creating api: "refuses to create cards without permission to create decks" |
| Requests to create cards that make no sense | creating api: "refuses requests that make no sense" |

- Scenarios with the same arrangement share a test, which asserts every THEN of each. "creates a new card for every new word" goes from the
  dialog to the home page, the Sources page and the Cards page.
- Changed tests: "asks for the translation of each word that is not known" (`page-words.ui.test.ts`) expects the examples among the texts to
  translate, which the unchanged scenario "What is asked for" allows, and "a card for another meaning does not count"
  (`existing-cards.ui.test.ts`) arranges the translation of its example. `page-words.api.test.ts` expects the new answer.
- Unit tests: `found-words.test.ts` gets cases for `newWords` and `pageOf`. `completion/draft.rs` gets cases for the model of the translations, and
  its other cases prove that drafts without an `extractionModel` are completed as before.

## Risks / Trade-offs

- [A source's words wait as drafts when the learner leaves early, also those not begun] → As intended: nothing found is lost, and "Complete N cards"
  on the Cards page goes on.
- [Translating the examples makes finding words slower, and an answer without one of them fails the word] → The calls for a word stay one
  per model, and another enabled model takes over. Creating then asks for less.
- [The client sends back what the models answered, so a request can hold other texts] → Only a learner who may create decks can send it, who can
  write any text on a card anyway. The server checks the shape and works out the identifier itself.
- [An area keeps some texts of its page in memory] → A few short texts per area, gone with it.

## Open questions

- **Which word was found first?** Chosen: the one of the request confirmed first, and within a request the first in the model's answer, also when
  a later request is answered earlier. This is the order in which the page lists words.
- **Words still being found.** Chosen: the button counts the words found so far, beside "Loading regions". The specs hide it only for
  selected areas and while creating.
- **Two new words with the same German word but another meaning.** Chosen: both are created and have marks of the same name.
- **Adding fails as a whole**, for example while the database is away. Chosen: every word is listed in the dialog with the reason, besides the
  app's error notification. No card was added, so the button counts them again.
- **A PDF is replaced after words were found in areas of it and of another PDF together.** Chosen: the words count as long as an area of their
  request is left.
- **The source no longer holds vocabulary cards when the learner clicks.** Chosen: the request is refused and every word fails with its reason.
