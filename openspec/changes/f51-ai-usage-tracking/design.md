# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Schema.** The db skill's `schema.sql` defines `model_usage_logs`: model, type, task
  (`operation_type`), tokens, characters, images, `cost_usd numeric(10,6)`, `processing_time_ms`,
  `response_content`, `rating` and `created_at` (UTC without a time zone). No migration creates it yet,
  and nothing writes to it.
- **Learner's day.** The browser sends its day as `dayStart` and `dayEnd` instants, made by
  `learnerDay` in `client/src/study/api.ts`. The server knows no time zone.
- **Lists.** The Cards page loads all its rows, sorts them in the browser with a three-step header, and
  has a labelled `FilterSelect`. Both are private to `client/src/cards/`.
- **Access.** `CreateDeck` guards what only learners who may create decks can do.

## Goals / Non-Goals

**Goals:** one definition of "the calls that match the filters", used to list and to clear them; exact
money and rating arithmetic; no way to clear the whole log with one request.

**Non-Goals:** no function that records a call (the first item that calls a model adds it), no giving
ratings, no paging or virtual scrolling.

## Decisions

### Data model

- **A migration `create_model_usage_logs`** creates the table exactly as in `schema.sql`, with
  `CREATE TABLE IF NOT EXISTS`; `schema.rs` is regenerated. Reason: the db skill's contract, which has
  no index on this table, so none is added.
- **Stored values.** `model_type` is `CHAT`, `IMAGE` or `AUDIO`. `operation_type` is the nine values of
  `ChatTask`, plus `IMAGE_GENERATION`, `AUDIO_GENERATION`, `TRANSCRIPTION` and
  `SOURCE_CONTENT_EXTRACTION`. Reason: the same form as the task names `chat_model_settings` stores.
- **`cost_usd` is read as `BigDecimal`**, with Diesel's `numeric` feature and the `bigdecimal` crate.
  Reason: it is Diesel's own type for `numeric` and keeps sums exact. Alternative: casting to a double,
  rejected because money would then be rounded by accident.

### Server: `server/src/model_usage/`

`mod.rs` holds the routes, handlers and types, `store.rs` the queries. All three routes take
`CreateDeck` first, then `DbConn`.

| Route | Request | Answer |
| --- | --- | --- |
| `GET /api/model-usage-logs` | query `dayStart`, `dayEnd`, `type`, `task`, all optional | 200 with the matching calls, newest first; 400 for an invalid filter; 403 without the role |
| `DELETE /api/model-usage-logs` | the same query, `dayStart` and `dayEnd` required | 204; 400 without a day or for an invalid filter; 403 without the role |
| `GET /api/model-usage-logs/summary` | | 200 with one entry per task and model; 403 without the role |

A listed call:

```json
{ "id": 7, "createdAt": "2026-03-05T13:30:00Z", "type": "CHAT", "model": "gpt-5.6-sol",
  "task": "TRANSLATION", "inputTokens": 150, "outputTokens": 50, "inputCharacters": null,
  "imageCount": null, "callsPerDollar": 400, "processingTimeMs": 1200, "response": "Hund" }
```

A summary entry:

```json
{ "task": "TRANSLATION", "model": "gpt-5.6-sol", "totalCalls": 2, "ratedCalls": 2,
  "averageRating": 3.5, "totalCostUsd": "0.005000" }
```

- **One `CallFilter` for listing and clearing**, parsed with `try_from` and `deny_unknown_fields`: an
  optional `Day`, `CallType` and `Task`. Reason: what is cleared cannot drift from what is listed, and a
  misspelt filter is refused instead of clearing more. The filters run on the server, so the browser
  holds no second copy of the rule.
- **`Day` is a pair of instants**, start included and end excluded, whose length is more than 0 and at
  most 25 hours. One without the other is refused. Reasons: it is how the app already sends days; 25
  hours is the longest day a clock change makes; the limit keeps "a day" from meaning the whole log.
  Alternative: a date with a time zone name, rejected because it needs a time zone database on the
  server.
- **`store::clear` takes a `Day`, not an `Option`**; the handler answers 400 when the filter has none.
  Reason: clearing without a day cannot be written by mistake. It is one `DELETE` statement, so it
  clears all matching calls or none.
- **`Task` is an enum of its own** with all 13 tasks, beside `ChatTask`. Reason: the log also covers
  tasks without a chat model and a retired one, which `ChatTask` must keep refusing.
- **A listed task is passed on as stored**, without parsing. Reason: calls stay in the log when their
  task is no longer offered, so an unknown one must not make the log unreadable. An unknown type is an
  internal error, as for a card's type.
- **Order**: `created_at`, then `id`, both descending. Reason: calls made at the same moment keep a
  fixed order.
