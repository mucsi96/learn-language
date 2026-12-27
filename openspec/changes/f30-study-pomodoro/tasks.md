# Tasks

UI tests go in `test/tests/study-pomodoro.ui.test.ts`, API tests in `test/tests/study-pomodoro.api.test.ts`,
with the titles from design.md "Scenario coverage". Each checkbox is done when its tests and the existing
suites pass.

## 1. The Pomodoro belongs to the learner

- [x] 1.1 Remember a Pomodoro per learner. Server: the `pomodoro_timers` migration with `schema.rs`; `ReadDecks` carries the token's `sub`; the `pomodoro` feature with `GET` and `PUT /api/pomodoro`, which refuses invalid and outdated changes. Tests: the user `ben` in `mock-oidc.json`, `getAccessTokenOf` in `auth.ts`, `createPomodoro` and `getPomodoro` in `db.ts`. Nothing in the app uses it yet. Scenarios: Impossible Pomodoros are refused; An end already past is possible; The Pomodoro of another learner cannot be reached; The Pomodoro requires permission to read decks.
- [ ] 1.2 Restore the Pomodoro when the app is opened, and start by the remembered one. Client: `usePomodoro` with the query and the `start` mutation (one at a time per window); `StudyPomodoro` works from `endsAt` and `knownAt`. Tests: `restart` in `pod.ts`; `signInAs` in `auth.ts`; the test of an unreadable source list expects two notifications. Scenarios: Starting a study session starts the Pomodoro; Continuing a study session starts the Pomodoro when none is running; Studying again after the time is up starts a fresh Pomodoro; Pomodoro runs independently of sources, sessions and navigation; Time passes while the device sleeps; A Pomodoro runs past midnight; A running Pomodoro survives closing the tab and a restart of the product; The Pomodoro is there in another browser; Restoring a finished Pomodoro does not restart it until study is started; A Pomodoro finished yesterday; A Pomodoro started in another window runs on; Permission to read decks is enough for the Pomodoro; Two learners do not share a Pomodoro.
- [ ] 1.3 Keep what studying has shown when restoring finishes late. Client: a successful start cancels the query before it sets its data. Test also "a late restoring does not replace a Pomodoro just started". Scenario: Studying starts before the Pomodoro is restored.

## 2. When the Pomodoro cannot be saved or loaded

- [ ] 2.1 Say "Could not save Pomodoro. Please retry." when a start or continuation can't look up or save it, also when a newer one refused the change. Client: `onError` of the `start` mutation; `notice` moves from `cards/api.ts` to `lib/notice.ts`. Scenarios: A running Pomodoro runs on when saving fails; A finished Pomodoro stays finished when saving fails; The first Pomodoro cannot be saved; Two windows start a Pomodoro at the same time; A change based on an outdated Pomodoro is refused.
- [ ] 2.2 Offer "Retry Pomodoro" on study pages when loading failed. Client: `study/PomodoroAlert.tsx`, rendered by `App` between the header and `main`; `loadFailed` and `retry` from `usePomodoro`. Scenarios: Failed restoration offers a retry without replacing the saved Pomodoro; Starting to study recovers from a failed loading; The alert is shown only on study pages.
