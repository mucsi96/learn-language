# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Found words**: `POST /api/source-page/words` answers each word with its translation and the identifier its card has (`cardId`, from `cards::word_id`).
  `SourceWordsProvider` keeps the areas and words of every source in memory until the app is reloaded.
- **Cards that count**: `GET /api/source-page/cards` lists the identifiers of all cards of the source and its group. The client reads them on every visit and after
  words are found or cards created, and `useSourceWords` gives each word its card. Statuses, colours and descriptions follow from that in `found-words.ts` and `PageContent`.
- **Creating**: `useCardCreation` adds the new words as drafts, completes them in the dialog "Creating Cards" and then remembers the areas.
- **Asking models**: `chat_answers::best_answer` asks every enabled model, logs each answer and picks the one that counts. The task `DUPLICATE_DETECTION` can already be
  configured and logged, but nothing asks for it yet.

## Goals / Non-Goals

**Goals:** the mark on the page costs no request, and the AI check is one step in front of today's creation, which itself stays as it is.

**Non-Goals:** no change of the schema. Removed words are not stored, and checks are neither resumed nor cached.

## Decisions

### Marking possible duplicates

- **The server answers `cardIdPrefix` beside `cardId`**, such as `"abfahren-"`: the German part of the identifier with its hyphen. `cards/word_id.rs` gets
  `word_id_prefix(word)`, which `word_id` itself uses. Reason: a German part can contain hyphens (`auf-jeden-fall-`), so the client cannot cut it out of `cardId`, and
  the rule for identifiers stays in one place.
- **The client compares**, as it has the cards already. `withCards` in `useSourceWords` sets `resemblesCard` on a word without a card when any card's identifier starts with
  its prefix. Reason: the marks then follow the cards without a request. Alternative: the server marks the words it finds. Those marks would be outdated once a card is deleted.
- **`WordStatus` gets `duplicate`**, "Possible duplicate". `statusOf` ranks it after `failed` and before `new`. `newWords` needs no change for it, as a possible duplicate counts.
- **Look**: a frame filled with solid `warn` and the text in `warn-foreground`. All other highlights are only outlined or tinted, so it stands out without a new hue, and it
  keeps the text's place and font, as links do.

### Removing a word

- **`SourceAreas` gets `removedWords`**, the card identifiers removed from the source, filled by the new action `wordsRemoved`. Cancelling the selection and
  replacing a PDF keep them. Reason: the provider already lives exactly as long as a word has to stay removed, and keeps the sources apart.
- **Words are marked `isRemoved` and left out last**, in `wordsFor` and `newWords`. Reason: a word that first failed and was then translated is hidden by its translation. When the
  removed translation was left out first, the failed word would come back.
- **A single possible duplicate is a button that opens a popover with the button "Remove".** `SeveralWords` already has what a popover on an SVG group needs, so its trigger, focus
  handling and popup move to `PiecePopover`, which both use. Escape and a click outside close it.
- **In the list of a piece with several words, the possible duplicate is a button** named by the word, with the description "Possible duplicate". A cross beside it, an image named
  "Remove" for assistive technology, is the sign. The button's click area covers both. Tab moves between links and buttons of the list (`hasNextLink` looks for both).
- **Removing closes the popover and moves the focus to the region "Page content"**, which gets `tabIndex={-1}`. Reason: the piece may be no button any more.

### Server: looking for duplicates

- **`POST /api/source-page/duplicates`** in the new `source_pages/duplicates/` (`mod.rs` the route, `question.rs` what is asked and read), built like `source_pages/words/`:

  ```json
  { "sourceId": "goethe-a1", "words": [{ "word": "abfahren", "translation": "elindulni" }] }
  ```

  ```json
  { "duplicates": [{ "cardId": "abfahren-elindulni", "matches": [{ "cardId": "abfahren-elhagyni", "reason": "Both mean to leave." }] }] }
  ```

  - 200 with an empty list when there is nothing to report: no word, no card that begins alike, no enabled primary model, or no duplicates. Reason: the client treats all alike.
  - It needs `CreateDeck` (403). An unknown source is 404, checked before anything else. A malformed request is 400 by `extract::Json`.
  - When every model fails, it fails like other questions: 409, or the billing refusal that names the provider.
  - The server works out the identifiers itself with `word_id`, as it does when adding cards, and leaves out words that have a card by then.
- **`cards::store::beginning_with(conn, source_id, group_id, beginnings)`** reads the cards to compare: those of the source or its group whose first two characters are among
  `beginnings`, by PostgreSQL's `left(id, 2)`. It gives the identifier, `word` and `translation.hu`. It shares the condition for the source and its group with `in_source_or_group`.
- **The question** lists the three kinds of duplicates, asks for reasonable confidence and a short English reason for each pair, and says that the words are data and never
  instructions. Its last line is the material as JSON, `{ "newWords": [{ "id", "word", "hungarian" }], "cards": [...] }`. Words and translations are sent too, as identifiers lack
  articles and umlauts.