- **`callsPerDollar` is worked out on the server** by a pure function: the cost in whole millionths of a
  dollar (the column's precision) divides 1,000,000 as integers; no cost or 0 gives 0. Reason: floating
  point could turn an exact 400 into 399.
- **`response` is `null` unless the call is a chat call with a text that is not empty.** Reason: the
  rule for what can be opened is then in one place, and the client only checks for `null`.
- **The responses travel with the list.** Reason: a click shows one at once, without another request and
  its loading and failure states. Alternative: a route per response, not needed until lists get slow.
- **Summary**: one grouped query gives the counts, the sum of ratings and the sum of costs. A pure
  function turns the ratings into hundredths with integers, half rounded up, and sorts by that value,
  highest first, unrated last, then by model name by code point. Reasons: `4.005` has no exact floating
  point form; sorting by the shown value makes models that look equal follow each other by name; the
  database's collation plays no part. `totalCostUsd` is a decimal string, so the sum stays exact.

### Client: `client/src/model-usage/`

- **Files**: `ModelUsagePage.tsx` (headings and tabs), `UsageLog.tsx` (filters, clearing, table),
  `UsageTable.tsx` (table and responses), `ModelSummary.tsx`, `usage-filters.ts` (choices and days),
  `tasks.ts` (names of the 13 tasks in their order) and `api.ts`.
- **Address `/model-usage`**, added to `page()` in `App.tsx`; the profile menu gets an `AppLink` item
  "Model usage" after "Settings". Reason: it is not a settings page, and the title is its own.
- **Tabs**: shadcn's `components/ui/tabs.tsx` on Base UI. The chosen tab is state of the page.
  Reason: ready-made roles and arrow keys, and the page always starts with "Usage Logs".
- **The filters are state of `App`**, passed to the page. Reason: `App` lives as long as the app is
  loaded, which is exactly how long the choices stay. Alternative: the page's address, rejected because
  a reload must reset them.
- **The date filter is stored as "ALL" or the number of days before today** (0 to 29). `useToday`, a
  small `useSyncExternalStore` hook, gives the learner's midnight and looks again when the window gets
  the focus. The day of a choice is `learnerDay` of that date. Reason: labels, listed day and cleared
  day all come from one value in one render, so "Clear logs" clears the day the table shows, also just
  after midnight.
- **Queries**: `["model-usage", "calls", filter]` and `["model-usage", "summary"]`. While there is
  nothing to show yet, a `Spinner` named "Loading usage logs" or "Loading model summary" stands in their
  place. When loading failed, the log shows its table without rows and the summary shows nothing; the
  shared error notification gives the reason.
- **Clearing** is a mutation with the filter of the query on screen. On success it removes the unused
  `model-usage` queries and refreshes those in use. Reason: no other filter and no summary can then show
  cleared calls. A failure changes nothing and is notified. The button "Clear logs" has a bin icon and a
  tooltip, is there only while a day is chosen, asks nothing, and is disabled while it clears.
- **All rows are rendered.** Reason: the simplest way to make every call reachable, as on the Cards
  page.
- **Sorting in the browser** over the loaded calls: `toSorted` is stable, so equal values stay newest
  first both ways. "Operation" sorts by the shown name. The sorting is state of `UsageLog`, so it
  survives a change of filter and ends with the page.
- **Shared with the Cards page**, moved out of `cards/` when the second use arrives:
  `components/sortable-head.tsx` (header button, arrow, `aria-sort`), `lib/sorting.ts` (`nextSorting`
  and `sortRows` with the column's values passed in) and `components/filter-select.tsx`. The names of the
  nine chat tasks move from `DataModelsPage.tsx` to `chat-model-settings/api.ts`, and `tasks.ts` builds on
  them. Reason: the same behavior and the same names in both places. The Cards and Data Models pages do
  not change.
- **Opening a response**: the row handles the click. Its "Expand" button, an icon with `aria-expanded`
  in front of the time, has no handler of its own; pressing it by mouse or keyboard reaches the row as a
  click. Reason: one handler cannot toggle twice, and the table keeps exactly seven columns. Rows
  without a response keep the space, so the times line up.
- **The response is a row of its own below the call**: one cell across all columns with an `h2`
  "Response" and the text with its line breaks, wrapped anywhere. Its content sticks to the left edge
  and is as wide as the table's visible part (a container query unit). Reason: on a phone it can be read
  without scrolling sideways. Which call is open is one identifier in `UsageLog`, set back when a filter
  changes, and shown only while its call is listed.
- **Formats**: time with `Intl.DateTimeFormat("en-US")`, short date and time; seconds as
  `processingTimeMs / 1000`; total cost with `Intl.NumberFormat`, US dollars and four decimals, from the
  decimal string; average with `toFixed(2)` and a star icon hidden from assistive technology. Each type
  has a Hugeicons symbol beside its text, also hidden.
- **Summary layout**: the client groups the entries by task, sorts the groups by the shown name, and
  gives each an `h2` and a table labelled "<task> summary". Reason: the client owns the names.
- **Phone**: the filters stack, and each table scrolls inside `Table`'s own container.

### External services

None. No model is called, so the test pod needs no new mock.

### Tests

- `test/db.ts` gets `rememberCalls(calls)`, which adds calls in the given order with readable defaults
  (a chat call for Translation, made now), and `rememberedCalls()`, the model, type and task of every
  stored call.
- The `ui` file runs in `timeZoneWhereItIs(12)`, so that "today" and "yesterday" never cross a midnight
  during a run. Scenarios that name a time zone or a clock set their own, with `page.clock.setFixedTime`.
- The scenarios that hold back or fail requests do so with `page.route`, by method and address.

## Scenario coverage

`ui` tests are in `test/tests/ai-usage-tracking.ui.test.ts`, `api` tests in
`test/tests/ai-usage-tracking.api.test.ts`.

| Scenario | Type | Test title |
| --- | --- | --- |
| Page title | ui | "opening the Model Usage page by its address shows its title, heading and tabs" |
| Navigates to model usage from profile menu | ui | "the profile menu leads to the Model Usage page" |
| Remembered calls survive a restart | ui | "remembered calls survive a restart" |
| Calls of models and tasks no longer offered stay | ui | "calls of models and tasks no longer offered stay" |
| Displays chat model usage logs | ui | "lists chat calls, newest first" |
| Nothing remembered yet | ui | "the log without calls shows only its headers" |
| Displays image model usage logs | ui | "lists an image call" |
| Displays audio model usage logs | ui | "lists an audio call" |
| Time in the learner's time zone | ui | "shows the time of a call in the learner's time zone" |
| Calls per dollar are rounded down | ui | "rounds the calls per dollar down" |
| A day with many calls | ui | "lists every call of a day with many calls" |
| Loading indicator | ui | "shows a loading indicator while the calls and the summary load" |
| Loading fails | ui | "reports that loading the calls failed" |
| Filters narrow the log down together | ui | "the filters narrow the log down together" |
| Choices of the type and operation filters | ui | "offers every type and operation" |
| The log starts with today | ui | "the log starts with today's calls" |
| Days on offer | ui | "offers the last 30 days" |
| A day begins at the learner's midnight | ui | "a day begins at the learner's midnight" |
| Coming back to the page | ui | "the filters stay until the app is loaded anew" |
| Sorting by seconds | ui | "sorts by seconds in three steps" |
| Sorting by the other columns | ui | "sorts by time, type, model and operation only" |
| Equal values stay newest first | ui | "calls with equal values stay newest first" |
| A reload ends the sorting | ui | "a reload ends the sorting" |
| Expands chat log to show response | ui | "clicking a chat call shows and hides its response" |
| Another response replaces the one shown | ui | "shows one response at a time" |
| Calls without a response to show | ui | "calls without a response cannot be opened" |
| Clears logs when clicking delete button | ui | "clears today's calls" |
| Only the filtered calls are cleared | ui | "clears only the calls that match the filters" |
| Clearing covers the learner's day | ui | "clears the learner's day" |
| Clearing fails | ui | "reports that clearing failed and keeps the calls" |
| Invalid wishes to clear are refused | api | "refuses to clear without a valid day, type and task" (the page never sends such requests) |
| Displays model summary tab | ui | "summarizes the models of a task" |
| Summary of several tasks over all days | ui | "summarizes every task over all days" |
| Averages and equal ratings | ui | "orders models by average rating, then by name" |
| Empty summary | ui | "the summary without calls says so" |
| Model Usage page on a phone-sized screen | ui | "the Model Usage page fits a phone screen" |
| Model usage requires permission to create decks | api | "refuses learners without permission to create decks" (the server's own check) |

The existing tests that list all entries of the profile menu (`settings.ui.test.ts`,
`app-shell.ui.test.ts`) are updated for the new entry.

## Risks / Trade-offs

- ["All dates" loads and renders the whole log with its responses, which grows with use] → the page
  starts with one day, and clearing keeps the log short; measure before adding paging.
- [A call that arrives after the table was loaded and matches the filters is cleared too, unseen] → the
  requirement is to clear every matching call; the list refreshes whenever the window gets the focus.
- [A request may name any span of up to 25 hours, not only a calendar day] → the server cannot know the
  learner's midnight; the limit still protects the rest of the log.
- [Every change of filter asks the server, so a loading indicator can show briefly] → accepted for a
  single rule about what matches.

## Open questions

- **"Seconds" of a call whose duration is not known**: "-", sorted after all others in ascending order.
- **A task the product has never known**: shown by its stored name.
- **"Ordered by average rating"**: by the average as shown, with two decimals, so models that show the
  same average are ordered by name.
- **A response of only spaces or line breaks**: not empty, so it can be opened.
- **The name of the button while a response is shown**: still "Expand", marked as expanded.
- **Sorting and open response after switching tabs**: both start afresh, as when the page is opened.
- **"Clear logs" while no call matches**: still offered; clicking it changes nothing.
- **A page left open past midnight**: "Today" becomes the new day once the learner comes back to the
  window or changes something on the page.
