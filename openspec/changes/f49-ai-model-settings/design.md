# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Schema.** `schema.sql` defines `chat_model_settings` (`id`, `model_name`, `operation_type`,
  `is_enabled`, `is_primary`, unique per model and operation). No migration has created it yet, and
  no other table refers to it.
- **Settings area.** `settingsPages` in `client/src/settings/SettingsPage.tsx` lists the pages in
  order, and `/settings` shows the first one. A new first entry is all the navigation and the profile
  menu need.
- **Failures.** The query client reports every failed query and mutation as "An error occurred."
  followed by the server's reason, and retries only rate-limited requests.
- **Test pod.** `restart("server")` in `test/pod.ts` restarts the server and waits until it is
  healthy, so its pending migrations have run. `resetState()` empties every table before each test,
  the starting choices included.

## Goals / Non-Goals

**Goals:** one place that knows the offered models; switches that always show the learner's last
click, whatever order saves and reads finish in.

**Non-Goals:** `is_primary` keeps its default and is neither read nor written (F50). No function that
tells an AI task its enabled models: the first item that calls a model adds it.

## Decisions

### Data model

- **Migration `create_chat_model_settings`**: `CREATE TABLE IF NOT EXISTS` with the columns and
  constraints of `schema.sql`, verbatim; `schema.rs` is regenerated. Reason: the first change that
  uses a table creates it.
- **Migration `add_starting_chat_model_settings`**: one `INSERT ... SELECT` of the three starting
  choices `WHERE NOT EXISTS (SELECT 1 FROM chat_model_settings)`. Reasons: Diesel runs a migration
  once, so a disabled starting choice never comes back, and the condition leaves remembered choices
  alone. Alternative: adding them at every start while the table is empty, rejected because it would
  need its own memory of having done so.
- **`model_name` holds the model's name as shown; `operation_type` holds the task** as `TRANSLATION`,
  `EXTRACTION`, `CLASSIFICATION`, `DUPLICATE_DETECTION`, `IMAGE_DESCRIPTION`, `EXPLANATION`,
  `ANSWER_CHECK`, `LESSON_DESCRIPTION` or `CARD_GENERATION`. Reason: the spelling the app stores for
  other fixed values, such as API token scopes.
- **Disabling stores `is_enabled = false`**, by the same upsert that enables. A missing row and a
  disabled one mean the same. Reason: one statement for both directions, and it succeeds when another
  tab has already made the choice.

### Server

- **Module `server/src/chat_model_settings/`** with `mod.rs` (routes, handlers, `ChatTask`), `models.rs`
  (`Provider`, the constant `MODELS` with the 19 names and providers in the spec's order, and
  `ModelName`) and `store.rs` (queries), merged into the `/api` router. Reason: a feature is a folder,
  and the list of models is the part later items change.
- **API.** Both routes take `CreateDeck`, before `DbConn`; its doc comment names the model choices as
  something it is needed for even to read.

  | Route | Request | Answer |
  | --- | --- | --- |
  | `GET /api/chat-model-settings` | | 200 `[{ "name": "gpt-6.1-sol", "provider": "OPENAI", "enabledTasks": ["TRANSLATION"] }]`: every offered model in the page's order |
  | `PUT /api/chat-model-settings` | `{ "task": "TRANSLATION", "models": ["gpt-5.6-sol"], "enabled": true }` | 204; 400 for an unknown task or model; 403 without the role |

- **The server owns the models and their providers, and the client reads them from the `GET`.**
  Reason: the server has to validate them anyway, so a new model is a change in one place.
- **One `PUT` for a switch and for "Enable all models"**, which sends every model the page shows.
  Reasons: both are the same change to a set of models, saved by one statement and so completely or not
  at all. Alternative: a second route that enables all, rejected as another way to do the same.
- **Invalid input is refused while the body is read.** `ChatTask` is an enum with
  `SCREAMING_SNAKE_CASE` serde names, `ModelName` is parsed with `try_from` against `MODELS`, and
  `deny_unknown_fields` applies. `models` is a `BTreeSet<ModelName>`, because an upsert cannot touch
  the same row twice.
