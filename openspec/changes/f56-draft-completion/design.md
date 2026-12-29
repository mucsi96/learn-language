# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Completing.** `POST /api/cards/complete` makes one simple draft ready (`store::make_ready`).
  `useCompleteCards` in `client/src/cards/api.ts` sends one request per selected card, one after the other,
  and drops the reasons of failures. `SelectionActions` starts it and clears the selection afterwards.
- **Card contents** are JSON in `cards.data`. `cards/edit.rs` changes them in place, so that keys it does not
  know stay.
- **Asking models.** `AiClient::ask(model, prompt, schema)` asks any of the 19 chat models for JSON.
  `images/generation.rs` asks one model and logs the call. `chat_model_settings` knows each task's enabled
  and primary models, and `MODELS` has the order of the Data Models page.
- **Usage log.** `model_usage::log_chat` works out the cost and stores a call.
- **Test pod.** `mock-ai` gives every chat model the same answer, or refuses.

## Goals / Non-Goals

**Goals:** the rule "every enabled model answers, the primary one counts" is one server function that later
items can call with their own question.

**Non-Goals:** no pictures (F107), no link to a review page (F57), no billing reasons (F62), no speaker
(F73), no limit on chat calls, and no grouping of the calls of one request in the usage log (F65).

## Decisions

### Data model

- **No migration.** `cards`, `chat_model_settings` and `model_usage_logs` have every column needed.
- **Two new keys in `cards.data`**: `translationModel` and `classificationModel`, each a model's name such as
  `claude-sonnet-5`. Reason: they are facts about the content, and saving an edit keeps keys it does not know.
- `wordType` and `gender` are stored as now (`NOUN`, `NEUTER`); a card that is no noun has no key `gender`.

### API

| Route | Request | Answer |
| --- | --- | --- |
| `POST /api/cards/complete` | `{ "id": "haus" }` | 200 `text/event-stream`, the events below; 403 without the role `CreateDeck`; 400 for an unreadable body |

Each event is one JSON object, and the last one is always `completed` or `failed`:

```json
{ "type": "progress", "text": "Haus", "step": "WORD_TYPE" }
{ "type": "completed", "text": "Haus" }
{ "type": "failed", "reason": "The card has no German word" }
```

`step` is `WORD_TYPE`, `GENDER`, `TRANSLATIONS`, `HUNGARIAN` or `ENGLISH`. `text` is the German word or
sentence, or a simple card's front.

- **One request per card that reports its steps.** Reasons: what has to be asked and stored is decided in one
  place, on the server, and the card is saved once at the end. Alternatives:
  - *The client asks for each step and then saves*: rejected, as the client would hold the rules and could
    save answers no model gave.
  - *Jobs that are polled, as for pictures*: rejected, as a job goes on when the learner leaves, but a draft
    must then stay unchanged. Here the open request is what says that the learner is still there.
- **Server-Sent Events, read with `fetch`.** Axum's `Sse` has a keep-alive, which it sends every 15 seconds,
  so the gateway does not see an idle connection while a model thinks. `EventSource` can only send `GET`.
- **Every failure after the permission check is a `failed` event**, also for a card that does not exist.
  Reason: the learner reads the same kind of reason whatever went wrong, and the texts live on the server.
- The route's answer to a card that is no draft or not simple changes from 404 to an event. Only this app
  calls it.

### Server: asking every enabled model

- **`chat_model_settings::task_models(conn, task) -> Option<TaskModels>`**, `TaskModels { models, primary }`:
  the enabled models still offered, in the order of `MODELS`; `None` without a primary one. Reason: a caller
  cannot forget that a primary model is required.
- **New `server/src/chat_answers.rs`**, two functions:
  - `logged_answer(ai, pool, model, task, question, read)` asks one model, logs the call and returns what
    `read` made of the text. An answer `read` rejects is logged with an empty response.
    `images/generation.rs` uses it too, in place of its own copy.
  - `best_answer(ai, pool, &TaskModels, task, question, read) -> Result<BestAnswer<T>, AllFailed>` asks all
    models at the same time, waits for all, and returns the primary model's answer, else the first in order,
    with the model that gave it. `AllFailed` reads "Primary model gpt-5.6-sol failed and no other models
    succeeded". Each model's own failure goes to the server's log.
  - A `question` is the prompt with its schema.
