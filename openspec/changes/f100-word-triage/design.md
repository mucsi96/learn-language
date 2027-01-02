# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Waiting words**: `word_triage/` keeps them as `word_import_candidates` rows with the status `PENDING`. Saving a decision locks the source (`sources::lock_word_triage`) and deletes the row (`store::take`). Rows older than 14 days don't count and are deleted regularly, whatever their status.
- **The page**: `useWordQueue` reads the queue once per visit. `useTriage` holds the decisions of the visit in a reducer, and `useSaveDecision` saves them one after another through a mutation `scope`, also after the page was left.
- **The Sources page** lists `GET /api/sources`, read afresh on every visit, with the reasons for attention of each source's cards.
- **Notifications**: every failed mutation shows "An error occurred." with the server's reason.

## Goals / Non-Goals

**Goals:** the server is the only memory of earlier decisions; the page remembers only those of its visit. Undoing takes back exactly what its decision did, or nothing.

**Non-Goals:** no redo, no list of decisions, no undoing across visits. No migration, crate, npm package, setting or container.

## Decisions

### Data model

Only `word_import_candidates`, `known_words` and `cards` are used. `schema.sql` has every column already, so there is no migration.

| Column | Waiting | Known | To learn |
| --- | --- | --- | --- |
| `status` | `PENDING` | `KNOWN` | `LEARN` |
| `known_word_created` | `NULL` | whether the decision added the known word | `NULL` |
| `card_id` | `NULL` | `NULL` | the card the decision added, or `NULL` when it existed |

- **A decided row stays** until the triage is finished, it expires or its source is deleted. Reason: counts, duplicates and undoing all need it, and expiry and `ON DELETE CASCADE` cover it as they are.
- **The statuses are the names of the decisions in the API**, so `Decision` has one spelling.

### Server: routes

| Route | Role | Answer |
| --- | --- | --- |
| `GET /api/word-triage?sourceId=` (changed) | `CreateDeck` | the queue |
| `POST /api/word-triage?sourceId=` (changed) | `CreateDeck` | `{ "summary": …, "queue": <the queue> }` |
| `DELETE /api/word-triage/decisions/{wordId}?sourceId=`, undoes a decision | `CreateDeck` | 204 |
| `DELETE /api/word-triage/decisions?sourceId=`, finishes the triage | `CreateDeck` | 200 with the queue |
| `GET /api/sources` (changed) | `ReadDecks` | each source also has `wordsToTriage` |

The queue is `{ "waiting": [<word>, …], "known": 1, "newCards": 2 }`, with the words as now and the numbers of decisions remembered at the source.

- **Finishing answers the queue**, as an upload does. Reason: the page needs it next, and a second request could fail after the triage is finished.

| Refused when | Status |
| --- | --- |
| there is no such source; or, when undoing, it remembers no such word: unknown, of another source, expired or forgotten | 404 |
| the source is no word triage source | 400, as for the other routes |
| the card the decision added is no longer a draft | 409 "The card created for this word is no longer a draft" |

### Server: deciding, undoing and finishing (`word_triage/decisions.rs`)

Each is one transaction that locks the source first, as now. So decisions, undoing, finishing, uploads and deleting the source run one after another.

- **Deciding** finds the waiting word (404), does its work, and then writes the status with what was added. For that `known_words::add_word_alone` returns whether the word is new, and the identifiers that `cards::store::add` returns tell whether the card existed.
- **Undoing** finds the row, waiting or decided (404), deletes the known word when `known_word_created` is true, deletes the card when there is a `card_id`, and makes the row `PENDING` with both columns empty. A waiting word has neither, so it needs no branch of its own. The time of the upload stays.
  - `known_words::remove_word(conn, word)` reads the word as `add_word_alone` does. A word that is gone is no error.
  - `cards::store::delete_draft(conn, source_id, id)` locks the card and answers whether it is gone now: `false` only for a card that is no draft. It deletes like `store::delete`. A card that does not exist in the source is gone already. Reason for the lock: completing a draft locks it too, so one of them sees what the other did.
- **Finishing** deletes the decided rows of the source and reads the queue. Words that wait stay.

### Server: uploads and the Sources page

- **Duplicates**: `store::waiting_lemmas` becomes `store::lemmas`, which also has the decided words. `sort_out` stays as it is, as known words come before duplicates there already.
- **`word_triage::count_by_source(conn)`** answers the number of waiting words per source, like `cards::count_by_source`. `sources::list` puts it into `wordsToTriage`, and 0 for a source of another type: a source added again with another type may still have words.

### Client: the page's state (`word-triage/`)

- **The queue** of `useWordQueue` has the counts from before. The page shows `TriageDeck` when words wait or decisions count, and the area for a word list otherwise.
- **The deck belongs to one reading of the queue**: `WordTriagePage` gives it `key={queue.dataUpdatedAt}`. Reason: a new reading has all saved decisions in its counts, so the page's own must go at the same moment, or they count twice. This also ends what can be undone. The reducer's `failedForgotten` and `startedAfresh` go.
- **The decisions of the visit** become `{ id, wordId, decision, status, saved }[]`. `id` is a running number, as a word can be decided again while undoing it is still being saved. `saved` is a promise of whether saving the decision succeeded.

