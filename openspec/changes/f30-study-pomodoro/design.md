# Design

## Context

See `proposal.md` for the motivation and `specs/study-pomodoro/spec.md` for the behavior. What exists:

- `client/src/study/pomodoro.ts`: `usePomodoro()` keeps `startedAt` in React state and gives `start`,
  which leaves a running Pomodoro alone. `App` calls it and passes `start` to `StudyPage` as
  `onSessionOpen`, called once a session has opened. `StudyPomodoro` shows the bar and the break.
- `server/src/auth.rs`: `ReadDecks` checks the token's scope and role, but tells nobody whose token it is.
  Nothing the server stores belongs to one learner yet.
- The `db` skill's `schema.sql` defines `pomodoro_timers`: per `user_id` an `ends_at` or a
  `remaining_ms`, and a `version`.
- The app's one `QueryClient` reports every failed request as "An error occurred." and retries only
  rate-limited ones.
- In the test pod, the mock OIDC provider gives every token the same `oid`, and the signed-in user as
  `sub`. Its fixture supports several users.

## Goals / Non-Goals

**Goals:** one remembered Pomodoro per learner, which the server guards and the client reads and changes
through TanStack Query.

**Non-Goals:** pausing and resetting (F31); telling open windows about each other's changes; any change to
sessions, grading or scheduling.

## Decisions

### Data model

- **`pomodoro_timers`, verbatim from `schema.sql`**, created by a new migration (`CREATE TABLE IF NOT
  EXISTS`, `up.sql` only), with `schema.rs` regenerated. Reason: the `db` skill is the contract.
- **`ends_at` is in milliseconds since 1970 (UTC)**, and `remaining_ms` stays null. Reason: the browser's
  clock works in the same unit, and only F31 pauses.
- **`version` starts at 1 and grows by 1 with every accepted change.** Rows are never deleted. Reason: a
  version then names one remembered state for good, so "based on" is one comparison.

### Whose Pomodoro (`server/src/auth.rs`)

- **`ReadDecks` becomes `ReadDecks { user_id: String }`**, holding the verified token's `sub`;
  `authorize` and `require_role` return it. Handlers that write `_: ReadDecks` stay as they are. Reason:
  one check gives both permission and identity, so no route can take the identity from elsewhere.
- **`sub`, not `oid`**: it is the standard's required claim, and Entra ID keeps it the same for a user of
  this API. A token without it is refused with 401, like any malformed token.

### API (`server/src/pomodoro/`: `mod.rs`, `store.rs`)

A feature folder of its own, merged into the `/api` router behind the CSRF layer. Reason: a Pomodoro
belongs to a learner, not to a source or session.

| Route | Access | Answers |
| --- | --- | --- |
| `GET /api/pomodoro` | `ReadDecks` | 200 with `{ "endsAt": 1798370700000, "version": 3 }`, or `null` when there is none |
| `PUT /api/pomodoro` with `{ "endsAt": 1798370700000, "basedOn": 3 }` | `ReadDecks` | 200 with the saved `{ endsAt, version }`; 409 when `basedOn` is not the remembered one; 400 when invalid |

- **`basedOn` is a version, or `null` for "there is none"**. It must be present: the field gets
  `deserialize_with = "Option::deserialize"`, since Serde otherwise reads a missing one as `null`. A
  version below 1 is invalid. Reason: leaving it out must not pass for "there is none".
- **`endsAt` must be above 0**, parsed with `try_from`. Any later moment is accepted, also a past one.
- **Unknown fields and query parameters are ignored** (no `deny_unknown_fields`). Reason: naming another
  learner has to make no difference, so it is not an error either.
- **The client sends the end.** Reason: the 25 minutes start when the session opens, not when a slow
  request arrives, and progress is measured by the same clock that set the end.
- **Each save is one statement**: for `null`, `INSERT ... ON CONFLICT DO NOTHING`; else `UPDATE ... SET
  version = version + 1 WHERE user_id = ... AND version = ...`. No row returned means 409
  (`AppError::Conflict`). Reason: PostgreSQL then lets exactly one of several simultaneous changes win,
  without a transaction or lock of our own.

### Client state (`client/src/study/pomodoro.ts`)