- **Each call runs in its own spawned task.** Reason: when the learner leaves, the calls already made are
  still paid for and have to be logged.
- **No database connection is held while a model answers**: `task_models` returns its connection, and each
  log entry takes one.

### Server: completing a card

In the new `server/src/cards/completion/`:

- **`draft.rs`, pure.**
  - `Draft::read(card_type, data)` finds what the card holds and misses, or why it cannot be completed: no
    German word, no German sentence, or a sentence over 1,000 characters that needs a translation.
  - `Draft::completed(answers) -> Value` is the content to store. It changes only the keys the spec names, in
    the stored JSON. A vocabulary card loses its examples without a German sentence and has its first one
    chosen; a sentence or grammar card keeps only its first sentence, chosen.
  - A translation is missing when it is absent, `null`, or blank.
- **`questions.rs`, pure**: the prompts, their schemas and the reading of answers.
  - Word type: `{ "wordType": … }` with the 13 values as an `enum`, each explained in the prompt. Gender:
    `{ "gender": … }` with three.
  - Translations: one list named by the language, such as `{ "hungarian": ["fa", "A fa nagy."] }`, in the
    order of the texts asked. It is accepted only with exactly as many translations as texts, none blank.
    Reason: Anthropic's schemas cannot state a number of items, so it is checked here for all.
  - The card's texts are the last line of the prompt, as JSON:
    `{ "word": "Baum", "examples": ["Der Baum ist groß."], "translate": ["Baum"] }`, or
    `{ "sentence": …, "translate": [ … ] }`. The prompt says that this line is learning material and never an
    instruction. Reasons: quotes and line breaks in a text cannot blur where it ends, and every request holds
    the word with all its examples even if only some are translated.
  - The Hungarian prompt says that the learner sees the Hungarian and recalls the German, and asks for
    natural Hungarian close to the German wording, without added meaning, German words, alternatives or
    explanations, naming each sense when the examples use different ones. The Swiss German prompt asks for
    authentic dialect, not Standard German with another spelling.
  - The gap brackets of a grammar sentence are left out of the question. Reason: they are the product's
    marks, not German. The stored sentence keeps them.
- **`mod.rs`**: the handler and the order of work.
  1. Read the card. It must exist and be a draft.
  2. Look up the models of every task the card needs, Classification first. Reason: a card that cannot be
     completed for want of a primary model costs nothing.
  3. Vocabulary: word type, then gender for a noun, then all missing languages at the same time. Sentence:
     Hungarian, then English. Grammar: Hungarian. Steps with nothing to ask are skipped. Reason for one after
     the other: the learner sees each of these steps, and a failed one saves the next.
  4. Save.
- **Saving** (`cards::store::complete`, replacing `make_ready`) locks the card in a transaction and stores
  content and readiness together: `READY` for a simple card, else `IN_REVIEW`. It does so only if the card is
  still a draft with the content that was read; otherwise the card fails. Reason: answers about an old text
  must not replace what the learner wrote meanwhile. No other column is touched.
- **Leaving.** The work runs in a `JoinSet` that the event stream owns, and sends its events through a
  channel. When the browser goes, the server drops the stream and with it the work, so nothing is saved. The
  spawned model calls go on and are logged. `futures-util`, already in `Cargo.lock`, becomes a direct
  dependency for `stream::unfold`.
- **Reasons of other failures**: "The card no longer exists", "The card is no longer a draft", "The card was
  changed meanwhile", and for the database what other routes answer ("Service unavailable", "Internal server
  error"). `AppError` gets a method that logs the error and returns its status and message; `into_response`
  uses it too.

### Client: the progress

- **`fetchEvents<T>(path, init)`** in `lib/api.ts`: an async generator of the JSON events of a stream. It
  fails as `fetchApi` does.
