# Design

## Context

See `proposal.md` for the motivation and `specs/study-pomodoro/spec.md` for the behavior. What exists:

- `server/src/pomodoro/`: `GET` and `PUT /api/pomodoro`. A save names the version it is based on, and is
  one statement, so an outdated one gets 409. It only knows a Pomodoro with an end.
- The table `pomodoro_timers` already has `remaining_ms` for a paused Pomodoro, and constraints that allow
  exactly one of `ends_at` and `remaining_ms`.
- `client/src/study/pomodoro.ts`: `usePomodoro()` restores the Pomodoro with one query, and its `start`
  mutation looks up the remembered one, saves a fresh one if needed, and reports a failure.
- `client/src/study/StudyPomodoro.tsx`: the bar, which holds the clock tick and works out the progress.
- `client/src/profile/ProfileMenu.tsx`: the menu in the header, outside the study page.
- `client/src/study/studyKeys.ts` already leaves Enter on a menu item alone, and Space is no study key.

## Goals / Non-Goals

**Goals:** pausing, resuming and resetting as further changes to the one remembered Pomodoro, on the same
path as starting it.

**Non-Goals:** telling open windows about each other's changes; keyboard shortcuts for the three actions;
any change to sessions, grading or scheduling.

## Decisions

### Data model

- **No migration.** `remaining_ms` holds the milliseconds left of a paused Pomodoro, and `ends_at` is then
  null. Reason: the `db` skill's schema already defines it, and it is in the database.

### API (`server/src/pomodoro/`)

The routes, access and status codes stay as they are. A Pomodoro has one of two shapes:

| State | `GET` and the answer to `PUT` | Body of `PUT` |
| --- | --- | --- |
| Running or finished | `{ "endsAt": 1798370700000, "version": 3 }` | `{ "endsAt": 1798370700000, "basedOn": 2 }` |
| Paused | `{ "remainingMs": 900000, "version": 4 }` | `{ "remainingMs": 900000, "basedOn": 3 }` |

- **One `PUT` for every change, no routes for pausing, resuming or resetting.** Reason: each is a new state
  based on a version, which the route already guards. The client's clock also has to decide the time left,
  as it decided the end.
- **`enum Timer { Running { ends_at }, Paused { remaining_ms } }`** in Rust, used by the handlers and the
  store. Reason: neither and both can't be expressed past the edge.
- **The body is parsed with `try_from`** from a struct with both fields optional: exactly one must be there,
  `endsAt` above 0, `remainingMs` from 1 to 1,500,000. Anything else is 400. Reason: a flattened Serde enum
  would take the first field and silently ignore the second.
- **The store writes both columns on every save**, one of them null, and maps a row to `Timer` in one place.
  A row with neither can't exist (`pomodoro_has_state`); it would be an internal error, not a panic.

### Client state (`client/src/study/pomodoro.ts`)

- **`type Pomodoro = { version: number } & ({ endsAt: number } | { remainingMs: number })`**. Reason: the
  same two shapes as the wire, told apart by their field.
- **The `start` mutation becomes one mutation for all changes**, taking `{ action, at }` with `action` one of
  `"start" | "pause" | "resume" | "reset"` and `at` the moment it was chosen. It looks up the remembered
  Pomodoro, asks a pure function for the new state, and saves that based on the version found, or
  returns the remembered one when nothing changes. Its scope, `onSuccess` and `onError` stay. Reason:
  going by the remembered Pomodoro, showing a change once saved, and failing without a trace are then the
  same for all four.
- **The pure function** decides by the remembered Pomodoro at `at`:

  | Action | None | Running | Paused | Time is up |
  | --- | --- | --- | --- | --- |
  | start | fresh | unchanged | unchanged | fresh |
  | pause | unchanged | paused with `endsAt - at` left, at most 25 minutes | unchanged | unchanged |
  | resume | unchanged | unchanged | ends at `at + remainingMs` | unchanged |
  | reset | fresh | fresh | fresh | fresh |

  Fresh ends at `at` plus 25 minutes. The limit on pausing matters when the remembered Pomodoro was started
  after `at`, or by a device whose clock is ahead: the server would refuse more than 25 minutes.
- **`usePomodoro()` returns `{ pomodoro, knownAt, loadFailed, retry, change, saving }`.** `pomodoro` is `null`
  when none is known, `change(action)` takes the moment itself, and `saving` is the mutation's `isPending`.
  Reason: one function for four actions. All changes go through this one mutation, one after another, so the
  latest is also the last to finish and `saving` covers a start too.