- **`useQuery` with the key `["pomodoro"]` replaces the React state.** `App` stays mounted, so it is asked
  for once each time the app is opened, on any page. `staleTime: Infinity`, `refetchOnWindowFocus: false`
  and `refetchOnReconnect: false`. Reason: a window shows what it knows until it is opened anew or a
  session is started; nothing is written to browser storage.
- **`start` is a mutation taking the moment the session opened** (`mutate(Date.now())`). It asks for the
  remembered Pomodoro; if that ends after this moment, it is the result and nothing is saved. Otherwise it
  saves one ending 25 minutes after this moment, based on the version found, or `null`. Reason: the
  remembered one decides, and "look up, then maybe save" is one operation that fails or succeeds as a whole.
- **On success it cancels the query, then sets the query's data.** Reason: a restoring still under way is
  ignored when it finishes, and an earlier loading error is cleared. On failure nothing is set, so what is
  shown stays.
- **`scope: { id: "pomodoro" }`** runs starts of one window one after another. Reason: two quick starts
  would otherwise be based on the same state, and the second would report a failure.
- **`StudyPage` is unchanged**: the session opens first and never waits for the Pomodoro.
- **`usePomodoro()` returns `{ endsAt, knownAt, loadFailed, retry, start }`.** `endsAt` is `null` without
  one, `knownAt` is the query's `dataUpdatedAt`, `loadFailed` its `isError`, `retry` its `refetch`.
  Reason: `App` sees no query.

### Showing (`client/src/study/StudyPomodoro.tsx`, `App.tsx`)

- **The bar works from `endsAt`**: `pomodoroProgress(endsAt, now)`, with the same limits from 0 to 100.
- **It takes the later of its last tick and `knownAt` as now.** Reason: its tick may be minutes old when a
  Pomodoro arrives, and the bar would show the wrong share for up to a second.

### Failures