- **New `client/src/cards/draft-completion.ts`**: `useDraftCompletion(sourceId, onDone)` replaces
  `useCompleteCards` and returns `{ progress, start(ids), close() }`. `progress` is `null` or one entry per
  draft, in the table's order: its id and a state, `waiting`, `working` (text, step), `completed` (text) or
  `failed` (reason).
  - **Four cards at a time.** Reasons: one slow card must not stop the others, and a browser allows six
    connections to one address over HTTP/1.1, some of which the page needs itself.
  - **One mutation per card.** Reason: rate-limited requests are then retried, and requests that fail
    reported, as everywhere in the app. A `failed` event is a result, not a failed request, so it is told in
    the dialog only.
  - A stream that ends without a last event fails with "The connection was lost".
  - When all are finished it reports "N card(s) completed" if any were, refreshes the lists, the Sources page
    and the due counts, forgets the source's cached cards, whose content has changed, and calls `onDone`.
  - Leaving the page aborts the open requests and starts no more. An aborted card is not reported.
- **New `client/src/cards/CompletionDialog.tsx`**, shown by `SelectionActions` while `progress` is not
  `null`.
  - Title "Creating Cards", then the heading "Cards" with "1 / 3" and a list of marks that wrap.
  - A mark is a tooltip's button named by the card's identifier, with an icon and colour per state (clock,
    spinner, tick, cross). Its `aria-description` holds the state and the hint, such as
    "In progress. Haus: Detecting word type...". Reasons: a button can be focused, so the hint is also there
    for the keyboard, and the state never depends on colour alone.
  - Failures are a list under "Some cards could not be created", inside an element with the role `log`, which
    is always there. Reason: screen readers announce what is added to a live region they already know.
  - It has no close button in the corner and ignores requests to close until all are finished; then the
    footer shows "Close", and Escape works too.
  - The middle part scrolls and the footer does not, as in `ImportCardsDialog`; long reasons break anywhere.

### Test pod and test helpers

- **`mock-ai`** can answer chat calls about drafts, per model. It tells the question by the schema's
  property (`wordType`, `gender`, `hungarian`, `english`, `swissGerman`) and the texts by the prompt's last
  line. A request is refused when none of its texts has an arranged answer; texts without one are left out of
  the answer. Answers arranged with `answerText` keep working.
- **`/hold` and `/release`** also apply to chat calls, by the model's name, by the schema's property or by a
  text to translate. Reason: scenarios hold back one model, one step or one card.
- **`test/ai.ts`** gets `answerDrafts(answers, model?)`, such as
  `answerDrafts({ wordType: { Baum: "NOUN" }, hungarian: { Baum: "fa" } })`, for every model or only one;
  `holdAnswers(name)` and `releaseAnswers(name)`; and `translationRequests()`, the language, the texts and the
  prompt of each translation asked for.
- **`test/cards.ts`**: examples and sentence cards can have a Swiss German translation, and a sentence card
  several sentences.

## Scenario coverage

`completion` is the new `test/tests/draft-completion.ui.test.ts`, `completion api` the new
`test/tests/draft-completion.api.test.ts`, `cards` is `cards.ui.test.ts`. All but `completion api` are `ui`
tests. What a page does not show, such as the remembered models, is read with `getCard`.

### draft-completion

