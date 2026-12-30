# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Two ways to make pictures.** On the Edit Card and Cards In Review pages, `POST /api/image-generation-jobs` stores one job
  per picture and a background task (`images/generation.rs`) has the scenes described and draws all at once. The page asks
  `GET /api/image-generation-jobs?id=...` every second until all are finished. Completing drafts calls `images::illustrate`
  inside an event stream, which is dropped when the learner leaves. Both draw through `illustration::draw`, which logs the
  call in `model_usage_logs`.
- **Old jobs.** A job still pending after 16 minutes is reported as failed, because its task must have died with the server.
- **The Image Models page** (`client/src/image-model-settings/`) saves each count on its own, shows it at once and takes it
  back when saving fails.
- **The progress dialog** already has "<n> waiting", always 0.

## Goals / Non-Goals

**Goals:** one place decides whether a picture may be asked for now, for all pages, cards and models.

**Non-Goals:** no limits for scenes or audio (F76), no general limiter for later kinds of work, no fair order between
clicks, no limits shared by several server processes.

## Decisions

### Data model

- **`rate_limit_settings`**, exactly as in the `db` skill's `schema.sql`, created with `CREATE TABLE IF NOT EXISTS` by the
  migration `create_rate_limit_settings`. Keys: `image-per-minute`, `image-max-concurrent`, `image-daily-limit`. Reason:
  limits already stored under these names are kept.
- **No rows are added at setup.** A missing row means 6, 0 and 0 in the code. Reason: "never set" stays visible as such.
- **Which pictures were asked for in the last 60 seconds and how many are being made is kept in memory.** Reason: the
  product runs as one server process, and the work itself lives in that process, too.
- **Today's image calls are counted in `model_usage_logs`**: `model_type = 'IMAGE'` and `created_at` since midnight UTC.

### API

All routes are behind `CreateDeck`. Reason: the spec, and only who may make pictures needs them.

| Route | Answer |
| --- | --- |
| `GET /api/image-limits` | 200 `{ "perMinute": 6, "maxConcurrent": 0, "daily": 0 }` |
| `PUT /api/image-limits` with `{ "limit": "PER_MINUTE" \| "MAX_CONCURRENT" \| "DAILY", "value": 30 }` | 204; 400 for an unknown limit, or a value that is missing, negative or no whole number |
| `GET /api/image-limits/today` | 200 `{ "imageCalls": 2, "limit": 2 }`; `limit` 0 means none |
| `POST /api/image-generation-jobs` | as before, and 409 "Daily image generation limit of 2 reached" when there are pictures to make but today's calls have reached the limit |

- **One limit per `PUT`.** Reason: changes in quick succession and failures concern one limit and leave the others alone.
- **The 409 comes before the check for a primary model**, and before any job is stored or model asked.
- **`GET /api/image-generation-jobs` keeps its shape.** A waiting job is `PENDING`, so it shows its placeholder.

### Server: new module `server/src/image_limits/`

- **`mod.rs`**: the routes, `enum Limit` (wire name and key), `Limits { per_minute, max_concurrent, daily }`, and
  `today(conn) -> Today { image_calls, limit }` with `is_reached()` and the reason told to the learner.
- **`store.rs`**: reads and upserts rows of `rate_limit_settings`.
- **`turns.rs`**: `ImageTurns`, cloneable, in `AppState`. Its one operation is `try_next(pool) -> Result<Next, AppError>`:

  | `Next` | When, checked in this order |
  | --- | --- |
  | `Refused(reason)` | today's logged calls have reached the daily limit |
  | `Wait` | as many pictures as allowed were asked for in the last 60 seconds, or are being made, or logged calls and pictures being made together have reached the daily limit |
  | `Granted(Turn)` | otherwise; it counts as asked for now, and as being made until the `Turn` is dropped |

  - **A picture is refused only once logged calls alone reach the limit.** Reason: one still being made may fail, which makes
    room for the next. The outcome then doesn't depend on which model answers first.
  - **Limits are read from the database on every call.** Reason: a changed limit then applies at once, to waiting pictures, too.
  - **"The last 60 seconds" are 61 in the code**, counted from when a `Turn` is granted. Reason: a request reaches its provider
    a little later than that, and not always equally late, so exactly 60 seconds could let two arrive less than 60 apart.
    A comment at the constant says so.
  - An async mutex is held for the whole of `try_next`, so two callers cannot take the same room. It reads the number being
    made before it counts the logged calls, and `draw` logs a call before it drops its `Turn`. Reason: a picture finishing
    in between is then counted twice, which only means `Wait`, and never missed. The database connection is taken after the
    mutex, and no caller holds one while it calls. Reason: no deadlock over the pool's 5 connections.
