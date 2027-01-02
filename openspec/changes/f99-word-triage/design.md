# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Waiting words**: `word_triage/` keeps them in `word_import_candidates`. An upload locks its source with `sources::lock_word_triage`. `GET /api/word-triage` tells only the next word and how many wait.
- **Cards**: `NewCard::found_word` makes a vocabulary draft with the identifier of `word_id`, and `cards::store::add` leaves a card that exists as it is. `cards/completion` has the prompt for Hungarian translations.
- **AI calls**: `chat_answers::logged_answer` asks one model and logs its answer. `AppError::failed_ai_work` tells a billing refusal (402), after which the client checks the billing alerts, from other failures (502).
- **Client**: `WordTriagePage` shows the next word or `WordListDropzone`. Every failed mutation shows "An error occurred." with the server's reason. Mutations with the same `scope` run one after another, also after their page was left.

## Goals / Non-Goals

**Goals:** the next word never waits for the network; a decision is saved as a whole or not at all, and once.

**Non-Goals:** no undo, no trace of decided words, no counts kept after leaving the page (F100). No migration, crate, npm package, setting or container.

## Decisions

### Data model

- **No change to `schema.sql` and no migration.** A waiting word is a `word_import_candidates` row with the status `PENDING`, as now.
- **Saving a decision deletes the row.** Reason: nothing in this change reads decided words, and `source_id` and `lemma` are unique, so a row that stayed would be in the way of the same word in a later list. Alternative: a further status with `card_id` and
  `known_word_created`; undoing needs that, so it comes with F100.

### Server: the queue

`GET /api/word-triage?sourceId=` answers all waiting words, the next one first, and the upload answers the same as `queue`:

```json
[{ "id": 7, "lemma": "Geschichte", "article": "die", "wordType": "noun", "count": 25, "sentence": "Die Geschichte ist lang." }]
```

`article`, `wordType` and `sentence` are `null` when the word has none. `store::next_waiting` becomes `store::waiting`, with the same filter and order. Reason: the next word has to be there before a decision is saved, and one answer needs no rule for loading more.
Only the first sentence travels, so 15,000 words take about 3 MB. Alternative: the next few words and loading more on the way; that has to leave out words whose decision is still being saved.

### Server: deciding

| Route | Role | Answer |
| --- | --- | --- |
| `POST /api/word-triage/decisions?sourceId=`, body `{"wordId": 7, "decision": "KNOWN"}` or `"LEARN"` | `CreateDeck` | 204 |

| Refused when | Status |
| --- | --- |
| the word does not wait at this source: unknown, of another source, decided or expired; or there is no such source | 404 |
| the source is no word triage source | 400, as for the other routes |
| Translation has no enabled primary model | 409 "No primary chat model configured for Translation" |
| the provider refuses for billing reasons | 402 with the provider's reason |
| the model fails or gives no translation of the word | 502 "The word could not be translated" |

One route for both, as they differ only in what becomes of the word. The source is in the query, as an identifier can be empty. It lives in `word_triage/decisions.rs`, as `mod.rs` is about the queue and uploads.

- **Taking a word** is the step both share, inside a transaction: lock the source with `sources::lock_word_triage`, then `store::take(conn, source_id, word_id, now)` deletes the waiting row and returns whether there was one. No row means 404. Reason for the lock: uploads and deleting a
  source lock in the same order, so they cannot block each other for good, and of two decisions on a word the second finds no row.
- **Known**: take the word and add it with `known_words::add_word_alone(conn, word)`, in one transaction. That is what `POST /api/known-words/word` does today, made a function for both. It puts the word in lower case and keeps a known word as it is. The list's `article` is a field
  of its own, so it is never part of the word.
- **Learn**:
  1. Read the word and its first three sentences (404), and the primary model (409). Nothing is asked for a word that no longer waits.
  2. Ask the model, without a connection or transaction held.
  3. In one transaction, take the word and add the card with `cards::store::add`. A card that exists stays as it is, and the decision counts all the same.

  All three run in a task of their own. Reason: when the learner reloads the page, the handler is dropped, but the answer is paid for, so it is logged and used.
- **The card** is made by `NewCard::found_word` with page 1 and no forms. Its `models` becomes optional and is none here. Reason: it has the checks and the identifier already; the models are remembered for words found on pages only.

### Server: translating

`cards::primary_hungarian_translation(ai, pool, model, word, examples)` in `cards/completion` answers `WordTranslation { word, examples: Vec<Option<String>> }`. It asks `questions::word_translations`, so the rules are those of draft completion, in one request.

Reading the answer is new, as `read_translations` refuses an incomplete one: `read_word_translation(example_count, text)`, with unit tests. The first translation is the word's; without it, or when it is blank, there is no answer. The others belong to the sentences when there is one for
each, a blank one being none. With any other number no sentence gets one, because they could be mixed up.

### Client: the decisions (`word-triage/`)

- **`api.ts`**: `useWordQueue` gives `WaitingWord[]`. `useSaveDecision(sourceId)` is a mutation with the `scope` and `mutationKey` of the source, so decisions are saved in their order and go on after the page was left. On success it marks the known words, or the source's cards and the
  sources list, as outdated.
