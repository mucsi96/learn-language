# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Finding words**: `source_pages/words` asks the Extraction models through `chat_answers::best_answer`, leaves out known words and
  answers `{ "words": [{ "word", "forms", "examples" }] }`.
- **Translating**: `cards/completion` has the question for the Hungarian translation of a word with its examples, and the check of
  its answer. Both are private to it.
- **Card identifiers**: `ebook_dictionary/identifiers.rs` has `card_id(word, translation)`, the rule the specs refer to.
- **Client**: `SourceWordsProvider` keeps the areas and found words of every source until the app is reloaded. `useSourceWords` is the
  page viewer's way to them, `wordsFor` tells which words a piece stands for, and `PrintedPiece` and `SeveralWords` show them.
- **Leaving a card**: `useDeleteCard` goes back in the history only when the card was opened from the Cards page.

A card's identifier is unique across all sources, so an identifier belongs to at most one card.

## Goals / Non-Goals

**Goals:** the identifier a found word gives is worked out once, when the word is found. Which of these identifiers have a card is
asked anew whenever it matters, in one way for new words and for those found earlier.

**Non-Goals:** no table, column or migration. Translations are logged as AI calls but not kept for creating cards. No button that
creates cards (F86), no mark for a word whose translation failed (F87), no search for similar cards (F89).

## Decisions

### Server: translating the found words

- **`POST /api/source-page/words`** answers each word with `"cardId"`: the identifier that the word and its translation give, or `null`
  without a translation. Request, status codes and the other fields stay. Reason: the client needs nothing else of the
  translation, and the rule for identifiers stays in one place.
- **Order of work** in `words::find`: as today up to leaving out the known words. Then it reads the models of Translation, gives
  the connection back and translates all words at the same time. It answers when each is translated or has failed. Reason: known
  words cost no translation, and the words of a request appear together.
- **A failed translation is no error.** Without an enabled primary model of Translation no model is asked and every `cardId` is `null`.
  When all models fail for a word, only its `cardId` is `null`. `best_answer` already logs the failures, and the AI client already
  remembers a billing refusal.
- **`cards::hungarian_translation(ai, pool, models, word, examples) -> Result<String, AllFailed>`**, in `cards/completion/mod.rs`, asks
  `questions::word_translations` for the word alone, with all its examples as context. Reason: it is the same question under the same
  rules, and languages and prompts stay private. Alternative: moving the questions to a module of their own, which would move more
  code for one more caller.
- **`card_id` moves to `cards/word_id.rs`** with its unit test, as `cards::word_id(word, translation)`. `ebook_dictionary` keeps `source_id`.
  Reason: two features now need the rule, and it is about cards.
- `FoundWords` stays what a model answers. The response has a type of its own in `words/mod.rs`, which flattens a found word and adds
  `card_id`.

### Server: the cards that count

- **`GET /api/source-page/cards?sourceId=<id>`** answers `[{ "id", "sourceId" }]`: every card of the source and, when it is in a group, of
  all sources of the group, whatever its type, page and readiness, in no particular order. It needs `CreateDeck`, as the page
  viewer does (403), and answers 404 for an unknown source.
  - Reason: the answer does not depend on the words found, so the client keeps one list per source and reads it again when needed.
  - Alternative: sending the identifiers of the found words. The answer would be smaller, but each further word would make it
    another question, and the marks shown before would vanish until it is answered.
  - The type is not filtered, as the specs only ask for a card with the identifier.
- **`cards::store::in_source_or_group(conn, source_id, group_id)`** joins `cards` with `sources` and keeps those of the source or of the group.
  The handler is in `source_pages/mod.rs` and gets the group through a small `pub(crate)` function of `sources`, next to `word_layout`.

### Client: which words have a card

- **`FoundWord`** in `source-pages/api.ts` gets `cardId: string | null`. It is kept with the word in `SourceWordsProvider`.
- **`useSourceCards(sourceId, enabled)`** in `source-pages/api.ts` is a query for the list above, as a `Map` from a card's identifier to its source's.
  - It is enabled while the source has confirmed areas, so other visits of a page cost nothing.
  - `gcTime: 0` forgets the list when the viewer is left, so coming back never shows marks from before. While the viewer stays
    open, the app's defaults apply: returning to the browser tab reads it again.
- **`useFindWords`** invalidates this query in `onSuccess` and waits for it before the words are handed on. Reason: new words appear
  together with their marks, and a card added meanwhile counts. It also calls `refreshBillingIssues`, as the work can succeed although
  a provider refused, which no failed request tells.
- **`useSourceWords`** joins the two: each word it gives to the page has `card: { id, sourceId } | null`. Until the cards are known, a request
  has no words to show. `isFinding` is a value of its own, true while a request waits for the models. Reason: a failed
  reading of the cards must not leave "Loading regions" on the page for good.
- **`wordsFor`** returns these words instead of texts, each once by `cardId`, or by the word itself without one. It stays a pure function.

### Client: how they are shown

- **One word with a card**: `PrintedPiece` puts the frame and the text in an `AppLink` inside the piece's group, with the address from
  `cardPagePath(card.sourceId, card.id)` and `aria-description="Card exists"`. Inside an SVG, React makes it an SVG link, which has the role
  `link`. The `text` element keeps every attribute, so place, font and size cannot change.
- **Colours**: `stroke-success-soft` and `fill-success-soft`, where a word without a card has `stroke-warn` and `fill-warn-soft`. Both are tokens of
  the theme. The link shows the keyboard focus on its frame, as the button for several words does.
- **Several words**: `SeveralWords` lists a word with a card as an `AppLink` in its list item, and any other as today. The button has the
  description and the colours of "Card exists" only when all its words have a card.
