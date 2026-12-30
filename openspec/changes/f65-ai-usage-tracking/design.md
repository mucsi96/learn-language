# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **The table.** `model_usage_logs` already has `rating` and `operation_id`. Nothing writes either of them. The model
  summary already reads `rating`.
- **Asking.** `chat_answers.rs` is the only place that asks chat models. `best_answer` asks all enabled models the same
  `Question` at the same time, through `logged_answer`. The dictionary and the scene descriptions call `logged_answer`
  for one model. It logs the answered text as it came, or an empty response when `read` makes nothing of it.
- **Questions.** Every `Question` has a JSON schema of one object whose values are texts or lists of texts. Its
  `required` list names all of them in the order the prompt asks for. `serde_json` keeps the keys of an object sorted by
  name, so the order of `properties` is lost.
- **The log.** `GET /api/model-usage-logs` answers the calls that match the filters, newest first. `UsageTable` sorts them
  in the browser and shows one response below its row. Clearing removes the unused `model-usage` queries and refreshes
  those in use.

## Goals / Non-Goals

**Goals:** one rule each for which calls share a rating, which call is primary and what a remembered answer looks like,
all on the server. The browser only compares two texts it already has.

**Non-Goals:** no change to which answer a feature uses, no rewriting of answers logged before, no guessing which of
those belong together, no ratings of images or audio, no index.

## Decisions

### Data model

- **No migration.** `operation_id` holds the request a chat call answered, `rating` the learner's rating, exactly as
  `schema.sql` defines them. Reason: the db skill's contract covers everything.
- **A request is a random UUID**, stored as text. Reason: it needs no table and never repeats. `NULL` means that the
  request is not known, as for all calls so far and for image and audio calls.

### API

All routes take `CreateDeck` first, then `DbConn`.

| Route | Request | Answer |
| --- | --- | --- |
| `PUT /api/model-usage-logs/{id}/rating` | `{ "rating": 4 }` | 204; 400 unless it is a whole number from 1 to 5 and the call is a chat call; 403 without the role; 404 for a call not remembered |
| `DELETE /api/model-usage-logs/{id}/rating` | | 204, also when there was no rating; 400, 403 and 404 as above |
| `GET /api/model-usage-logs` | unchanged | each call also has `rating` and `primaryCallId`, both a number or `null` |

- **Two methods on one address** instead of a rating of `null`. Reason: a body without a proper rating can then never
  clear one by mistake.
- **`Rating` is a type of its own**, parsed with `try_from` from an integer; the body has `deny_unknown_fields`. Reason:
  0, 6, 2.5 and "good" are all refused by the extractor, with the shared 400.
- **`primaryCallId`** is the call whose answer this one belongs beside: its own `id` for the primary answer, `null` when
  the call is alone in the list or its request is not known. Reason: one field says what is marked and what is compared
  with what, and invalid combinations cannot be written. The request itself stays on the server. Alternative: sending
  the request and grouping in the browser, rejected because the browser would then also need the model settings, with
  their own loading and failure.

### Server: rating (`server/src/model_usage/`)

- **`store::rate(conn, id, rating: Option<i32>)`** first reads the call's type, request and response, then updates in one
  statement the call itself and, when its request is known, every chat call with the same `operation_id` and the same
  `response_content`. Reason: one statement rates all of them or none. No filter plays a part.
- **No transaction around both.** Reason: type, request and response of a call never change. If the call is cleared in
  between, no row is updated and the answer is 404.
- **Two empty responses to one request are the same answer** and share a rating. Reason: the specs say "exactly the same
  response", without an exception.

### Server: primary answer (`server/src/model_usage/`)

- **A pure function `primary_answers`** takes the listed calls, newest first, and the primary model of each task. For
  every request with two or more calls it picks the first call by the task's primary model, else the first call. Reason:
  the list has already applied the filters, so "in the table" and "in the list" are the same. It gets a unit test, as
  the case of several calls by the primary model never arises through the pages.
- **`chat_model_settings::primary_models(conn)`** gives the primary models still offered, by stored task name, from the
  existing `store::enabled`. Reason: the module keeps its table to itself, and no new query is needed.

### Server: what is remembered (`server/src/chat_answers.rs`)

- **Each call of `best_answer` and of `logged_answer` makes one request**, with `Uuid::new_v4()`. Both hand it to a
  private function that asks one model and logs the call; `model_usage::log_chat` stores it. Reason: a question is asked
  in exactly these two places, so no caller can forget the request or share one between questions. The functions that
  write questions stay pure.
