# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Found words**: `POST /api/source-page/words` answers each word with its `translation`, which is `null` when every model failed or
  Translation has no primary model. The client shows such a word as one without a card. `wordsFor` in `found-words.ts` tells the words of a
  piece of text, `newWords` those that "Create N Cards" counts, which leaves the untranslated ones out already.
- **Kept words**: `SourceWordsProvider` keeps them around the whole app, so coming back to a page asks no model.
- **Creating cards**: `useCardCreation` adds drafts and completes them through `POST /api/cards/complete`. That makes the pictures by each
  model's image count, leaves out those beyond the daily limit, logs every call and gives the billing message as the reason of a failed card.
  `useDraftCompletion` has the billing alerts checked after every card.
- **Limit and counts**: `GET /api/image-limits/today` answers `{ "calls", "limit" }`, where the limit 0 is none, and
  `GET /api/image-model-settings` every image model with its `imageCount`. Both need `CreateDeck`, as finding words does.

So the server already does all that the specs ask of it. There is no new route, no changed payload and no migration.

## Goals / Non-Goals

**Goals:** tell a failed word from a new one, and tell before the click that the pictures do not fit today's limit.

**Non-Goals:** the limit is not reserved for the cards, nor checked by the server when drafts are added: completing handles a limit reached
meanwhile. No change for remembering areas (F88) or for similar cards (F89).

## Decisions

### Words that could not be translated

- **A word has one of three states**, `WordStatus = "card" | "new" | "failed"`, told by `statusOf(words)` in `found-words.ts` for one word or for
  all words of a piece: "card" when all have one, else "failed" when any was not translated, else "new". `statusDescriptions` gives the text of
  each and replaces `noCard` and `existingCard`. Reason: the piece, the button and its list follow the same rule, which then exists once.
- **`PieceKind` goes.** `PrintedPiece` takes its colours from the status, and fills the frame when the piece can be clicked, which is when it
  stands for several words or for one with a card. Reason: with a third status, kinds that mix both would be six.
- **Look**: a failed word has the theme's `destructive-soft` text and a dashed `destructive` frame, in the list of a button only that text.
  Reason: these are the tones for errors, and the dashes tell it apart without colour. It stays a `mark`, and is no link.
- **A failed word gives way to its translation.** `wordsFor` leaves out an untranslated word when the piece also stands for the same word with a
  translation, before it lists words once per card. Reason: this is a rule about one piece, so nothing that is kept has to change, and the order
  of the requests does not matter. Words are compared as they are, as `giveSameCard` does.

### Room in the daily image limit

- **`useImageRoom(newWords, visit)`**, the new `source-pages/useImageRoom.ts`, tells the button all it needs:
  `{ isUnknown, shortage }`, where `shortage` is `{ calls, limit, needed }` or `undefined`. `needed` is the number of examples of the new words times
  the sum of all image counts. There is a shortage when `limit > 0`, `needed > 0` and `calls + needed > limit`.
- **One query reads today's calls and the counts together**, with `Promise.all`. `usage-limits/api.ts` and `image-model-settings/api.ts` each export
  the function that fetches theirs, which their own queries use, too. Reason: one check has one outcome, so it fails with one notification.
  Alternative: a route that answers the room. It would repeat two routes, and the words are only known to the client.
- **When it checks**: the query is enabled while there are new words, and
  - its key has the `visit`, the source, page and PDF of the address, so opening a page checks again. The result before stands in meanwhile;
  - `refreshImageRoom(queryClient)` is awaited with the source's cards in `useFindWords`, before the words are shown, and in
    `useCardCreation`, before `isCreating` ends;
  - `gcTime: 0` forgets it with the page viewer, so coming back from the settings or the usage log starts anew;
  - `refetchOnWindowFocus: false`. Reason: after work in another tab the learner can still create the cards, as the specs want.