- **Saving**: the mutation's `onError` shows `toast.error("Could not save Pomodoro. Please retry.",
  notice)`, next to the general notification. `notice` (5 seconds, "Dismiss") moves from `cards/api.ts` to
  `lib/notice.ts`. Reason: both features show the same kind of notification.
- **Loading**: `study/PomodoroAlert.tsx`, a `div role="alert"` with "Could not load Pomodoro." and the
  button "Retry Pomodoro", in `bg-destructive-soft` and `text-destructive-soft-foreground`. `App` renders
  it on study pages, between the header and `main`, when `loadFailed`. Reason: there it takes its room from
  `main`, so it covers neither the header nor the grading controls. It wraps on narrow screens.
- **While "Retry Pomodoro" loads, the alert is gone**, since a query without data is pending again. Reason:
  it is announced anew when loading fails again.

### External services and tests

- **The mock OIDC provider gets a second user**, `ben`, allowed for the client `learn-language-e2e` with
  the same roles. Anna is the usual `owner`. `auth.ts` gets `getAccessTokenOf(user)`, which switches the
  mock's user with `POST /test/reset` and back in `finally`, and `signInAs(context, user)`. Reason:
  the image supports this already.
- **`db.ts`** gets `createPomodoro({ userId, endsAt, version })` and `getPomodoro(userId)`. Scenarios that
  begin with a Pomodoro of some minutes ago arrange it there, without moving the clock.
- **`pod.ts`** gets `restart(container)`, which restarts it and waits until its health check passes. The
  product's restart is one of `server`.
- **Time** is Playwright's clock as before. It is shared by all pages of a context and kept over reloads
  and in new tabs (tried with the installed version), so two windows are two pages of one context. Another
  browser is a new context.
- **Failing and slow requests** are `page.route` on `**/api/pomodoro`, by method: answering 503, or held
  until the test lets them go on with `route.fallback()`, which adds the token.
- **API tests** cover only what no page sends or shows: invalid Pomodoros, other learners, missing sign-in
  or permission, and other sites.
- **An existing test changes**: "a source list that could not be read is reported, not shown as empty"
  signs in without roles, so the Pomodoro's loading is refused too, and it expects two notifications.
- No unit tests: the arithmetic is one line.

## Scenario coverage

`ui` is `test/tests/study-pomodoro.ui.test.ts`, `api` the new `test/tests/study-pomodoro.api.test.ts`.

| Scenario | Type | Test title |
| --- | --- | --- |
| Starting a study session starts the Pomodoro | ui | "starting a study session starts the Pomodoro" (exists) |
| Continuing a study session starts the Pomodoro when none is running | ui | "continuing a study session starts the Pomodoro when none is running" (exists) |
| Studying again after the time is up starts a fresh Pomodoro | ui | "studying again after the time is up starts a fresh Pomodoro" (exists) |
| Pomodoro runs independently of sources, sessions and navigation | ui | "the Pomodoro runs on across sources, sessions and pages" (extended with the reload) |
| Time passes while the device sleeps | ui | "time passes while the device sleeps" (exists) |
| A Pomodoro runs past midnight | ui | "a Pomodoro runs past midnight" (exists) |
| A Pomodoro started in another window runs on | ui | "a Pomodoro started in another window runs on" |
| A running Pomodoro survives closing the tab and a restart of the product | ui | "a running Pomodoro survives closing the tab and a restart" |
| The Pomodoro is there in another browser | ui | "the Pomodoro is there in another browser" |
| Studying starts before the Pomodoro is restored | ui | "studying starts before the Pomodoro is restored" |
| Restoring a finished Pomodoro does not restart it until study is started | ui | "a finished Pomodoro is restored as finished until studying starts" |
| A Pomodoro finished yesterday | ui | "a Pomodoro finished yesterday is shown as finished" |
| A running Pomodoro runs on when saving fails | ui | "a running Pomodoro runs on when saving fails" |
| A finished Pomodoro stays finished when saving fails | ui | "a finished Pomodoro stays finished when saving fails" |
| The first Pomodoro cannot be saved | ui | "a first Pomodoro that cannot be saved is not shown" |
| Failed restoration offers a retry without replacing the saved Pomodoro | ui | "a failed loading offers a retry" |
| Starting to study recovers from a failed loading | ui | "starting to study recovers from a failed loading" |
| The alert is shown only on study pages | ui | "the loading alert is shown only on study pages" |
| Two windows start a Pomodoro at the same time | ui | "of two windows starting a Pomodoro at the same time one is accepted" |
| A change based on an outdated Pomodoro is refused | ui | "a change based on an outdated Pomodoro is refused" |
| Impossible Pomodoros are refused | api | "refuses an impossible Pomodoro: [case]", one per case |
| An end already past is possible | api | "remembers a Pomodoro whose end is past" |
| Two learners do not share a Pomodoro | ui | "two learners do not share a Pomodoro" |
| The Pomodoro of another learner cannot be reached | api | "the Pomodoro of another learner cannot be reached" |
| Permission to read decks is enough for the Pomodoro | ui | "permission to read decks is enough for the Pomodoro" |
| The Pomodoro requires permission to read decks | api | "refuses the Pomodoro without permission to read decks" |

Beyond the scenarios, "a late restoring does not replace a Pomodoro just started" (ui) proves the rule with
answers that differ: the held restoring says there is none, while the start has saved one.

## Risks / Trade-offs

- [Two devices' clocks differ] → the bar is off by the difference. Phones and computers set their clocks
  themselves, so this stays small.
- [The answer to a save is lost] → the learner is told that saving failed although it is remembered. The
  next start, continue or reload finds and shows it.
- [Loading fails on a page other than a study page] → the general notification appears there, as for any
  failed request; the alert waits on the study page.

## Open questions

What the specs leave open, and the simplest choice made:

- **When an open window learns of a change elsewhere**: when it is opened anew, or a session is started or
  continued in it.
- **The lookup works but the save fails**: treated as failed saving as a whole, so a loading alert stays.
- **A version that could exist but isn't the remembered one** is a conflict; only one below 1 "can never
  have been remembered" and is invalid.
- **Naming another learner in a save** is ignored too, and the signed-in learner's Pomodoro is saved.
- **An end far in the future** is accepted, as the specs set no upper limit; the bar then stays at 0%.
- **A paused row** (`remaining_ms`) is allowed by the table, but nothing writes one before F31, so this
  change doesn't handle it.