- **Keyboard in the list**: Tab and Shift+Tab move between its links. Past the last or before the first one, and in a list without
  links, they close the list and go on from the button, as today. Reason: the popover cannot give the focus back to an SVG group.
- **Nothing to create**: there is no button that creates cards yet, so nothing is built. The test keeps the rule for F86, which
  can tell from `card` whether a word is new.

### Client: back from a deleted card

- The history state `fromCardsPage` becomes `backAfterDelete`, set by the Cards page and by the links above. `useDeleteCard` then goes back to
  whichever page set it. Reason: `card-editing` already asks for the page the card was opened from. The study page sets
  nothing, as today.

### External services and test helpers

- The AI mock needs no change: `findWords` arranges the words, `answerDrafts({ hungarian: { ... } })` the translations, for all models or one.
  `holdAnswers` and `refuseWork` take a word as their name, and `translationRequests` has the prompts.
- `test/db.ts`: `createPdfSource` takes a `groupId`, as `createSource` does.
- `test/page-areas.ts`: `existingCard` ("Card exists") next to `noCard`, and `wordLink(page, text)` for a link in the page's content.

## Scenario coverage

`existing` is the new `test/tests/existing-cards.ui.test.ts`, `words` is `test/tests/page-words.ui.test.ts` and `across` is
`test/tests/areas-across-pages.ui.test.ts`, all `ui` tests. Those marked "exists" stay as they are.

| Scenario | Test |
| --- | --- |
| Drag to select words highlights existing cards | existing: "a word with a card links to it" |
| Marks stay when more words are found | existing: "marks stay when more words are found" |
| Articles, accents and further translations make no difference | existing: "articles, accents and further translations make no difference" |
| Another meaning | existing: "a card for another meaning does not count" |
| A card with an identifier of its own | existing: "a card with an identifier of its own does not count" |
| Cards from other sources are not marked existing without a shared group | existing: "cards of a source without a shared group do not count" |
| Cards from sources in the same group are marked existing | existing: "cards of the same group count" |
| Another group does not count | existing: "cards of another group do not count" |
| Drafts and known cards count | existing: "drafts and known cards of other pages count" |
| Opening the card and coming back | existing: "opens the card and comes back to the words" |
| A card of another source in the group | existing: "opens a card of another source in the group" |
| Existing-card words keep the page text typography and dimensions | existing: "a linked word looks as it is printed" |
| Creating is not offered when all words have cards | existing: "offers nothing to create when every word has a card" |
| What is asked for | words: "asks for the translation of each word that is not known" |
| The primary model's translation decides | existing: "the primary model's translation decides" |
| Another model takes over the translation | existing: "another model takes over the translation" |
| One word is not translated | existing: "a word that is not translated has no card" |
| No model for Translation | words: "finds words without a model for Translation" |
| Translating is refused for billing reasons | words: "shows the billing alert when translating is refused" |
| The card was deleted | existing: "a deleted card is no longer linked" |
| The models take a while | words: "the page stays usable while words are being found" (exists) |
| Turning the page while the models are being asked | across: "words found while another page is shown are there on return" (exists) |
| A translation takes a while | existing: "words appear together once all are translated" |
| Drag to select words highlights matching words | words: "highlights the words found" (exists) |
| A found word that is also printed elsewhere | words: "a word printed elsewhere is not highlighted there" (exists) |
| One piece, two words | words: "a piece for several words lists them" (exists) |
| One of two words has a card | existing: "a piece for several words links those with a card" |
| Both words have a card | existing: "a piece whose words all have a card says so" |
| Word extraction only uses enabled models | words: "asks every enabled model and no other" (changed: also three calls for Translation) |
| The primary model's words count | words: "the primary model's words count" (exists) |

- `words api` (`test/tests/page-words.api.test.ts`) expects `"cardId": null` in "refuses to find words without permission to create decks",
  and gets "refuses to list cards without permission to create decks" and "refuses to list cards of an unknown source", which no UI can send.
- "a word with a card links to it" also checks that the colours differ. "a linked word looks as it is printed" compares the edges
  of the text and its computed font and letter spacing before and after.
- "a piece for several words links those with a card" also covers the keyboard in the list.
- Unit tests: `cards/word_id.rs` keeps the cases of the rule, and `found-words.test.ts` gets cases for listing words once by identifier.

## Risks / Trade-offs

- [A page with many words asks for many translations at the same time, and a provider may refuse some as too frequent] → Such a word is
  shown without a card and the server's log has the reason. A limit would make every page slower, so it waits until this is seen.
- [One slow translation holds back all words of its request] → As specified. "Loading regions" is shown, and other areas can be used.
- [The list of cards grows with the source and its group] → It has two short texts per card, and the Cards page already reads far more.
- [A model can translate a word differently from its card, such as "távozni" for "elindulni"] → As specified, this is another meaning.
  F89 adds the warning for similar cards.

## Open questions

- **Are the examples translated, too?** The specs ask for each word "with its examples as one request". Chosen: the examples are sent to
  show the sense, and only the word is translated, as nothing uses the others yet.
- **The cards cannot be read.** Chosen: the app's error notification, and the words are not highlighted until the list can be read, as
  "Card does not exist" could be wrong.
- **Coming back to the page.** Chosen: the words are highlighted once the cards are read again, a moment after the page, without "Loading
  regions", which is for the models.
- **The same word found twice, once without a translation.** Chosen: both are listed, as the specs compare identifiers and, only
  without a translation, words.
- **Deleting a card opened in another browser tab.** Chosen: as today, that tab goes to the Cards page. The page viewer reads the cards
  again when the learner returns to its tab.