| Status | Counts as decided | Shown as |
| --- | --- | --- |
| `saving` | yes | "Saving decisions…" |
| `saved` | yes | |
| `failed` | yes | unsaved |
| `undoing` | no, the word is left again | "Saving decisions…" |
| `undoFailed` | no, the word is left again | unsaved |

  All else is derived. "Known" and "New cards" are the queue's numbers plus the decisions that count. "All decisions saved" shows when any decision counts, none is unsaved and nothing is being saved.
- **Undoing** takes the latest decision that counts; without one the button is disabled.
  - A `failed` one is removed without a request. Reason: nothing was saved, and when it failed because another tab had decided on the word, a request would take back that decision.
  - Any other becomes `undoing`, and `useUndoDecision` gets it with its promise. Once undone it is removed, otherwise it becomes `undoFailed`.
  - A decision that settles while it is `undoing` keeps that status.
- **`useUndoDecision(sourceId)`** has the `scope` and `mutationKey` of `useSaveDecision`, so it is saved in turn, goes on after the page was left, and a new visit waits for it. It first awaits `saved`, and sends nothing when that is false. Reason: the learner may undo before the decision was saved, and only then is it known whether there is something to take back.
- The words decided are always the first of the queue, so an undone word is the next one without further rules.

### Client: importing another list

`useImportAnother(sourceId)` is one mutation, started as now once nothing is being saved:

1. With unsaved decisions it reads the queue. When words wait, that is the result.
2. Otherwise it finishes the triage, and the answer is the result.

The result replaces the queue in the cache, so the page changes once. The page then shows the notification about unsaved decisions if there were any, and forgets the summary when the triage was finished. A failure shows "Could not clear the import queue" besides the app's notification, and leaves the deck as it is. Its `mutationKey` is that of the decisions, so a page opened meanwhile waits.

### Client: what else is read again

- Undoing refreshes what deciding does: the known words, or the source's cards with `refreshAddedCards`, whose comment then also names removed cards.
- `refreshSources` in `sources/api.ts` has the list of the Sources page read again, and only the list. Deciding, undoing, uploading and finishing call it. Reason: a visit to the Sources page reads it anyway, but a decision can be saved after that.

### Client: screens

- **`TriageDeck`**: "Undo last decision" stands between the two other buttons, as a ghost button with that text and `title="Undo (Backspace)"`, as other hints in the app. It is `focusableWhenDisabled`, so the focus stays when the last decision is undone. The buttons wrap on a phone.
- **`WordCard`** starts on the front whenever its word changes. Now it remembers the word that was turned, and would show a word turned before the decision on its back again.
- **`triage-keys.ts`** gets the action "undo" for Backspace and U. It listens only while a word is shown, and leaves held keys, shortcuts and open menus alone already.
- **The Sources page**: `Attention` shows the link "N to triage" to `wordsPagePath` before the counts of cards, looking like them, and "Needs attention only" takes it into account.

### Test helpers

No mock changes: `answerDrafts`, `holdAnswers` and `page.route` cover the models and failures.

- `test/db.ts`: `createDecidedWords`, which arranges decisions like `createWaitingWords` does words; `decidedWords(sourceId)`; and what another tab does in a GIVEN: deleting a known word, and giving a card another readiness (`deleteCard` exists).
- `test/word-triage.ts`: the undo button, the notification about finishing, the link "N to triage", and `failUndo(page)` like `failDecision`.

## Scenario coverage

Tests in `test/tests/`. New are `undoing` (`undoing-decisions.ui.test.ts`) and `resuming` (`resuming-triage.ui.test.ts`). The others exist: `deciding` (`word-decisions`), `saving` (`saving-decisions`), `card` (`word-flashcard`), `sorting` (`word-sorting`), `attention` (`source-attention`), all `.ui.test.ts`, and `api` (`word-triage.api.test.ts`).

### `word-triage`

