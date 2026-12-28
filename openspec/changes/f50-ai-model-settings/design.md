# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Schema.** `chat_model_settings` already has `is_primary boolean DEFAULT false NOT NULL`. Nothing
  reads or writes it yet. `schema.sql` has no constraint on the number of primary models of a task.
- **Server.** `server/src/chat_model_settings/` answers `GET` and `PUT /api/chat-model-settings`. The
  `PUT` upserts `is_enabled` for a set of models of one task. `ChatTask` and `ModelName` refuse what is
  not offered while the body is read.
- **Client.** `useChatModels` shows the saved state with the pending choices folded over it by
  `withChoice`, and all saves share one mutation `scope`. So a choice shows at once, a failed one goes
  back by itself, and saves reach the server in the order of the clicks.
- **Starting choices.** The migration `add_starting_chat_model_settings` inserts them only when no
  choice is stored.

## Goals / Non-Goals

**Goals:** at most one primary model per task, also when two tabs choose at the same moment; a primary
choice that behaves like the switches for speed, order and failure, through the same mechanism.

**Non-Goals:** no function that tells an AI task its primary model; the first item that calls a model
adds it.

## Decisions

### Data model

- **No new table, column or constraint**: `is_primary` marks the primary model. Reason: the column
  exists for this. Alternative: a partial unique index on the primary rows, rejected because it would
  turn two choices made at the same moment into an error for one of them, while the lock below lets the
  later one win.
- **The starting primary models are added to the existing migration `add_starting_chat_model_settings`**,
  in place: its `INSERT` also sets `is_primary`, true for "claude-opus-4-8" and "claude-haiku-4-5" and
  false for "gpt-5.5". Reason: a database that already ran it does not run it again, so it keeps its
  choices, primary models included, and only a newly set up product gets the primary models. That is
  what the requirement asks for. Alternative: a new migration that updates the starting choices,
  rejected because it cannot tell a new product from one that already remembers the same three choices.

### Server

- **API.** Both `PUT` routes and the `GET` take `CreateDeck`, before `DbConn`.

  | Route | Request | Answer |
  | --- | --- | --- |
  | `GET /api/chat-model-settings` | | 200, as before, with `"primaryTasks": ["TRANSLATION"]` beside `enabledTasks` of each model |
  | `PUT /api/chat-model-settings` | unchanged | unchanged |
  | `PUT /api/chat-model-settings/primary` | `{ "task": "TRANSLATION", "model": "gpt-5.6-sol" }` | 204; 400 for an unknown task or model; 403 without the role |

- **A route of its own for the primary model.** Reason: it takes exactly one model and has no "off", so
  a shared body would allow combinations that mean nothing. The body reuses `ChatTask`, `ModelName` and
  `deny_unknown_fields`, which already refuse unknown names.
- **`store::set_primary(conn, model, task)`** runs one transaction: lock the table with `LOCK TABLE ...
  IN SHARE ROW EXCLUSIVE MODE` (through `sql_query`, as the DSL has no table lock), set `is_primary` to
  false for every row of the task, then upsert the chosen model with `is_enabled` and `is_primary` true.
  Reasons: the upsert enables a model that another tab has disabled; clearing by task also covers
  models no longer offered; without the lock two transactions would not see each other's choice and
  leave two primary models. The lock lasts for two small statements and does not block reads.
- **`store::set_enabled` keeps a model primary only when it was enabled and stays enabled**: its upsert
  also sets `is_primary = is_primary AND is_enabled AND excluded.is_enabled`. New rows take the default,
  false. Reason: one statement still covers a switch and "Enable all models", disabling forgets the
  primary model, and no way of enabling can create one.
- **`store::enabled` also returns `is_primary`** as a map from model and task to whether it is primary,
  and `list` builds both task lists from it. Reason: only enabled rows are read, so a disabled model can
  never be reported as primary, and what is no longer offered drops out as before.

### Client

- **`api.ts`**: `ChatModel` gets `primaryTasks`. `ModelChoice` becomes a union of the two request bodies,
  `{ task, models, enabled }` and `{ task, model }`; `useSaveModelChoice` picks the address by which one
  it is. Reason: one mutation key and one scope keep switches and primary choices in the order they were
  clicked, both on the page and on the server.
- **`withChoice` follows the server's rules**: a primary choice adds the task to both lists of its model
  and removes it from `primaryTasks` of all others; disabling removes it from both lists; enabling leaves
  `primaryTasks` alone. Pending, saved and failed choices then need nothing further.
- **The primary choice is a native radio button**, `<input type="radio">` with `aria-label`
  "Set <model> as primary for <task>", `checked` from `primaryTasks`, `disabled` unless the model is
  enabled, and one `name` per task. Reasons: a radio button means "one of these" and cannot be clicked
  off, and the browser groups by `name`, which works down a column across table rows. Alternatives: the
  shared `RadioGroupItem`, rejected because it works only inside a `RadioGroup` element, which cannot
  wrap a table column; a toggle button, rejected because it suggests a second click takes the choice
  back.