- **`usePomodoroProgress(pomodoro, knownAt)`** takes over the tick from `StudyPomodoro`, and
  `pomodoroProgress` takes a `Pomodoro`. It ticks only while one is running, not while paused. Reason: the
  bar and the menu both need to know whether the time is up, without rendering the whole app every second.

### Profile menu

- **`ProfileMenu` takes `children`, shown above the learner's name.** Reason: the profile then knows nothing
  about the Pomodoro.
- **`client/src/study/PomodoroEntries.tsx`** renders a `DropdownMenuGroup` with "Reset Pomodoro" and below
  it "Pause Pomodoro" or "Resume Pomodoro", or only the first when the time is up. `App` passes it to
  `ProfileMenu` on study pages when `pomodoro` is not `null`, the condition the bar has too. It is mounted
  only while the menu is open, so it starts with the current time.
- **While `saving`, the entries are `disabled`** (`aria-disabled`, still shown). Pause and Resume are one
  element whose label and action change, so the focus stays on it when a save finishes with the menu open.
- **Closing, Enter and Space** come from the menu component. Nothing is asked before resetting.
- **`StudyPage` is unchanged.** Its state, queries and the grading mutation are not touched by a change to
  the Pomodoro. Reason: that is what leaves the card, the revealed answer, the turn and a grade being saved
  as they are.

### External services and tests

- No external service is involved.
- **`db.ts`**: `createPomodoro` takes `endsAt` or `remainingMs`; `getPomodoro` returns the one that is set,
  so existing comparisons stay valid. `setDue(cardId, due)` is new, for a card that becomes due later while
  it is studied.
- **Time, windows, failing and held requests** work as in the existing tests: Playwright's clock, two pages
  of one context, `failPomodoro` and `holdFirst`. A grade that takes long is a held
  `**/api/study/sessions/*/grades`.
- **Arranging a paused Pomodoro**: through the database, except where the scenario pauses it itself.
- **Exact times**: a time left that comes from pausing in the page is compared with bounds read from the
  page's clock before and after, or with a fixed clock; one arranged in the database is compared exactly.
- **API tests** cover only what no page sends: impossible paused Pomodoros, the longest one, and an outdated
  change in a fixed order.
- No unit tests: every row of the table above that a learner can reach is a scenario.

## Scenario coverage

`ui` is `test/tests/study-pomodoro.ui.test.ts`, `api` is `test/tests/study-pomodoro.api.test.ts`.