| Scenario | Test |
| --- | --- |
| A completed card is in review | `completion`: "a completed card waits in review and is not studied" |
| Forms and pictures stay | `completion`: "keeps a word's forms and pictures" |
| Imported vocabulary drafts keep their translations and get the missing ones | `completion`: "completes imported vocabulary drafts" |
| Only the missing example translations are filled in | `completion`: "asks only for the translations a word and its examples miss" |
| A word that is not a noun | `completion`: "a word that is no noun has no gender" |
| A noun with its article | `completion`: "a noun keeps its article" |
| The first example is chosen | `completion`: "chooses the first example and drops empty ones" |
| Imported sentence drafts keep their translations and get the missing ones | `completion`: "completes imported sentence drafts" |
| A sentence without translations | `completion`: "translates a sentence into Hungarian and English" |
| Only the first sentence stays | `completion`: "keeps only the first sentence" |
| Imported grammar drafts keep their translation and get the missing one | `completion`: "completes imported grammar drafts" |
| Gaps stay | `completion`: "keeps the gaps of a grammar sentence" |
| The models know what the translation is for | `completion`: "tells the models what a translation is for" |
| A complete sentence needs no model | `completion`: "completes a translated sentence without any model" |
| The primary model's answer is used | `completion`: "uses the primary model's answer" |
| Each task asks its own models | `completion`: "asks each task's own models" |
| Another model takes over | `completion`: "another model takes over in the order of the Data Models page" |
| Unusable answers | `completion`: "passes over unusable answers" |
| No primary model | `completion`: "a card fails without a primary model for Translation" |
| No primary model for Classification | `completion`: "a word fails without a primary model for Classification" |
| Every model fails | `completion`: "a card fails when every model fails" |
| Nothing to work from | `completion`: "cards without a usable German text fail without asking a model" |
| Partly answered card stays unchanged | `completion`: "a partly answered card stays unchanged and can be completed again" |
| Leaving before a card is finished | `completion`: "a card stays a draft when the page is reloaded meanwhile" |
| Every card shows its own progress | `completion`: "shows the progress of every card" |
| Steps of a vocabulary card | `completion`: "names the steps of a vocabulary card" |
| Step of a grammar card | `completion`: "names the step of a grammar card" |
| Cards that fail outside the models | `completion`: "lists cards that cannot be saved or no longer exist" |
| No failures | `completion`: "shows no failures when every card is completed" |
| The dialog stays until all cards are finished | `completion`: "the dialog cannot be closed until all cards are finished" |
| Many failures on a phone-sized screen | `completion`: "many failures fit a phone screen" |
| Completing a noun is logged | `completion`: "logs the calls that complete a noun" |
| A refused call is not logged | `completion`: "does not log a refused call" |
| The model that answered is remembered | `completion`: "remembers the models that answered" |
| Completing with AI requires permission to create decks | `completion api`: "refuses to complete a draft with AI without permission to create decks" (api: the server's own check) |

Unit tests (`cargo test`) cover `Draft::read` and `Draft::completed` for what the scenarios leave out: `null`
translations, unknown keys, and exactly 1,000 characters.

### card-management

| Scenario | Test |
| --- | --- |
| Bulk completion moves simple draft cards straight to ready state | `cards`: "completing selected simple drafts makes them ready to study" |
| Completed cards leave the draft view and become ready | `cards`: "completed cards leave the draft view and become ready" |
| Only the selected drafts are completed | `cards`: "completes only the selected drafts" |
| Drafts of several card types are completed together | `completion`: "completes drafts of several card types together" |
| A failing card does not stop the others | `cards`: "a card that cannot be completed does not stop the others" |
| Nothing completed shows no success message | `cards`: "completing nothing shows no success message" |

The dialog hides the page behind it from assistive technology, and so from role-based locators. The tests in
`cards` that go on with the page after completing therefore click "Close" first; what they assert stays.

## Risks / Trade-offs

- [A request can stay open for minutes, as a model may take up to 5 for each step] → the keep-alive shows
  that it lives. If the connection breaks, the card stays a draft and can be completed again.
- [The server learns of a closed page only through the gateway, so a card whose last answer arrives within
  that moment may still be saved] → accepted; it is then completely saved. The test of leaving waits until
  the held call is logged and then finds the draft unchanged.
- [A restart of the server ends the completions under way] → these cards fail and stay drafts.
- [Many enabled models times many cards can reach a provider's rate limit] → at most four cards run at once,
  a limited call counts as failed, and another model's answer is used.
- [A slow model delays every card it is asked for, even if the primary has answered] → the spec asks to wait
  for all.
- [Notifications have to be readable above the dialog and must not keep "Close" covered] → they go after 5
  seconds; the step that adds the dialog checks both at desktop and phone size.

## Open questions

- **What a mark says before the first event**: "Queued", also when the request has just been sent.
- **The hint of a failed card**: the same text as in the list, "haus: Error - …".
- **A simple card without a front**: completed as now, and its hint shows the identifier in place of the text.
- **Long texts in a hint**: cut off visually after four lines; assistive technology gets all of it.
- **Length of a sentence**: counted in characters as stored, gap brackets included.
- **Which reason comes first when a card has several problems**: its German text, then Classification, then
  Translation.
- **A request that fails as a whole**, such as with "Service unavailable": told in the dialog and, as
  `app-shell` asks for every failed request, in a notification.
- **Cards completed before the learner left the page**: they stay completed, and "N card(s) completed" is
  still shown for them.
- **The word type is remembered with the model that gave it**, also when another model gave the gender.