- **`model_usage::image_calls_since(conn, start)`** counts the calls. Reason: that module owns the log.

### Server: `server/src/images/`

- **`illustration::draw` takes the `Turn` by value.** Reason: no picture can be asked for without one.
- **The pictures of a click, or of a draft's sentence, take their turns in order**, one loop each in `generation.rs` and
  `illustration.rs`: `Granted` starts drawing in a task of its own and goes on with the next picture, `Wait` tries the same
  picture again later, `Refused` ends the loop for all that are left. A failing `try_next` is logged and treated as `Wait`.
  Reason: waiting never makes a picture fail.
- **A waiting job tries again when the page asks for its progress**, which it does every second. Reason: a page that was left
  or reloaded asks no more, so its waiting pictures are never asked for, without any message on leaving that could get lost.
  The first try comes as soon as the scenes are known, without waiting for the page.
- **`RunningJobs`**, in `generation.rs` and `AppState`, maps the identifiers of the jobs whose task is alive to that task's
  `Notify`. `start` registers them before it stores them, and a guard owned by the task takes them out when it ends.
  `progress` looks them up and wakes their tasks first, and then reads the database. Reason: a job that finishes in between
  is read as finished.
  - A pending job that is not registered has failed. This replaces the 16 minutes. Reason: a picture may wait longer than
    that, and the 10 minutes for making it are the timeout of the call itself.
  - A task that no page has asked about for 24 hours ends its jobs as failed. Reason: it must not stay forever, and a phone
    that slept for hours may still come back to its page.
- **A waiting picture of a draft tries again every second.** Reason: its future is dropped when the learner leaves.
- **`illustrate` reports `ImageCalls { active, waiting }`** through its `watch` channel in place of the number being drawn.
  Pictures begin to wait when their scenes are known.

### Server: `server/src/cards/completion/`

- The `progress` event gets `waitingImages` beside `activeImages`.
- `make_pictures` returns no pictures, before any scene is asked for, when `today(conn).is_reached()`.

### Client

- **New `client/src/image-limits/api.ts`**: `useImageLimits`, `useSaveImageLimit` (saved one at a time, with pending changes
  shown over the loaded limits, as for counts), `useDailyImageLimit` and `refreshDailyImageLimit`.
- **`ImageModelsPage.tsx`**: one component loads counts and limits. It shows the placeholder until both are there, and no
  number field when either failed. The number field with its draft text becomes the component `NumberField`
  (`name`, `value`, `onSave`), used by the table and by the limits. Reason: the rules for entries are the same.
  Below the table, a section with the heading "Rate Limit" holds three `Field`s with visible labels; `aria-label` sets the
  longer names. They are stacked on a phone and side by side from `sm`.
- **`PictureEditor.tsx`** calls `useDailyImageLimit()`. When the limit is reached, both buttons are disabled and
  "Daily image limit reached (3/3)" is a paragraph below them. All examples and cards share the one query.
  - `gcTime: 0`. Reason: a page opened later never starts with an outdated state.
  - While it loads or when it fails, the buttons stay available, and the failure is not reported: queries get the
    `meta: { silent: true }` that mutations have. Reason: the server refuses anyway, and a learner who may only read decks
    must not see an error on opening a card.
- **`picture-making.ts`** refreshes the daily state when a click is finished and when its request is refused. The refusal is
  reported like every failed request; no job exists then, so nothing is shown or saved.