| Scenario | Type | Test title |
| --- | --- | --- |
| The entries follow the state of the Pomodoro | ui | "the profile menu's entries follow the Pomodoro" |
| The entries are usable on every screen size | ui | "the Pomodoro entries are usable: [width] by [height]", one per screen |
| Other pages offer no Pomodoro entries | ui | "other pages offer no Pomodoro entries" |
| No entries while the Pomodoro could not be loaded | ui | "no Pomodoro entries until loading works" |
| Paused Pomodoro survives time, navigation, reload and session continuation | ui | "a paused Pomodoro stands still whatever the learner does" |
| A paused Pomodoro is still paused the next day | ui | "a Pomodoro paused yesterday is still paused" |
| Studying starts before a paused Pomodoro is restored | ui | "studying starts before a paused Pomodoro is restored" |
| A paused Pomodoro is restored after a failed loading | ui | "a paused Pomodoro is restored after a failed loading" |
| A resumed Pomodoro counts down only the time left | ui | "a resumed Pomodoro counts down only the time left" |
| Pausing twice | ui | "a Pomodoro can be paused twice" |
| Resetting a paused Pomodoro starts a fresh running countdown | ui | "resetting a paused Pomodoro starts a fresh running one" |
| Resetting a finished Pomodoro ends the sign for the break | ui | "resetting a finished Pomodoro ends the sign for the break" (in "with motion") |
| Resetting a running Pomodoro before continuing the session | ui | "resetting does not continue the session" |
| Resetting preserves card order and the revealed answer | ui | "resetting keeps the card order and the revealed answer" |
| Reset preserves a completed session even when other cards are due | ui | "resetting keeps a completed session" |
| Reset on a source without cards | ui | "resetting on a source without cards" |
| Reset keeps the partner's turn | ui | "resetting keeps whose turn it is" |
| Timer reset is independent of a grade being saved | ui | "resetting does not wait for a grade being saved: [button or key]", one each |
| Pausing a Pomodoro that was already paused in another window | ui | "pausing a Pomodoro already paused in another window" |
| Resuming a Pomodoro that was already resumed in another window | ui | "resuming a Pomodoro already resumed in another window" |
| Pausing a Pomodoro that was reset in another window | ui | "pausing a Pomodoro reset in another window" |
| A slow save | ui | "the Pomodoro entries cannot be chosen while a change is saved" |
| Failed pausing keeps the running Pomodoro and allows a retry | ui | "a failed pausing keeps the Pomodoro running" |
| Failed resuming keeps the Pomodoro paused | ui | "a failed resuming keeps the Pomodoro paused" |
| Reset preserves the session when the Pomodoro cannot be looked up | ui | "a reset that cannot look up the Pomodoro changes nothing" |
| Reset preserves a completed session when saving fails | ui | "a reset that cannot be saved keeps a completed session" |
| Reset preserves the session when the Pomodoro has changed meanwhile | ui | "a reset refused for a newer Pomodoro changes nothing" |
| Starting a study session starts the Pomodoro | ui | "starting a study session starts the Pomodoro" (exists) |
| Continuing a study session starts the Pomodoro when none is running | ui | "continuing a study session starts the Pomodoro when none is running" (exists) |
| Studying again after the time is up starts a fresh Pomodoro | ui | "studying again after the time is up starts a fresh Pomodoro" (exists) |
| Pomodoro runs independently of sources, sessions and navigation | ui | "the Pomodoro runs on across sources, sessions and pages" (exists) |
| Time passes while the device sleeps | ui | "time passes while the device sleeps" (exists) |
| A Pomodoro runs past midnight | ui | "a Pomodoro runs past midnight" (exists) |
| The bar fills evenly over 25 minutes | ui | "the bar fills evenly over 25 minutes" (exists) |
| A Pomodoro started in another window runs on | ui | "a Pomodoro started in another window runs on" (exists) |
| A Pomodoro paused in another window stays paused | ui | "a Pomodoro paused in another window stays paused" |
| A running Pomodoro survives closing the tab and a restart of the product | ui | "a running Pomodoro survives closing the tab and a restart" (exists) |
| The Pomodoro is there in another browser | ui | "the Pomodoro is there in another browser" (exists) |
| A paused Pomodoro survives closing the tab and a restart of the product | ui | "a paused Pomodoro survives closing the tab and a restart" |
| Two windows start a Pomodoro at the same time | ui | "of two windows starting a Pomodoro at the same time one is accepted" (exists) |
| A change based on an outdated Pomodoro is refused | ui | "a change based on an outdated Pomodoro is refused" (exists) |
| An outdated change does not end a pause | api | "an outdated change does not end a pause" |
| Impossible Pomodoros are refused | api | "refuses an impossible Pomodoro: [case]" (exists) |
| An end already past is possible | api | "remembers a Pomodoro whose end is past" (exists) |
| Impossible paused Pomodoros are refused | api | "refuses an impossible Pomodoro: [case]", four more cases |
| A paused Pomodoro may have up to 25 minutes left | api | "remembers a Pomodoro paused with 25 minutes left" |

## Risks / Trade-offs

- [Space activates a menu entry on key down, and the focus then returns to the menu's button] → the key's
  release must not open the menu again. "a resumed Pomodoro counts down only the time left" checks that the
  menu is closed.
- [The menu and the bar tick separately] → around the end they can differ for up to a second. Choosing
  "Pause Pomodoro" then changes nothing, since the time is up.
- [The answer to a save is lost] → the learner is told that saving failed although it is remembered. The next
  action goes by the remembered Pomodoro, and shows it.

## Open questions

What the specs leave open, and the simplest choice made:

- **A pause that would leave more than 25 minutes** (clocks that differ, or a Pomodoro started elsewhere just
  after the choice) keeps 25 minutes.
- **A save that takes long**: the bar runs on until it is saved, then goes back to the share at the moment of
  the choice.
- **Pausing or resuming when none is remembered** changes nothing; resetting starts the first one. The menu
  offers no entry in that case, so only another tool's deletion could lead there.
- **`null` for `endsAt` or `remainingMs` in a save** counts as leaving it out.
- **Starting or continuing a session while an action is being saved** waits for it, then goes by the result.
- **When yesterday's pause was made** is not remembered, only the time left, so its test arranges just that.