| Scenario | Test |
| --- | --- |
| Undo reverts the last decision | undoing: "takes back the last decision" |
| Several decisions, one after another | undoing: "takes back one decision after another" |
| Decisions from before a reload | undoing: "decisions from before a reload stay" |
| Deciding differently after undoing | undoing: "decides differently after undoing" |
| Backspace and U | undoing: "Backspace and U undo" |
| Nothing to undo after the last word | undoing: "nothing can be undone after the last word" |
| The word was known before the decision | undoing: "a word known before stays known" |
| The word was deleted since | undoing: "a known word deleted since is no problem" |
| Undo removes the draft card created for a word | undoing: "takes the draft card back" |
| The card existed before the decision | undoing: "a card that existed before stays" |
| The card was deleted since | undoing: "a card deleted since is no problem" |
| The card was completed in another tab | undoing: "a card that is no longer a draft stays" |
| Undoing before the model has answered | undoing: "undoes a decision that is still being saved" |
| Leaving the page right after undoing | undoing: "goes on undoing after the page was left" |
| Trying again by undoing | undoing: "undoing settles a decision that failed" |
| Undoing fails | undoing: "a decision stays when undoing fails" |
| The counts go on after a reload | resuming: "the counts go on after a reload" |
| Decisions on words uploaded 15 days ago | resuming: "decisions are forgotten after 14 days" |
| Each source has its own counts | resuming: "each source has its own counts" |
| Pending triage queue is announced on the Sources page and can be resumed | resuming: "the Sources page leads back to the next word" |
| The number follows the decisions | resuming: "the number to triage follows the decisions" |
| Words that waited too long do not count | resuming: "expired words need no attention" |
| Finishing fails once | resuming: "finishing can be tried again" |
| Undoing and finishing require permission to create decks | api: "refuses undoing and finishing without permission to create decks" |
| Undoing through another source | api: "refuses undoing what the source does not remember" |
| The triage was finished in another tab | undoing: "a triage finished in another tab cannot be undone" |
| Finishing at other sources | api: "refuses sources that are not for word triage" (exists) |
| A list of known words | sorting: "says when nothing is new" (exists) |
| Repeated words in one file | sorting: "the first of repeated words counts" (exists) |
| The same list in a second tab | sorting: "a word that waits already is a duplicate" (exists) |
| The same word at another source | sorting: "words waiting at another source play no part" (exists) |
| Words decided in another tab | sorting: "a word decided already is a duplicate unless it is known" |
| Keyboard shortcuts decide candidates | card: "the arrow keys decide" (exists) |
| Letters, Space and Enter on a button | card: "letters decide, and Space and Enter do what the focus says" (exists) |
| Counting decisions | saving: "counts the decisions" (exists) |
| Deciding faster than saving | saving: "saves one decision after another" (exists) |
| Leaving the page while decisions are being saved | saving: "goes on saving after the page was left" (exists) |
| Nothing left to save after undoing | undoing: "nothing is left to save after undoing" |
| After the last word | deciding: "sums up after the last word" (exists) |
| A second list | deciding: "takes a second list" (exists) |
| Words come back | saving: "words of failed decisions come back" (exists) |
| A word that was decided before | deciding: "a word decided before can wait again" (exists) |
| Finishing the triage clears the queue | resuming: "finishing clears the queue" |
| Words uploaded in another tab meanwhile | resuming: "words uploaded in another tab are next" |
| A long word and a long sentence | card: "a long word and a long sentence fit a phone" (exists) |

### `source-management`

| Scenario | Test |
| --- | --- |
| Displays flagged and unhealthy card counts | attention: "shows how many cards are flagged and unhealthy" (exists) |
| All four reasons in order, with cards counted more than once | attention: "shows all four reasons in order, counting a card under each that applies" (exists) |
| Only the source's own cards are counted | attention: "counts only the source's own cards" (exists) |
| Words to triage come first | attention: "words to triage come first" |
| Words to triage alone need attention | attention: "words to triage alone need attention" |
| Attention badge links to prefiltered cards page | attention: "every count opens its own view with the cards it counts" (exists) |
| Every count opens its own view | the same |

Further tests:

- undoing: "an undone word is on its front", for a word turned before the decision, and "undoing leaves the decision of another tab", for a decision refused because another tab had made one.
- api: "deletes expired words when the service starts" also has an expired decision.
- saving: "another list waits for the last save" stays; "another list can be asked for again after a failure" is replaced by "finishing can be tried again".

## Risks / Trade-offs

- [A request that fails after the server has saved it, as when the connection breaks, looks unsaved on the page] → Nothing is undone by guess. Opening the page again, or "Import another list", shows what was saved.
- [Undoing waits for a slow model, which is paid for although its card is deleted at once] → The specs ask for saving in order, and the learner does not wait.
- [Finishing in one tab takes away what another tab could undo] → Undoing there is refused with 404 and counted as unsaved, as specified.

## Open questions

- **Undoing after undoing has failed.** Chosen: the decision is no longer among those to undo, so the button takes back the one before. "Import another list" or opening the page again settles it.
- **Deciding on a word whose undoing failed.** Chosen: both count as unsaved, as both requests failed.
- **A known word or draft that was deleted and added again since the decision.** Chosen: undoing deletes it, as the product keeps no trace of who added it.
- **The statement "All decisions saved" next to earlier decisions when undoing failed.** Chosen: not shown, as one is unsaved.
- **Reading the queue fails while words of unsaved decisions should come back.** Chosen: the same notifications as when finishing fails, as the learner clicked the same button.
- **Words at a source that was added again as another type.** Chosen: they don't count on the Sources page, as their page is not available.
- **A learner who may only read decks sees "N to triage"**, although the page refuses them. Chosen: shown, as the specs make no exception and other links behave alike.
