# Design

## Context

See `proposal.md` for the motivation and `specs/study-pomodoro/spec.md` for the behavior. What exists:

- `client/src/App.tsx`: the shell, mounted for as long as the app is open. It knows whether the
  current page is a study page (`studyPageOf`, from the path alone, so a query or hash in the address
  makes no difference) and passes it to `page()`, which renders `StudyPage` keyed by the source.
- `client/src/study/StudyPage.tsx`: offers "Start study session", which opens the session once the
  server has answered (`useStartSession`), or "Continue study session", which opens the session that is
  already known, without a request. Both end in `setSessionId`. A failed start is reported as a
  notification and the button is offered again.
- The study page fills the screen (`h-dvh`), its header stays in place, and the shell keeps clear of the
  device's own areas. The grading controls end 16 px above the free part of the screen.
- `client/src/index.css` defines the app's own animations in `@theme`.

## Goals / Non-Goals

**Goals:** one timer for the whole app, whose progress is always derived from the clock.

**Non-Goals:** remembering the timer over a reload (F30); pausing or resetting it (F31); any change to
sessions, the order of cards, grading or scheduling.

## Decisions

### API, data model, external services

- None change. Reason: in this change the Pomodoro lives only as long as the app is open, so the server,
  the database and the test pod's mocks have no part in it.

### The timer (`client/src/study/pomodoro.ts`)

- **The state is one value, `startedAt: number | null`**, the clock time in milliseconds when the
  Pomodoro started. Progress and "time is up" are computed from it and the current time, never counted.
  Reason: time then passes by itself on other pages, in the background, asleep and past midnight.
- **`usePomodoro()`** returns `{ startedAt, start }`. `start()` reads the clock and sets `startedAt`,
  unless a Pomodoro is running, that is, less than 25 minutes old. Reason: the rule "start if none is
  running" is in one place, and callers only say that studying began.
- **`pomodoroProgress(startedAt, now)`** is the elapsed share from 0 to 100, limited to that range; 100
  means that the time is up. Reason: running, finished and the bar's width all follow from it.
- **`App` calls `usePomodoro()`** and passes `start` through `page()` to `StudyPage` as
  `onSessionOpen`. Reason: `App` outlives every page, and one prop needs no context or store.

### Starting (`client/src/study/StudyPage.tsx`)

- **A local `openSession(id)`** sets the session and calls `onSessionOpen()`. "Continue study session"
  calls it on press, and "Start study session" in the `onSuccess` of its `mutate` call. Reason: a failed
  start never reaches it, and TanStack Query skips that callback when the learner has left the page, so
  a session that didn't open starts no Pomodoro.

### Showing (`client/src/study/StudyPomodoro.tsx`)

- **`StudyPomodoro({ startedAt, visible })`** is rendered by `App` on every page, after `main`, with
  `visible` set on study pages. While a Pomodoro is running, an interval of one second updates its
  `now`; it stops when the time is up. Reason: only this small component renders every second, never the
  card, and one that is always there has the right progress as soon as a study page is opened. After
  sleep or in a throttled background tab, the first tick puts it right.
- **The bar** is a `div` with `role="progressbar"`, `aria-label="Study Pomodoro"`, `aria-valuemin` 0,
  `aria-valuemax` 100 and `aria-valuenow` as the progress rounded down, holding a fill whose width is the
  exact progress in percent. Reason: the fill moves every second, assistive technology gets whole
  percents, and 100% is never told early. It is rendered only when `visible` and started.
- **Its place** is `pointer-events-none fixed inset-x-0 bottom-0 h-1.5`, with `bg-secondary` as track and
  `bg-primary` as fill. Reason: `fixed` takes no room and reaches the screen's edges, below the shell's
  safe-area padding; 6 px fit into the 16 px margin under the controls. It needs no `z-index`: it comes
  after `main`, while menus and notifications are drawn over it.
- **Blinking**: when the time is up, the bar gets `motion-safe:animate-pomodoro-blink`, a new animation
  in `index.css`: one second, endless, fading the whole bar down and back. Reason: CSS follows the
  device's reduced-motion setting by itself.