- **The answer is built from `MODELS` and the tasks**, each looked up among the enabled rows. So a
  remembered model or task that is no longer offered drops out without a special case.

### Client

- **`client/src/chat-model-settings/api.ts`** holds the types, the hook `useChatModels` with the query
  key `["chat-model-settings"]`, and the hook `useSaveModelChoice`, whose variables are the `PUT` body.
- **What a switch shows is the saved state with the pending choices applied on top**, in the order they
  were made. `useChatModels` returns exactly that: the query's data, folded with the variables of the
  pending mutations from `useMutationState`. The fold is one small pure function, `withChoice(models,
  choice)`. Reasons: a switch changes at once, and a choice that fails stops being pending, so its
  switches go back by themselves without touching later choices. Alternative: writing to the query
  cache on click and restoring a snapshot on failure, rejected because the snapshot of one choice would
  also undo the choices made after it.
- **On success the choice is written into the query's data** with the same `withChoice`, after
  `cancelQueries`. Both happen in `onSuccess`, which TanStack Query awaits before the mutation stops
  being pending, so the switch never flickers. Cancelling matters because a read that started before the
  save could otherwise bring the earlier state back. No refetch follows: the answer is already known.
- **All saves share one mutation `scope`**, so they run one after another in the order of the clicks.
  Reason: this makes the last click win on the server too, for a switch clicked twice and for a switch
  clicked after "Enable all models".
- **`client/src/chat-model-settings/DataModelsPage.tsx`**, first in `settingsPages` as
  `/settings/data-models`, "Data Models". It sets the title with `pageTitle("Data Model Settings")` and
  has the `h1` "Data Models". Its list of tasks holds each `ChatTask` with its label, in column order.
- **Table**: the shared `Table` with `aria-label` "Chat model settings matrix". The first cell of a row
  is a `<th scope="row">` with the provider's logo and the model's name; each other cell holds a shared
  `Switch` with `aria-label` "<model> for <task>". Reason: row and column headers give each switch its
  context in assistive technology, and tests find a row by its header.
- **"Enable all models for <task>"** is an icon button in the column heading, inside the shared
  `Tooltip` with "Enable all models". It has no visible text, so the heading still reads only the task.
- **Logos** come from the installed Hugeicons set, in a map from provider to icon and name:
  `ChatGptIcon` for OpenAI, `ClaudeIcon` for Anthropic, `GrokIcon` for xAI and `GoogleIcon` for Google.
  Each is an `svg` with `role="img"` and the provider's name as `aria-label`. Reason: no new dependency
  or asset. They take the text colour, as `DESIGN.md` has no brand colours.
- **Loading**: the shared `Spinner` in a `role="status"` named "Loading chat models", as on the Cards
  page. Reason: `DESIGN.md` prefers one centred loader. A failed load shows neither spinner nor table.
- **Small screens**: the shared `Table` already scrolls inside its own container. The row headers are
  `sticky left-0` on an opaque theme background and above the cells, and the column headings may wrap.
  The scrolling container gets a `scroll-padding-left` as wide as that column, so focusing a switch
  that lies underneath by keyboard scrolls it out. Alternative: a scroll margin on the switches,
  rejected because Chromium counts it as part of the switch and so takes a covered one for visible.

### External services

- None. No AI provider is called, so the test pod needs no new mock.

### Tests

- `test/db.ts` gets:
  - `enableModels([{ model, task }])`, which stores enabled choices;
  - `enabledModels()`, which returns the enabled `{ model, task }` pairs in a fixed order;
  - `forgetStartingModelChoices()`, which deletes the version of `add_starting_chat_model_settings` from
    Diesel's migration table, so the next start of the server treats the product as not set up yet.
- The three tests of the starting choices call `restart("server")`. The first two forget the migration
  on the emptied table; the third stores its choice first. The second then switches the choices off and
  restarts again. The migration that creates the table is proven by every start of the pod, whose
  database is empty.