- **The reason reported for a click** is the first billing refusal, else the reason of its last failed picture in the order
  shown. Reason: the daily limit always cuts off the end of a click, and all other failures of a click share one text.
- **`draft-completion.ts` and `CompletionDialog.tsx`** sum up `waitingImages` as they do `activeImages`.

### External services and how the test pod mocks them

- **`mock_ai` can hold back and refuse a picture by its scene, too.** `openAiPicture` reads the scene from the prompt before it
  waits, waits until neither the model nor the scene is held back, as `speechReleased` does for a voice and a text, and looks
  for a refusal of either. `holdPictures`, `releasePictures` and `refuseWork` in `ai.ts` then take a model or a scene. Reason:
  by model alone, all its pictures are released or refused at once. Two tests need one of several:
  - "counts the pictures that wait for others" gives each of the six pictures a scene of its own (`answerScenes` per sentence)
    and holds all six back. `aiRequests` tells which two are being made. It releases one of them, sees "2 active" and
    "3 waiting", and then releases the rest.
  - "names the daily limit when another picture failed, too" refuses the scene of the first picture only.
- **`resetState` ends by storing the limit 0 per minute.** Reason: without limits in a scenario, they are high enough not to
  matter, and pictures of earlier tests would otherwise use up the 6 per minute.
- **`db.ts`** gets `setImageLimits`, `imageLimits`, `imageCallTimes` (`created_at` of the image calls in the usage log, in
  order), `forgetImageLimits` (removes all rows) and `forgetImageLimitSetup` (has the next start of the server run the
  migration again).
- **Tests with a limit per minute call `restart("server")` first.** Reason: pictures of the tests before count for 60 seconds.
- **The 60 seconds and 2 minutes really pass.** These five tests set their own timeout and take about 7 minutes together,
  spread over CI's 8 shards. Reason: a shorter period only for tests would not test the rule. They compare the time between
  the calls with 60 seconds, by `created_at` in the usage log. That is taken as the request is sent, shortly after its `Turn`
  was granted, and the margin of a second keeps the difference from being less. Only the two about leaving wait for a fixed
  time, because they prove that nothing happens.

## Scenario coverage

`images` is `test/tests/card-images.ui.test.ts`, `settings` is `test/tests/image-model-settings.ui.test.ts`, `settings api` is
`test/tests/image-model-settings.api.test.ts`, `approval` is `test/tests/card-approval.ui.test.ts` and `drafts` is
`test/tests/draft-completion.ui.test.ts`. All but those in `settings api` are `ui` tests.

### card-images

