# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Schema.** `schema.sql` defines `image_model_settings` (`id`, `model_name`, `image_count` with the
  default 0, unique per model). No migration has created it yet, and no other table refers to it.
- **The Data Models page** (`server/src/chat_model_settings/`, `client/src/chat-model-settings/`)
  already solves the same problem for switches: the server owns the offered models, a choice shows at
  once, saves run in order, and a failed one goes back by itself.
- **Settings area.** `settingsPages` in `client/src/settings/SettingsPage.tsx` lists the pages in
  order; a new entry is all the navigation needs.
- **Failures.** The query client reports every failed query and mutation as "An error occurred."
  followed by the server's reason.
- **Model Usage page.** It shows each call's model by its stored name.

## Goals / Non-Goals

**Goals:** one place that knows the offered image models and both of their names; number fields that
always show the learner's last finished entry, whatever order saves and reads finish in.

**Non-Goals:** no function that tells image generation which models are enabled, and no image call in
the usage log; F53 adds both. No generation limits (F71).

## Decisions

### Data model

- **Migration `create_image_model_settings`**: `CREATE TABLE IF NOT EXISTS` with the columns and
  constraints of `schema.sql`, verbatim; `schema.rs` is regenerated. Reasons: the first change that
  uses a table creates it, and a table that already holds counts keeps them. It inserts nothing: a
  model without a row has the count 0.
- **`model_name` holds the full name**, such as `gpt-image-2.6-sunburst-medium`. Reason: the spec names
  remembered counts so.
- **A count of 0 is stored like any other**, by the same upsert. Reason: one statement for every change.

### Server

- **Module `server/src/image_model_settings/`** with `mod.rs` (routes, handlers, the offered models) and
  `store.rs` (`counts`, `set_count`), merged into the `/api` router. Reason: a feature is a folder;
  `images/` serves stored pictures and shares nothing with it yet.
- **API.** Both routes take `CreateDeck`, before `DbConn`; its doc comment says "model choices", which
  then also covers the image counts.

  | Route | Request | Answer |
  | --- | --- | --- |
  | `GET /api/image-model-settings` | | 200 `[{ "name": "gpt-image-2.6-sunburst-medium", "label": "GPT Image 2.6 Sunburst", "imageCount": 0 }]`: the four offered models in the page's order |
  | `PUT /api/image-model-settings` | `{ "model": "gpt-image-2.6-sunburst-medium", "imageCount": 2 }` | 204; 400 for a model not offered or a missing, negative or fractional count, or one above 2,147,483,647; 403 without the role |

- **The server owns the names and labels**, in the constant `MODELS: [(&str, &str); 4]`, and the client
  reads them from the `GET`. Reason: the server has to validate the names anyway, so a new model is a
  change in one place.
- **Invalid input is refused while the body is read**: `ModelName` is parsed with `try_from` against
  `MODELS`, `ImageCount` with `try_from` an `i32` of at least 0, and `deny_unknown_fields` applies.
  Reason: a handler then only sees valid values, as for the chat models. `ModelName` repeats a few lines
  of the chat models' type; a shared generic would cost more than it saves for two uses.
- **The answer is built from `MODELS`**, each looked up in the map `store::counts` returns, with 0 as the
  default. So a remembered model that is not offered drops out without a special case.

### Client

- **`client/src/image-model-settings/api.ts`** holds the type `ImageModel`, the hook `useImageModels` and
  the hook `useSaveImageCount`, built as in `chat-model-settings/api.ts`:
  - what is shown is the query's data with the pending changes applied on top, in the order they were
    made, by one small pure function `withCount(models, change)`;
  - on success the change is written into the query's data after `cancelQueries`, so an earlier read
    cannot bring the earlier count back;
  - all saves share one mutation `scope`, so they reach the server in the order they were made.

  Reasons: a count shows at once, the last one wins on the server too, and a failed one stops being
  pending, so its field goes back without touching other changes. The two files stay separate: only the
  arrangement of library calls is alike, and a third use would be the time to extract it.
- **`client/src/image-model-settings/ImageModelsPage.tsx`**, in `settingsPages` between "Data Models" and
  "Known Words" as `/settings/image-models`, "Image Models". It sets the title with
  `pageTitle("Image Model Settings")` and has the `h1` "Image Models".
- **Table**: the shared `Table` with `aria-label` "Image model settings", the column headings "Model" and
  "Images per card", and per model a `<th scope="row">` with the label and a cell with the shared
  `Input`: `type="number"`, `min={0}`, `inputMode="numeric"`, `aria-label` "Image count for <label>",
  about 6rem wide. Reason: the native number field brings the step controls and arrow keys, and at that
  width name and field fit a 390-pixel screen without a layout of their own.
- **A count is finished on the browser's own `change` event**, listened to through a ref callback that
  returns its cleanup. Reason: the browser fires it exactly when the spec says a count is finished: on
  leaving a changed field, on Enter and on each step. React's `onChange` is the `input` event, which
  fires on every keystroke. Alternative: saving on blur and on the Enter key, rejected because it misses
  the step controls. Checked in Chromium with a React-controlled Base UI `Input`: each of these saves
  once, and leaving the field after Enter does not save again.