- **The queue is a snapshot**: `staleTime: Infinity`, and it is not asked for while decisions on this source are being saved (`useIsMutating`). Reason: a learner who leaves and comes back at once must not see words that are just being saved; the page shows "Loading word queue" for that moment.
- **`useTriage(sourceId, words)`** in `triage.ts` holds the decisions since the page was opened, in a reducer: `{ wordId, decision, status: "saving" | "saved" | "failed" }[]`. All else is derived:
  - the words left are those of the snapshot without a decision: the first is on the card, the next two are behind it, and their number is "Remaining";
  - "Known" and "New cards" count the decisions, whatever their status, and the progress is their share of decided and remaining words;
  - "Saving decisions…" shows while one is `saving`. "Unsaved decisions: N" shows while N are `failed`, also next to it. "All decisions saved" shows when there are decisions and all are `saved`.

  Each save is followed by its own promise (`mutateAsync`), as the callbacks of `mutate` are called for the latest one only. Reason for not reading the mutation cache: it forgets finished ones after some minutes, and it has those of an earlier visit.
- **Triage complete** shows when there are decisions and no word is left.
- **"Import another list"** is remembered as asked for, and an effect goes on once nothing is `saving`: read the queue again, then
  - with failed decisions, show the notification, and keep the saved decisions when words wait; without waiting words start afresh;
  - without failed ones, start afresh and forget the summary of the upload.

  The queue is read in both cases, as the snapshot still has the decided words. When reading fails, the app's notification shows and the button can be clicked again. The button shows a `Spinner` and is disabled meanwhile.

### Client: screens

`WordTriagePage` keeps the source, loading, failures and uploading. What shows while there are words or decisions moves to `TriageDeck.tsx`:

- **Counts**: "Known: N", "New cards: N" and "Remaining: N" in a row, and the shadcn `Progress` named "Triage progress", in whole percent.
- **`WordCard.tsx`**, the flashcard: a card of a fixed height whose content scrolls inside. Its content is a wrapper at least as high as the card, with the `h2`, the sentence and the details, and above them a transparent `<button aria-label="Flashcard" aria-pressed={turned}>` that fills the
  wrapper. Reason: headings inside a button are not read as headings; this way they are siblings, the whole card can be clicked, and a wheel or finger on the button scrolls the card. Word and sentence are in an `aria-live="polite"` element, as the focus stays where it is.
  - Turning changes the content at once. The component stays the same from word to word, so the focus does not get lost; every decision turns it back to the front.
  - Back: article and word, in `genderColors` of the gender that "der", "die" or "das" stands for; the word type; "N×" as `role="img"` with its name. The label becomes `WordTypeLabel` in `study/`, used by `VocabularyFaces` too. The list's word type is looked up in upper case in
    `wordTypeNames`.
  - Behind it up to two cards with the words that follow, slightly lower and narrower, `aria-hidden` and `inert`. They hold the word, so dragging the card aside shows what comes next.
- **Buttons** "I know this" and "Learn it" with their `aria-label`, and the line about the keys. Nothing is disabled while saving.
- **Save state**: "Saving decisions…" and "All decisions saved" as plain text, so they are not read out at every word, and "Unsaved decisions: N" in a `role="status"` that is always there.
- **Triage complete**: `Empty` with the heading, the counts, the link to `cardsPagePath(sourceId, "draft")` and the button, with the save state below.
- **On a phone** long words wrap (`wrap-anywhere`), and the page's section clips sideways (`overflow-x-clip`), so a dragged card never widens the page.

### Client: swiping and keys

- **`useSwipe.ts`** follows the pointer with pointer events on the "Flashcard" button: the main mouse button or the first finger, with pointer capture. `touch-action: pan-y` leaves moving up and down to the browser, which then cancels the pointer, and that puts the card back. From 24 pixels
  the card shows "Known" or "Learn", at 110 on release it decides. Once the pointer was 8 pixels away, the click that follows is ignored, also when it came back. Returning is animated, unless the learner prefers reduced motion. Alternative: dragging with Motion; the click would still have
  to be told apart, and the rest is a few lines.
- **`triage-keys.ts`** listens on the window like `useStudyKeys`. A press with Ctrl, Alt or Command, a repeating one (`isPlainPress`) and one inside an open menu are left alone, and so is Enter on a button or link; the selector for that is exported from `studyKeys.ts`. Space needs
  nothing, as the flashcard is a button.

### Test helpers

The mock AI needs no change: `answerDrafts({ hungarian })` translates, `holdAnswers` makes the model slow and `refuseWork` refuses.

- `test/db.ts`: `waitingWordIds(sourceId)`, for requests no UI sends.
- `test/word-triage.ts`: locators of the card, counts and buttons, `failDecision(page)` for one failing save with `page.route`, and `swipe(page, by)` with the mouse. A slow product is `holdBack` on the decisions.

## Scenario coverage