- **It looks like a star**: outlined when not primary, filled in the `primary` colour when primary, and
  dimmed when unavailable. The input has no appearance of its own and fills a 24-pixel box over the
  Hugeicons `StarIcon`, with the shared focus ring. Reason: beside a switch, a star tells the learner
  more than a second round control would, the filled shape does not rely on colour, and the input itself
  stays the visible click target.
- **Placement**: a `PrimaryChoice` component in `DataModelsPage.tsx`, right of the switch in the same
  cell, with `gap-3`. Reason: the switch's click area reaches 12 pixels beyond its edges, so neither
  control covers the other. At about 92 pixels the cell fits beside the sticky model names on a
  390-pixel screen, and the existing scroll padding keeps a focused star out from under them.

### External services

- None. No AI provider is called, so the test pod needs no new mock.

### Tests

- `test/db.ts`: `enableModels` accepts an optional `primary: true` per choice, and the new
  `primaryModels()` returns the `{ model, task }` pairs stored as primary, in the order of
  `enabledModels()`.
- `ai-model-settings.ui.test.ts`: `holdBack`, `failRequests` and `savedChoices` also match
  `/api/chat-model-settings/primary`. `expectOnlyPrimary(page, names)` checks that all 171 radio buttons
  are shown and exactly the named ones are checked, as `expectOnlyOn` does for switches.
- Where a scenario says the choices are saved, or the state after that is asserted, the test first waits
  for the answers of all its `PUT` requests.
- The starting choices are tested with `forgetStartingModelChoices()` and `restart("server")`, as today.
  The migration keeps its version, so the helper does not change.

## Scenario coverage

All are `ui` tests in `test/tests/ai-model-settings.ui.test.ts` unless another file is named. "Extended"
and "unchanged" mark tests that exist.

| Scenario | Test title |
| --- | --- |
| Every model has a primary choice per task | "every model has a primary choice per task" |
| Shows primary model indicator for enabled model | "shows the primary model of a task" |
| Primary choice is unavailable when the model is not enabled | "only enabled models can be made primary" |
| Can enable a model as the primary translation model | "enables <model> as the primary translation model", one test for each of the four models |
| Can set the primary model of a task | "replaces the primary model of one task" |
| The primary choice changes before it is saved | "a primary choice changes before it is saved" |
| Primary choices in quick succession | "the last of several quick primary choices counts" |
| Making a model primary that was disabled in another tab | "making a model primary enables it again after another tab disabled it" |
| Enabling a model does not make it primary | "enabling a model does not make it primary" |
| Disabling the primary model | "disabling the primary model leaves the task without one" |
| Disabling another model keeps the primary model | "disabling another model keeps the primary model" |
| Enabling all models keeps the primary model | "enabling all models keeps the primary model" |
| A switch goes back when saving fails | "a switch goes back when saving fails" (unchanged) |
| Enabling all models goes back when saving fails | "enabling all models goes back when saving fails" (unchanged) |
| A primary choice goes back when saving fails | "a primary choice goes back when saving fails" |
| A first primary choice goes back when saving fails | "a first primary choice goes back when saving fails" |
| Disabling the primary model goes back when saving fails | "disabling the primary model goes back when saving fails" |
| A newly set up product | "a newly set up product starts with three choices" (extended) |
| Disabled starting choices stay disabled | "disabled starting choices stay disabled after a restart" (extended) |
| A changed starting primary model stays changed | "a changed starting primary model stays changed after a restart" |
| Existing choices are kept at setup | "setting up keeps the choices already stored" (extended) |
| Unknown models and tasks are refused | `ai-model-settings.api.test.ts`: "refuses unknown models and tasks" (unchanged) |
| Unknown models and tasks cannot be made primary | `ai-model-settings.api.test.ts`: "refuses to make unknown models primary or to choose for unknown tasks" (api: the page never sends them) |
| A model that is no longer offered | "a model that is no longer offered is not shown" (extended) |
| Data Models fits a phone screen | `settings.ui.test.ts`: "the Data Models page fits a phone screen" (extended) |
| Model choices require permission to create decks | `ai-model-settings.api.test.ts`: "refuses learners without permission to create decks" (extended; api: the server's own check) |

## Risks / Trade-offs

- [A database that ran the starting-choices migration before this change has starting choices without
  primary models] → intended, as it already remembers model choices; the learner picks them on the page.
- [Stored data brought in from elsewhere could mark two models of a task as primary, which nothing
  repairs at setup] → the next primary choice for that task leaves exactly one.
- [In a group of radio buttons the arrow keys select as they move, so each step is saved] → standard
  keyboard behaviour; saves run in order and the last one counts.

## Open questions

- **What the primary choice looks like**: a star, outlined or filled.
- **Clicking the choice of the model that is already primary**: nothing happens and nothing is saved, as
  with any radio button. A learner who wants no primary model disables the model and enables it again.
- **Two tabs choosing different primary models at the same moment**: the one saved last counts.
- **The reason given when a primary choice is refused as invalid**: the general "Bad request", as for the
  switches, because the page never sends one.