- Slow and failing requests are arranged with `page.route` on `**/api/chat-model-settings`, told apart
  by method; a failure answers 503 with `{ "error": "Service unavailable" }`.
- "All choices are saved" waits for the answers of all five `PUT` requests, not only for the stored
  state, which is already the expected one before the last save.
- "Every other switch is off" compares the accessible names of all checked switches with the expected
  list, after checking that all 171 switches are shown.
- Existing tests that change because "Data Models" is now first: in `settings.ui.test.ts` "the profile
  menu leads to the Settings area" expects its link and heading, and "the settings navigation links to
  Source Groups between Learning Partners and Daily Sessions" lists it; in `daily-sessions.ui.test.ts`
  "the settings lead to Daily Sessions, which survives a reload" lists it.

## Scenario coverage

All are `ui` tests in the new `test/tests/ai-model-settings.ui.test.ts` unless another file is named.

| Scenario | Test title |
| --- | --- |
| Navigates to data model settings from settings page | `settings.ui.test.ts`: "the settings navigation links to Data Models above Known Words" |
| Opening the Data Models page by its address | "opening the Data Models page by its address shows its title and heading" |
| Displays matrix with all tasks | "the matrix has a column for every chat model task" |
| Displays every chat model | "the matrix has a row for every chat model" |
| Each model shows its provider | "each model shows the logo of its provider" |
| Every model has a switch per task | "every model has a switch per task" |
| Displays the models enabled before | "shows the models enabled before" |
| Placeholder while loading | "a placeholder stands in while the choices load" |
| Loading fails | "a failed load is reported and shows no switch" |
| Can toggle a model on | "enables a model for a task" |
| Can toggle a model off | "disables a model for one task only" |
| The switch changes before the choice is saved | "a switch changes before the choice is saved" |
| A choice already made in another tab | "a choice already made in another tab is no error" |
| Several switches in quick succession | "switches clicked in quick succession all take effect" |
| Can enable all models for a task | "enables all models for one task" |
| Every task can enable all models | "every task can enable all models" |
| A switch goes back when saving fails | "a switch goes back when saving fails" |
| Enabling all models goes back when saving fails | "enabling all models goes back when saving fails" |
| A newly set up product | "a newly set up product starts with three choices" |
| Disabled starting choices stay disabled | "disabled starting choices stay disabled after a restart" |
| Existing choices are kept at setup | "setting up keeps the choices already stored" |
| Unknown models and tasks are refused | `ai-model-settings.api.test.ts`: "refuses unknown models and tasks" (api: the page never sends them) |
| A model that is no longer offered | "a model that is no longer offered is not shown" |
| Data Models fits a phone screen | `settings.ui.test.ts`: "the Data Models page fits a phone screen" |
| Model choices require permission to create decks | `ai-model-settings.api.test.ts`: "refuses learners without permission to create decks" (api: the server's own check) |
| Navigating to the settings from the profile menu (`app-shell`) | `settings.ui.test.ts`: "the profile menu leads to the Settings area" |

## Risks / Trade-offs

- [Saves run one after another, so closing or reloading the tab right after many quick clicks loses
  those not sent yet] → moving to another page of the app does not interrupt them, and a save is one
  small statement.
- [A save reaches the server but its answer is lost, so the switch goes back although the choice is
  remembered] → the next read, at the latest when the learner returns to the tab, shows the remembered
  state.
- [Stored data that spells tasks differently would be ignored, and because the table is not empty it
  would get no starting choices either] → compare the distinct `operation_type` values of such data
  with the list above before setting the product up on it.

## Open questions

- **How a task is stored** is open, because `schema.sql` lists no values for `operation_type`: the
  upper-case names above.
- **Which mark stands for Anthropic and xAI**: the installed icon set has no company logo for them, so
  the page shows the marks of their chat models, Claude and Grok, with the company's name as the text
  alternative.
- **What the placeholder looks like**: one centred spinner.
- **The reason given when a choice is refused as invalid** is the general "Bad request", as for learning
  partners, because the page never sends one.