- **Reader accounts**: a learner who may not create decks cannot find words, so nothing is asked for them and nothing is refused.
- **Failure**: the query is not `silent`, so the app's notification gives the server's reason. After a failed check `shortage` is `undefined`, also when
  an earlier one had a result, and the button is available.
- **Before the first answer** (`isUnknown`) the button is unavailable without a text. Reason: a quick click must not pass the check. Later checks leave the
  button as it was until they are answered.
- **`useDailyImageLimit` stays as it is.** Reason: it tells another thing, that no picture at all can be made, and ignores failures on purpose.

### The button

- `SelectionBar` gets `room` and shows "Create N Cards" disabled with a paragraph "Daily image limit reached (5/10 used, 6 needed)", which also describes
  the button (`aria-describedby`), as on the page of cards in review. Reason: a tooltip would need pointing.
- The text is before the button in the bar, which wraps: on a phone each has its own line, within the height the bar already reserves at the end of
  the page (`h-32`, `sm:h-20`). The step checks this in both sizes with the indicator "Loading regions" beside them.

### External services and test helpers

- The AI mock needs no change: `answerWords`, `answerDrafts`, `findNoSpeakers`, `answerScenes`, `drawPicture` and `refuseWork` arrange all answers, and
  `setImageLimits`, `setImageCounts` and `rememberPictures` the rest.
- A failed check is arranged with `page.route` on `/api/image-limits/today`, answered with 503 and `{ "error": "Service unavailable" }`. Reason: pausing the
  database would fail finding words, too.
- `test/page-areas.ts` gets `failedTranslation`, the third description, and `expectMarked` takes the pieces that `failed`. `findAberAndSelectAbsender` has
  "aber" translated.
- The tests of finding words that expect "Card does not exist" enable Translation and arrange translations with `findTranslated`. Those that are about the
  request only stay without.
- `setDailyLimit` and `clearTodaysLogs` of `card-images.ui.test.ts` move to the new `test/image-limits.ts` and change the page they are on, without going
  to it, as here the app must not be loaded anew.

## Scenario coverage

All are `ui` tests in `test/tests/`. `failed` is the new `failed-words.ui.test.ts` and `limit` the new `image-room.ui.test.ts`; `creating` is
`creating-cards.ui.test.ts`, `words` is `page-words.ui.test.ts`, `across` is `areas-across-pages.ui.test.ts` and `existing` is `existing-cards.ui.test.ts`.

New scenarios:

| Scenario | Test |
| --- | --- |
| A second try translates the word | failed: "a second try translates the word" |
| A later failure does not take the translation away | failed: "a later failure does not take the translation away" |
| Coming back does not try again | failed: "coming back does not try again" |
| A model with the count zero makes none | creating: "a model with the count zero makes no pictures" |
| Pictures are in the usage log | creating: "the pictures are in the usage log" |
| The pictures just fit | limit: "creates cards whose pictures just fit" |
| One picture too many | limit: "one picture too many makes creating unavailable" |
| The counts of all image models are added up | limit: "adds up the counts of all image models" |
| Words of all pages need pictures, words with a card do not | limit: "counts the pictures for the new words of all pages" |
| No pictures needed | limit: "without image counts the limit does not matter" and "without examples the limit does not matter" |
| No daily limit | limit: "without a daily limit there is always room" |
| The reason on a phone-sized screen | limit: "the reason is readable on a phone" |
| The limit is used up by creating cards | limit: "creating cards uses up the limit" |
| Raising the image limit or clearing the log makes room | limit: "raising the limit makes room" and "clearing the log makes room" |
| The room cannot be checked | limit: "cards can be created when the room cannot be checked" |
| A picture was made in another tab | limit: "creates the cards when the limit is reached after the check" |
| Translating a new card is refused | creating: "names billing as the reason when translating is refused" |
| Pictures of a new card are refused | creating: "a picture refused for billing reasons does not fail its card" |
| One of two words is not translated | failed: "a piece says when one of its words is not translated" |
| No word is translated | failed: "marks every word when none is translated" |
| One word is not translated | failed: "marks the word that is not translated" |
| No model for Translation | failed: "marks the words without a model for Translation" |
| Translating is refused for billing reasons | words: "shows the billing alert when translating is refused" |