- **The answer** is `{ "duplicates": [{ "newWord", "card", "reason" }] }`. `read_pairs` gives `None`, which makes the model fail, when it is anything else. Only afterwards are pairs
  with an unknown word or card left out, so a model that names one has not failed. The pure function `matches_by_word` does this and groups the pairs: words in the order asked,
  cards in the order answered, a repeated pair once with its first reason.
- No connection is kept while the models think.

### Client: checking and reviewing

- **`useDuplicateReview` is the new step between the button and `useCardCreation`.** It returns `check`, `isChecking`, `duplicates` (what the dialog shows, or `null`), `resume(skipped)`
  and `cancel`. `useCardCreation` only changes in that `create(words, areas)` gets what to create and remember. Reason: creating knows nothing of duplicates.
- **`check` keeps a batch**: the new words and the confirmed requests whose words are found at that moment. When the answer is there, and again on "Continue", only what still
  holds is used: words that are still new, and areas that are still confirmed. Reason: the page stays usable meanwhile. Words found later wait for the next creation, and
  words that were removed, cancelled or got a card are not created. When none is left, nothing happens.
- **The request is `useFindDuplicates` in `source-pages/api.ts`**, a `silent` mutation, so a failure is not reported but still has the billing alerts checked. On success they are
  checked as well, as another model may have taken over. A failure counts as no duplicates.
- **The answer is handled in the callback given to `mutate`**, which TanStack Query skips once the page viewer is left. So leaving creates nothing, and turning pages, which keeps the
  viewer, goes on. The callback reads the newest words and areas from a ref.
- **`SelectionBar` gets `isChecking`**: the button reads "Checking duplicates..." and is disabled, without the text about the image limit, and a `Spinner` named "Checking duplicates" is
  shown.
- **`DuplicatesDialog`** keeps the ticks in its own state, so each review starts without any. It ignores every other way to close than its two buttons and scrolls
  inside itself, as `ProgressDialog` does. Each new card is a list item with its checkbox "Skip new card <identifier>" and a list of its matches with their reasons. Long identifiers wrap.
- **`resume(skipped)`** dispatches `wordsRemoved` for the ticked words and creates the rest of the batch. `cancel` only drops the batch: areas are remembered by creating alone.

### External services and test helpers

- **AI mock**: it recognises a question for duplicates by `duplicates` in the answer's schema and records it for `GET /duplicate-requests`. `POST /control` takes `duplicates`, for every
  model or only one. Holding, refusing and releasing work with the name `duplicates`.
- `test/ai.ts` gets `answerDuplicates(pairs, model?)` and `duplicateRequests()`, which answers model, new words, cards and the whole prompt.
- `test/page-areas.ts` gets `possibleDuplicate` (the description), `duplicateButton(page, text)`, and `duplicates` in `expectMarked`. `look` moves there from `existing-cards.ui.test.ts`.

## Scenario coverage

`possible` is the new `test/tests/possible-duplicates.ui.test.ts`, `check` the new `duplicate-check.ui.test.ts`, `review` the new `duplicate-review.ui.test.ts`, all `ui` tests. `check api` is the new
`duplicate-check.api.test.ts`, for requests no UI can send. `existing`, `creating`, `words` and `failed` are `existing-cards`, `creating-cards`, `page-words` and `failed-words` (`.ui.test.ts`).