- **The announcement** is a visually hidden `<p role="status">` in `StudyPomodoro`, present on every page
  and empty unless `visible` and the time is up; then it reads "Time for a break!". Reason: screen
  readers announce text that changes in a live region they already know, and may miss a region that
  appears together with its text.

### Tests (`test/tests/study-pomodoro.ui.test.ts`)

- **Time** is Playwright's clock: `page.clock.install()` before the page is opened, then
  `page.clock.fastForward("25:00")`. It fires each due timer at most once, as a device waking from sleep
  does, and time runs on normally in between, so requests and the interval work. Rounding down leaves a
  test about 15 seconds before the next percent.
- **Percents** are asserted with `toHaveAttribute("aria-valuenow", "4")`.
- **Blinking** is read with `getAnimations()` on the bar: one running, endless animation of about a
  second, or none. The motion preference is set with `contextOptions: { reducedMotion }`, as in
  `study-queue.ui.test.ts`.
- **"Not written out"**: the page's text has no `mm:ss` and no number of minutes or seconds.
- **The day**: the clock is moved ahead by up to half an hour and sessions belong to a day, so the
  browser's time zone is `UTC` before 12:00 UTC and `Etc/GMT+12` from then on, which leaves about half a
  day until midnight. The midnight test instead installs the clock at the next 23:50 in that zone.
- **A failing start** is `page.route` answering `POST /api/study/sessions` with 503, removed again with
  `page.unroute`.
- **"Where they are without a Pomodoro"**: every studied card has a Pomodoro, so the test compares the
  places with the bar shown and with it taken out of the layout (`display: none`). It also checks with
  `document.elementFromPoint` that the bar doesn't catch a click at the bottom edge.
- No unit tests: the arithmetic is one line, and the scenarios cover its edges.

## Scenario coverage

All of type `ui`, in `test/tests/study-pomodoro.ui.test.ts`. "[screen]" stands for one test per screen.

| Scenario | Test title |
| --- | --- |
| Starting a study session starts the Pomodoro | "starting a study session starts the Pomodoro" |
| Continuing a study session starts the Pomodoro when none is running | "continuing a study session starts the Pomodoro when none is running" |
| Studying again after the time is up starts a fresh Pomodoro | "studying again after the time is up starts a fresh Pomodoro" |
| A failed study session start does not start the Pomodoro | "a failed study session start does not start the Pomodoro" |
| Pomodoro runs independently of sources, sessions and navigation | "the Pomodoro runs on across sources, sessions and pages" |
| Time passes while the device sleeps | "time passes while the device sleeps" |
| A Pomodoro runs past midnight | "a Pomodoro runs past midnight" |
| The bar fills evenly over 25 minutes | "the bar fills evenly over 25 minutes" |
| The Pomodoro is out of sight on other pages | "the Pomodoro is out of sight on other pages" |
| A study page address with extra parts | "a study page address with extra parts shows the Pomodoro" |
| The bar blinks when the time is up | "the bar blinks when the time is up" |
| No blinking with reduced motion | "the full bar stays still with reduced motion" |
| Grading after the time is up | "studying goes on after the time is up" |
| Header controls stay inside the safe area | "the header's controls stay inside the safe area: [screen]" |
| The bar reaches the bottom edge below the grading controls | "the bar lies below the grading controls" |

## Risks / Trade-offs

- [The device's clock is changed while a Pomodoro runs] → its end moves with it, since the spec measures
  time by the clock; the progress stays between 0% and 100%.
- [A screen reader may miss the announcement while the tab is in the background] → the text stays until
  the next Pomodoro starts, so it can still be read.

## Open questions

What the specs leave open, and the simplest choice made:

- **Reloading or closing the app** ends the Pomodoro, and the next start or continue begins a new one.
  F30 changes that.
- **Several tabs** each have their own Pomodoro until F30.
- **Failing to continue**: continuing makes no request of its own, so it can't fail. If the session opens
  and only its first card can't be loaded, the Pomodoro starts, as it does for a session without cards.
- **Leaving before the start is answered**: the session doesn't open, so no Pomodoro starts.
- **Percent shown**: rounded down to a whole percent; the fill itself is exact.
- **How the bar blinks**: the whole bar fades and returns, in the same colour.
- **An address of a source that doesn't exist** is still a study page, so a running Pomodoro is shown.