Scenarios of the modified requirements that have a test, which then arranges the translations the scenario now names:

| Scenario | Test |
| --- | --- |
| Two areas are one request | words: "two areas are one request with their pictures" |
| The PDF shown is read | words: "reads the PDF shown, not the one opened last" |
| Areas of different pages are one request | across: "areas of two pages are one request" |
| The order of selecting counts, not that of the pages | across: "pictures are in the order of selecting" |
| Areas of two PDFs of a source | across: "areas of two PDFs are one request" |
| The models take a while | words: "the page stays usable while words are being found" |
| Turning the page while the models are being asked | across: "words found while another page is shown are there on return" |
| A translation takes a while | existing: "words appear together once all are translated" |
| Drag to select words highlights matching words | words: "highlights the words found" |
| A found word that is also printed elsewhere | words: "a word printed elsewhere is not highlighted there" |
| Printed hints are ignored | words: "ignores printed hints and case" |
| One piece, two words | words: "a piece for several words lists them" |
| One of two words has a card | existing: "a piece for several words links those with a card" |
| Both words have a card | existing: "a piece whose words all have a card says so" |
| Drag to select multiple areas highlights matching words | words: "finds the words of further areas" |
| A known word is not highlighted | words: "leaves out known words" |
| A known noun with its article | words: "leaves out a known noun with its article" |
| Word extraction only uses enabled models | words: "asks every enabled model and no other" |
| The primary model's words count | words: "the primary model's words count" |
| Another model takes over | words: "another model takes over from the primary one" |
| A second try succeeds | words: "an area can be selected again after a failure" |
| A failed request over two pages | across: "a failed request leaves no areas on any page" |
| Selections persist across page navigation | across: "a selected area is kept while turning pages" |
| Confirmed areas persist when finding words on the next page | across: "words found stay on their page while more are found on the next" |
| Going to a page by its number | across: "a selected area is there again when going to its page by number" |
| Another PDF of the source | across: "each PDF of a source shows its own areas" |
| Coming back from the cards | across: "areas and words are there again after visiting the cards" |
| Another source has its own areas | across: "another source has its own areas" |
| A wider page follows | across: "areas fit pages of different sizes" |
| A word printed on both pages | across: "a word found once is highlighted in the areas of both pages" |

- "finds words without a model for Translation" (`words`) and "a word that is not translated has no card" (`existing`) are replaced by tests in `failed`.
- Scenarios with "each of these in turn" are two tests, as the second case needs a fresh state.
- Unit tests: `found-words.test.ts` gets cases for `statusOf` and for a failed word beside its translation in `wordsFor`. The sum in `useImageRoom` is
  proven by the tests of `limit` and needs none.

## Risks / Trade-offs

- [Work elsewhere can use up the limit between the check and the click] → The server checks before each picture, so the limit is never exceeded. The cards
  are completed with fewer pictures, as the specs say.
- [Turning pages with new words asks the server two small questions more] → Only while there are new words.
- [A failed check is reported again on each page opened while it keeps failing] → Each is a check of its own, and the learner can still create cards.
- [Many tests change their arrangement in one step] → They need a model for Translation as soon as failed words are marked. What they check stays.

## Open questions

- **How a failed word looks.** Chosen: the theme's error tone with a dashed frame.
- **The button before the first check is answered.** Chosen: unavailable, without a text. The specs only tell what happens once it is known or has failed.
- **No new words.** Chosen: nothing is checked, as there is no button. A failing check is then not reported either.
- **Returning to the browser tab.** Chosen: not a reason to check, as the specs list when it is up to date and want the button still available after a
  picture was made in another tab.
- **The same word in another case or with other spaces** in two answers. Chosen: another word, as where words are listed once today.