| Scenario | Test |
| --- | --- |
| Displays the image rate limit | `settings`: "shows the image rate limit below the table" |
| Displays the image max concurrent requests | `settings`: "shows the image max concurrent requests" |
| Displays the image daily limit | `settings`: "shows the image daily limit" |
| The limits on a phone-sized screen | `settings`: "the image limits fit a phone screen" |
| Limits of a newly set up product | `settings`: "a newly set up product allows 6 pictures per minute" |
| Existing limits are kept at setup | `settings`: "setting up keeps the limits already stored" |
| Updates the image rate limit | `settings`: "changes only the image rate limit" |
| Updates the image max concurrent requests | `settings`: "Enter saves the image max concurrent requests" |
| Updates the image daily limit | `settings`: "changes the image daily limit" |
| Limits in quick succession | `settings`: "limits changed in quick succession all take effect" |
| A limit goes back when saving fails | `settings`: "a limit goes back when saving fails" |
| An empty or negative limit is not saved | `settings`: "an empty or negative limit goes back without being saved" |
| Decimals of a limit are dropped | `settings`: "decimals of a limit are dropped" |
| Invalid limits are refused | `settings api`: "refuses invalid limits" (the page never sends them) |
| Image limits require permission to create decks | `settings api`: "refuses the limits to learners without permission to create decks" |
| The third picture waits for the next minute | `images`: "the third picture waits for the next minute" |
| Examples share the limit | `images`: "two examples share the limit per minute" |
| No limit per minute | `images`: "asks for all pictures at once without a limit per minute" |
| One picture after the other | `images`: "makes one picture after the other" |
| A failed picture makes room | `images`: "a failed picture makes room for the next" |
| Leaving while pictures wait | `images`: "leaving gives up the pictures that wait" |
| Only the pictures within the limit are made | `images`: "makes only the pictures within the daily limit" |
| A failed picture does not count | `images`: "a failed picture does not count towards the daily limit" |
| The limit is reached while making pictures | `images`: "reaching the daily limit makes all buttons unavailable" |
| A sentence card with the limit exceeded | `images`: "an exceeded daily limit is shown on a sentence card" |
| The limit is reached while reviewing | `approval`: "a card can be approved once the daily image limit is reached" |
| The day begins at midnight UTC | `images`: "the daily limit counts image calls since midnight UTC" |
| Raising the limit or clearing the log makes room | `images`: "<way> makes room for pictures", one test per way |
| The limit was reached in another tab | `images`: "refuses pictures when the limit was reached in another tab" |
| Placeholder while the counts load | `settings`: "a placeholder stands in while the counts load" (exists) |
| Loading the counts fails | `settings`: "a failed load is reported and shows no number field" (exists) |
| Loading the limits fails | `settings`: "limits that fail to load leave no number field" |
| One of two models fails | `images`: "keeps the picture of the model that did not fail" (exists) |
| Every model fails | `images`: "reports once when every picture fails" (exists) |
| A picture is refused for billing reasons | `images`: "names billing as the reason when one of the pictures is refused for it" (exists) |
| One picture fails and one is beyond the daily limit | `images`: "names the daily limit when another picture failed, too" |

### draft-completion

| Scenario | Test |
| --- | --- |
| One image model fails | `drafts`: "leaves out the picture of a model that fails" (exists) |
| Scenes of one example cannot be described | `drafts`: "an example without usable scenes gets no pictures" (exists) |
| No primary model for Image Description | `drafts`: "completes without pictures when Image Description has no primary model" (exists) |
| The daily limit allows only some pictures | `drafts`: "leaves out the pictures beyond the daily limit" |
| The daily limit is already reached | `drafts`: "asks for no scene once the daily limit is reached" |
| Running image calls are counted | `drafts`: "counts the running image calls of all cards" (exists) |
| Completing without pictures | `drafts`: "shows no image calls when no pictures are made" (exists) |
| Pictures beyond the maximum of concurrent requests wait | `drafts`: "counts the pictures that wait for others" |
| Pictures beyond the limit per minute wait | `drafts`: "a picture waits for the next minute" |
| Leaving while pictures of drafts wait | `drafts`: "leaving gives up the pictures of drafts that wait" |

- There are no unit tests. Reason: `try_next` is three comparisons over what the database and other calls hold, and the
  scenarios cover each of them.

## Risks / Trade-offs

- [A restart forgets the pictures of the last 60 seconds, and two processes during a rolling deployment count on their own]
  → for up to a minute more pictures may be asked for than allowed; the daily limit is in the database and survives.
- [A waiting picture starts up to a second after the limits allow it, and one more for the margin of the limit per minute]
  → small beside the time a picture takes.
- [Browsers slow the timers of a tab hidden for long to one a minute] → its waiting pictures start later, but none is lost.
- [A picture whose call cannot be logged does not count towards the day] → the spec counts the log only; it fails as before.
- [Real minutes make the suite slower] → only in five tests, and CI has 8 shards.

## Open questions

- **Order between clicks and cards**: whoever tries first when there is room. The spec orders only the pictures of one click.
- **How many scenes are asked for when the daily limit allows only some pictures**: one for every picture, because a failed
  picture makes room for a later one.
- **A picture beyond the daily limit while others are being made**: it keeps its placeholder until those are finished.
- **No image model enabled and the daily limit reached**: the buttons are unavailable. A request from a page opened before has
  nothing to make, so the card is only saved, as without a limit.
- **Changing "today" while a page is open past midnight**: the page follows when it is opened again or a click is finished.
- **A picture begun before midnight UTC and finished after it**: counts for the day it was begun, as in the usage log.