- **While typing, the field shows a draft**, `{ model, text } | null`, kept in the table component.
  `onChange` sets it; `change` and `onBlur` clear it, so the field shows the known count again. Reasons:
  an empty, negative or unreadable entry goes back without code of its own, and a count that changes
  meanwhile does not overwrite what is being typed. One draft is enough, as only one field is edited at a
  time. It lives beside `useImageModels`, so clearing it and showing the new count are one render and the
  earlier count does not flash.
- **Reading an entry**: `valueAsNumber` that is not a number or is below 0 is ignored; otherwise
  `Math.trunc` of it is saved, unless it equals the count shown. Reason: the spec's rule in one line, and
  no request that changes nothing.
- **Loading**: the shared `Spinner` named "Loading image models", in place of the table. A failed load
  shows neither. Reason: the same as on the Data Models page.

### External services

- None. No image model is called, so the test pod needs no new mock.

### Tests

- `test/db.ts` gets:
  - `setImageCounts([{ model, count }])`, which stores counts by full name;
  - `imageCounts()`, which returns every stored `{ model, count }` in ascending order of model;
  - `forgetImageCountSetup()`, which deletes the version of `create_image_model_settings` from Diesel's
    migration table, so the next start of the server runs it again. It shares the `DELETE` with
    `forgetStartingModelChoices()`.
- "Every model starts disabled" and "Existing counts are kept at setup" call `forgetImageCountSetup()`
  and `restart("server")`, the first on the emptied table, the second after storing its counts. The pod's
  own start proves the migration on an empty database.
- Slow and failing requests are arranged with `page.route` on `/api/image-model-settings`, told apart by
  method; a failure answers 503 with `{ "error": "Service unavailable" }`.
- "The product remembers" polls `imageCounts()`. "All counts are saved" waits for the answers of all
  three `PUT` requests.
- "An empty or negative count is not saved" also checks that no `PUT` was sent.
- Existing tests that list the navigation get "Image Models" after "Data Models": in
  `settings.ui.test.ts` "the settings navigation links to Source Groups between Learning Partners and
  Daily Sessions", in `daily-sessions.ui.test.ts` "the settings lead to Daily Sessions, which survives a
  reload".

## Scenario coverage

All are `ui` tests in the new `test/tests/image-model-settings.ui.test.ts` unless another file is named.

| Scenario | Test title |
| --- | --- |
| Navigates to image model settings from settings page | `settings.ui.test.ts`: "the settings navigation links to Image Models between Data Models and Known Words" |
| Opening the Image Models page by its address | "opening the Image Models page by its address shows its title and heading" |
| Displays the four image models | "the table lists the four image models" |
| Every model starts disabled | "every model starts at zero in a newly set up product" |
| Displays the counts set before | "shows the counts set before" |
| Preserves and updates the image count of each model | "keeps and changes the image count of <model>", one test per model |
| Enter saves the count | "Enter saves the count" |
| Stepping the count up | "the arrow-up key raises the count by one" |
| Setting a count to zero disables the model | "setting a count to zero changes only that model" |
| The new count is shown on returning to the page | "the new count is shown on returning to the page" |
| Several counts in quick succession | "counts changed in quick succession all take effect" |
| An empty or negative count is not saved | "an empty or negative count goes back without being saved" |
| Decimals are dropped | "decimals are dropped" |
| A high count is accepted | "a high count is accepted" |
| Placeholder while the counts load | "a placeholder stands in while the counts load" |
| Loading the counts fails | "a failed load is reported and shows no number field" |
| A count goes back when saving fails | "a count goes back when saving fails" |
| Existing counts are kept at setup | "setting up keeps the counts already stored" |
| Displays only four OpenAI image models without quality labels | "counts of models that are not offered are not shown" |
| Unknown models and invalid counts are refused | `image-model-settings.api.test.ts`: "refuses unknown models and invalid counts" (api: the page never sends them) |
| Image Models fits a phone screen | `settings.ui.test.ts`: "the Image Models page fits a phone screen" |
| Image counts require permission to create decks | `image-model-settings.api.test.ts`: "refuses learners without permission to create decks" (api: the server's own check) |

## Risks / Trade-offs

- [Holding an arrow key saves every step] → each save is one small statement, they run in order, and the
  last one counts.
- [Reloading or closing the tab right after a change can lose a save not sent yet, and an entry still
  being typed is not finished] → moving to another page of the app leaves the field and does not
  interrupt saves.
- [A save reaches the server but its answer is lost, so the field goes back although the count is
  remembered] → the next read, at the latest when the learner returns to the tab, shows the remembered
  count.

## Open questions

- **Counts beyond what the column can hold** (above 2,147,483,647): the page sets no limit, as the spec
  says; the server refuses such a count and the field goes back with the error notification.
- **An invalid entry finished with Enter**: the field shows the remembered count again at once, as on
  leaving it.
- **A decimal below 0**, such as -0.5: it is below 0, so it is not saved.
- **The names on the Model Usage page**: that page shows a call's stored model name, so it needs no
  change; F53 has to store its image calls under the names of `MODELS`. The order given in the spec is
  that of the names; the page's own sorting stays as `ai-usage-tracking` says.
- **The reason given when a count is refused as invalid**: the general "Bad request", as for the chat
  models.