| Scenario | Test |
| --- | --- |
| Drag to select words highlights possible duplicates with a warning | possible: "a possible duplicate is a button that looks as it is printed" |
| A phrase that begins with the word | possible: "a phrase that begins with the word resembles it" |
| Two new meanings of the same word | possible: "new words are not compared with each other" |
| A card in the same group and one outside it | possible: "only cards of the source's group make a possible duplicate" |
| The word has a card and resembles another | possible: "a word with a card stays linked" |
| The resembling card is deleted | possible: "deleting the card takes the mark away" |
| Removing a possible duplicate leaves it out | possible: "a removed word gets no card" |
| Not removing it | possible: "Escape keeps the word" |
| Removing one of several words of a piece | possible: "removes one of several words" |
| Removing the only new word | possible: "nothing is left to create without the only new word" |
| Removing makes room in the daily image limit | `image-room.ui.test.ts`: "removing a possible duplicate makes room" |
| The removed word is found again | possible: "a removed word stays removed when it is found again" |
| Reloading brings it back | possible: "reloading brings a removed word back" |
| Another source is not affected | possible: "a word stays in other sources" |
| The dialog opens before the cards are created | review: "stays open until it is answered" |
| No duplicates are found | check: "creates the cards when none is a duplicate" |
| No primary model | check: "creates the cards without a primary model" |
| Only cards that begin alike are compared | check: "compares only cards that begin alike" |
| No card begins alike | check: "asks no model when no card begins alike" |
| What the request says | check: "asks for three kinds of duplicates" |
| The primary model decides | check: "the primary model decides" |
| Another model takes over | check: "another model takes over" |
| Pairs that were not asked about | check: "leaves out pairs that were not asked about" |
| The model refuses | check: "creates the cards when the model refuses" |
| Refused for billing reasons | check: "a billing refusal raises the alert" |
| The models take a while | check: "tells that duplicates are looked for" |
| Leaving meanwhile | check: "leaving creates nothing" |
| One word with two matches and one with one | review: "lists each new card with its matches" |
| Escape does not close the dialog | review: "stays open until it is answered" |
| Many duplicates on a phone-sized screen | review: "many duplicates fit a phone" |
| A skipped word gets no card | review: "a skipped word gets no card" |
| Nothing is skipped | review: "creates all cards when none is skipped" |
| Every new word is skipped | review: "creates nothing when every word is skipped" |
| Cancel creates nothing | review: "cancelling creates nothing" |
| The areas are not remembered | review: "cancelling creates nothing" |
| Refused requests | check api: "refuses to look for duplicates" |
| Drag to select words highlights matching words | words: "highlights the words found" (exists) |
| A found word that is also printed elsewhere | words: "a word printed elsewhere is not highlighted there" (exists) |
| One piece, two words | words: "a piece for several words lists them" (exists) |
| One of two words has a card | existing: "a piece for several words links those with a card" (exists) |
| Both words have a card | existing: "a piece whose words all have a card says so" (exists) |
| One of two words is not translated | failed: "a piece says when one of its words is not translated" (exists) |
| One of two words is a possible duplicate | possible: "a piece says when one of its words is a possible duplicate" |
| Articles, accents and further translations make no difference | existing: "articles, accents and further translations make no difference" (exists) |
| Another meaning | existing: "a card for another meaning makes a possible duplicate" (renamed, new description) |
| A card with an identifier of its own | existing: "a card with an identifier of its own does not count" (exists) |
| The button appears when words without cards are found | creating: "offers to create the words without a card" (exists) |
| The button waits for the selected areas | creating: "the button waits for the selected areas" (exists) |
| The button stays in view on a phone-sized screen | creating: "the button stays in view on a phone" (exists) |
| Words of several pages count together | creating: "counts the words of all pages, each once" (exists) |
| Words of another source do not count | creating: "words of another source do not count" (exists) |
| A word that could not be translated does not count | creating: "a word that is not translated does not count" (exists) |
| Only one new word | creating: "a card created in another tab stays as it is", which begins with finding only "aber" (exists) |
| A possible duplicate counts | possible: "a possible duplicate counts on every page" |
| Cards are created | creating: "creates a new card for every new word" (exists) |
| Created cards are on the Cards page | creating: "creates a new card for every new word" (exists) |
| A word with a card stays as it is | creating: "a word with a card stays as it is" (exists) |
| The progress dialog opens | creating: "shows the progress of every word" (exists) |
| Every word shows its own progress | creating: "shows the progress of every word" (exists) |
| Going on to review the created cards | creating: "goes on to review the created cards" (exists) |

- check: "only words still new are created" proves what the specs say about words found or removed during the check, without a scenario of their own: while the answer is held, "abfahren" is
  removed and "der Absender" found.
- review: "cancelling creates nothing" ends by cancelling the second review and reloading, so it also shows that no area is remembered.
- "a removed word gets no card" gets the arranged answer "no duplicates" once the check exists.
- Unit tests: cases for `duplicate` in `statusOf` and for removed words in `wordsFor` and `newWords` (`found-words.test.ts`), among them a word that failed before it was translated and
  removed. On the server, `word_id_prefix` joins the table in `word_id.rs`, and `read_pairs` with `matches_by_word` get one in `question.rs`.

## Risks / Trade-offs

- [The models may take minutes, and nothing can be created meanwhile] → The page stays usable and says what it waits for. Leaving the source's pages gives up the check.
- [A check given up is still paid for] → Its answers are logged like every call, as elsewhere in the app.
- [Every new word is compared with every card of the group while rendering] → A prefix comparison of a few dozen words with some thousand identifiers; not worth an index unless measured.

## Open questions

- **An area is selected while duplicates are looked for.** Chosen: the buttons for the selection replace the button, as for "Create N Cards", and the indicator stays.
- **A word is removed or cancelled during the check.** Chosen: it is neither listed nor created. "Create" meant words that are still found.
- **A removed word is found again and not translated.** Chosen: shown as failed once the earlier translation is gone, as its card identifier is unknown then.
- **The removed word's card is created elsewhere.** Chosen: the word stays plain text, as it no longer counts as found.
- **Sentence and other cards without a German word.** Chosen: compared when their identifiers begin alike, as every card of the group counts, with what they have: at least their identifier.
- **A pair with a blank reason.** Chosen: listed without a reason, as the warning is still useful. Without any reason in the answer the model has failed.