- **`laid_out(text, schema) -> Option<String>`**, a pure function, parses the text as a JSON object, keeps the values
  named in the schema's `required`, in that order, and writes them with `serde_json`'s pretty format (two spaces). Reason:
  this is the layout the specs describe, and the schema already says what was asked for. A value the model left out is
  left out. It gets a unit test for order, extra values, spacing and texts that are no object.
- **`read` gets the laid out text**, and that text is logged when `read` accepts it. Otherwise the response is empty, as
  before. Reason: what is remembered is exactly what the product used. Trimming stays in the `read` functions, so
  the values are remembered as the model gave them.
- **The order comes from `required`**, written with `collect_map`. Alternative: `serde_json`'s `preserve_order`, rejected
  because it changes every JSON object in the server for this one text.

### Client: `client/src/model-usage/`

- **`api.ts`**: `Call` gets `rating` and `primaryCallId`. `useRateCall()` is a mutation with the call and its new rating,
  or `null` to clear it. On success it refreshes as clearing does, through a function both share. Reason: identical
  answers, other filters and the summary all follow from the server's one rule.
- **The stars show what the server last said**; nothing is shown in advance. Reason: a failure then leaves the row as it
  was, without a way back to program. The shared mutation error handling shows the notification.
- **The ratings run one after the other** (TanStack Query's mutation `scope`), and the stars stay enabled meanwhile.
  Reasons: the last click wins, and a star keeps the keyboard focus after Enter.
- **`Rating.tsx`**: a `role="group"` named "Rating: 4 of 5 stars" or "Not rated", with five icon buttons "Rate 1 stars" to
  "Rate 5 stars". The star that is the rating has `aria-pressed="true"`, the others `"false"`. Stars up to the rating are
  filled in `text-primary`, as the star in the summary, the others are outlines in `text-muted-foreground`. Reason: the
  group says the rating, and only the pressed star is the one that a click clears.
- **The group stops clicks from reaching the row.** Reason: the row's one handler opens and closes the response.
- **Columns**: "Diff" after "Usage" and "Rating" last, both plain `TableHead`. Image and audio calls have an empty
  rating cell. The response row spans nine columns.
- **"primary"** is a badge in the cell "Model", in the look DESIGN.md gives badges. Reason: the specs put it beside the
  model.
- **`line-diff.ts`** hides the npm package `diff` (jsdiff 10, BSD-3-Clause, own types, no dependencies): it splits both
  texts at line breaks and returns the lines of both, each `kept`, `removed` or `added`, from `diffArrays`. Reasons: its
  algorithm (Myers) finds the fewest differences and puts removed lines before added ones; checked with 20,000 random pairs
  against the longest common subsequence. `diffLines` is not used, because it takes a last line without a line break
  for another line. No unit test: the package does the work, and the e2e tests cover our use of it.
- **A comparison exists** when `primaryCallId` is another call and both responses are there. The cell "Diff" counts its
  lines ("+2", "-1") or says "identical"; the opened row shows it. Without one the cell is empty and the row opens under
  "Response".
- **The opened row** has one heading, "Diff vs Primary" or "Response", and beside it the copy button. In a comparison every
  line is a block of its own in the monospaced font: `<del>` with "- " in `text-destructive-soft`, `<ins>` with "+ " in
  `text-success-soft`, neither struck through nor underlined, and kept lines indented by the width of a sign without any
  text for it. Lines wrap anywhere. Reasons: the signs are real text, the elements carry the meaning for assistive
  technology, the indentation of the answers stays aligned, and a phone needs no sideways scrolling.
- **Copying**: an icon button named "Copy to clipboard" with a tooltip of the same text writes `call.response` with
  `navigator.clipboard.writeText`. When the browser refuses, `reportFailure` tells. Reason: the button copies what is
  remembered, whatever is shown. It sits in the part of the row that stays in view.

### External services

No new one. The mock of the AI providers gets one more setting: a text that only one model answers, whatever it is
asked (`answerText(text, model)`). Reason: "The same answer written differently" needs two models that write the same
answer in different ways. `POST /reset` forgets it.

### Test helpers

- `CallRow` in `test/db.ts` gets `request`, any text, stored as `operation_id`. `rememberedRatings()` gives the identifier,
  model and rating of every call, in the order they were remembered.
- `callRow` in the `ui` file finds a model with or without "primary" beside it.
- Clipboard tests grant `clipboard-read` and `clipboard-write` to the context.
- Tests that compare the response of a logged call expect the new layout, `JSON.stringify(answer, null, 2)`.

## Scenario coverage

`ui` is `test/tests/ai-usage-tracking.ui.test.ts`, `api` is `test/tests/ai-usage-tracking.api.test.ts`. "(existing)" marks
tests that are there already and are extended where the scenario changed.

| Scenario | Type | Test title |
| --- | --- | --- |
| Allows rating usage logs | ui | "rates a chat call" |
| Changing a rating with the keyboard | ui | "changes a rating with the keyboard" |
| A call with an empty response can be rated | ui | "rates a call with an empty response" |
| Allows clearing rating by clicking the same star | ui | "clicking the same star clears the rating" |
| Does not show rating for image models | ui | "offers no stars for an image call" |
| Does not show rating for audio models | ui | "offers no stars for an audio call" |
| Auto-rates duplicate logs with same response content | ui | "rates identical answers to the same request together" |
| Identical answers are changed and cleared together | ui | "changes and clears the rating of identical answers together" |
| Other requests keep their ratings | ui | "the same answer to other requests keeps its rating" |
| Saving a rating fails | ui | "reports that rating failed and keeps the rating" |
| Invalid ratings are refused | api | "refuses invalid ratings" (the page never sends them) |
| Rating a call that was cleared | ui | "reports that a cleared call cannot be rated" |
| Rating requires permission to create decks | api | "refuses ratings by learners without permission to create decks" (the server's own check) |
| Two models translate a sentence | ui | "compares the answers of two models that translate a sentence" |
| Each question is a request of its own | ui | "compares only answers to the same question" |
| The same answer written differently is identical | ui | "the same answer written differently is identical" |
| Answers that differ in one value | ui | "answers that differ in one value differ in one line" |
| Values are remembered in the order they were asked for | ui | "remembers values in the order they were asked for" |
| Shows primary badge on one model in group | ui | "marks the newest answer without a primary model" |
| Another primary model is chosen | ui | "the mark follows the primary model" |
| Calls without another answer are not marked | ui | "calls without another answer are not marked" |
| Groups logs of the same request and shows diff summary | ui | "counts the lines that differ from the primary answer" |
| Shows identical label when grouped logs have same response | ui | "says when an answer is identical" |
| Nothing to compare with an empty answer | ui | "compares nothing with an empty answer" |
| Shows diff view in expanded state for non-primary logs | ui | "shows the differences line by line" |
| Opening an identical answer | ui | "opens an identical answer without signs" |
| Shows copy to clipboard button in expanded state | ui | "copies a response" |
| Copying a compared answer | ui | "copies a compared answer without signs" |
| Remembered calls survive a restart | ui | "remembered calls survive a restart" (existing) |
| Requests and ratings survive a restart | ui | "requests and ratings survive a restart" |
| Displays chat model usage logs | ui | "lists chat calls, newest first" (existing) |
| Nothing remembered yet | ui | "the log without calls shows only its headers" (existing) |
| Sorting by seconds | ui | "sorts by seconds in three steps" (existing) |
| Sorting by the other columns | ui | "sorts by time, type, model and operation only" (existing) |
| Expands chat log to show response | ui | "clicking a chat call shows and hides its response" (existing) |
| Model Usage page on a phone-sized screen | ui | "the Model Usage page fits a phone screen" (existing) |
| Rating and comparing on a phone-sized screen | ui | "rates and compares on a phone screen" |

`cargo test` covers `primary_answers` and `laid_out`.

## Risks / Trade-offs

- [Each rating loads the log on screen again, which is slow with "All dates" and a long log] → the page starts with one
  day; measure before updating rows in place.
- [An identical answer that arrives after the learner rated the first one is not rated] → all models are asked at the same
  time, so this takes a rating within seconds; clicking a star again rates both.
- [A model that leaves out a value, or a list of another length, can make the line before it differ by its comma] → the
  counts stay correct for the text shown, and such answers do differ.
- [Comparing two very long answers takes the browser time on every render] → today's answers are a few lines; remember
  the result only once a measurement asks for it.

## Open questions

- **A filter that shows only some of a request's calls**, as at midnight: only the calls in the table are compared, as the
  specs say "when the table holds".
- **The primary model is no longer offered**: the task counts as having none, so the newest call is primary.
- **Clearing the rating of a call that has none**: succeeds and changes nothing. For an image or audio call it is refused
  like rating one.
- **The place between two stars**: a click there neither rates nor opens the response.
- **Feedback after copying**: none is specified, so none is shown.
- **Answers logged before in another layout**: compared and copied as they were remembered.