Tests in `test/tests/`: `waiting` is `waiting-words.ui.test.ts`, `upload` is `word-list-upload.ui.test.ts` and `api` is `word-triage.api.test.ts`, which exist. New are `deciding` (`word-decisions.ui.test.ts`), `learning` (`words-to-learn.ui.test.ts`), `saving`
(`saving-decisions.ui.test.ts`) and `card` (`word-flashcard.ui.test.ts`).

| Scenario | Test |
| --- | --- |
| What the area shows | upload: "the page of a source without waiting words" (exists) |
| Dropping files | upload: "the first of several dropped files counts" (exists) |
| The same file again after correcting it | upload: "takes the same file again after it was corrected" (exists) |
| The most frequent word is next | waiting: "the most frequent word is next" (exists) |
| Words that are equally frequent | upload: "the first in the alphabet comes first among equally frequent words" (exists) |
| A word that becomes known keeps waiting | waiting: "a word that becomes known keeps waiting" (exists) |
| The card flips to reveal the article on the back | card: "turning the card reveals the article" |
| Count and word type | card: "the back shows the count and the word type" |
| Each article has its colour | card: "each article has its colour on the back" |
| The stack gets smaller | card: "the stack behind the card gets smaller" |
| Triages an imported word list into known words and draft cards | deciding: "triages a word list into known words and draft cards" |
| Going on after a reload | deciding: "goes on after a reload" |
| The next word does not wait for the model | learning: "the next word does not wait for the model" |
| A noun is added without its article | deciding: "a known noun is added without its article" |
| The word is known by then | deciding: "a word that is known by then stays as it is" |
| What the draft card holds | learning: "a word to learn becomes a draft card" |
| A word without sentences | learning: "a word without sentences becomes a card without examples" |
| Only the primary model is asked | learning: "only the primary model is asked" |
| A card of another source | learning: "a card of another source stays as it is" |
| No model for Translation | learning: "without a model the word keeps waiting" |
| A billing refusal raises the alert | learning: "a billing refusal raises the alert" |
| Incomplete answers | learning: "a word needs its translation, a sentence does not" |
| From the triage to a card in review | learning: "a draft of the triage is completed like others" |
| Swiping left and right | card: "swiping decides" |
| Letting go too early | card: "letting go too early decides nothing" |
| Keyboard shortcuts decide candidates | card: "the arrow keys decide" |
| Letters, Space and Enter on a button | card: "letters decide, and Space and Enter do what the focus says" |
| Counting decisions | saving: "counts the decisions" |
| Deciding faster than saving | saving: "saves one decision after another" |
| Leaving the page while decisions are being saved | saving: "goes on saving after the page was left" |
| A decision that fails to save keeps the word in the queue | saving: "a decision that fails keeps the word" |
| Opening the page again | saving: "a failed decision is asked again after a reload" |
| After the last word | deciding: "sums up after the last word" |
| A second list | deciding: "takes a second list" |
| Words come back | saving: "words of failed decisions come back" |
| A word that was decided before | deciding: "a word decided before can wait again" |
| The same word in two tabs | saving: "a word is decided once" |
| A long word and a long sentence | card: "a long word and a long sentence fit a phone" |
| Deciding requires permission to create decks | api: "refuses decisions without permission to create decks" |
| A word of another source | api: "refuses decisions on words that do not wait at the source" |

Further tests: saving "waits for decisions still being saved when the page is opened again"; unit tests of `read_word_translation`. The tests that read the queue in api, and "takes the words of a whole novel" in upload, cover the new answer.

## Risks / Trade-offs

- [The queue of a novel is about 3 MB on every visit] → It is asked for once per visit. The test with 15,000 words shows whether it stays fast; if not, the answer can be limited without changing the page's rules.
- [Decisions wait in the browser, so closing or reloading it loses those not sent yet] → Their words keep waiting and come back, and the page says "Saving decisions…" until then.
- [A slow model holds up the decisions after it] → The specs ask for saving in order, and the learner does not wait.
- [A model that leaves out the word but translates a sentence would have the sentence taken for the word] → The prompt asks for one translation for each text in order, and the learner reviews every draft.

## Open questions

- **A word written with its article in the list**, such as "die Tür" as the word itself. Chosen: it is known as "die tür", as uploads compare the whole word too. Its card's identifier leaves the article out anyway.
- **An article other than der, die and das.** Chosen: shown before the word, in the regular text colour.
- **Saving and failed at once.** Chosen: both texts show.
- **Counts after a failed decision.** Chosen: it still counts until its word comes back, as it did when it was made.
- **No words wait when words of failed decisions should come back**, as they were decided in another tab. Chosen: the notification shows all the same, then the area for a word list.
- **Words wait after "Import another list" although all was saved**, as another tab uploaded some. Chosen: they are shown, with counts starting afresh.
- **A word whose card would need an identifier of more than 255 characters.** Chosen: the decision cannot be saved (400).
- **Dragging up or down with the mouse.** Chosen: neither a tap nor a decision.
- **"Learn it" is named "Add as new card"**, so its name does not contain what it shows, which speech input relies on. Built as the spec says.
