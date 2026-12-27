# Tasks

UI tests go in `test/tests/study-pomodoro.ui.test.ts` with the titles from design.md "Scenario coverage".
Each checkbox is done when its tests and the existing suites pass.

## 1. A focus timer on study pages

- [x] 1.1 Start a Pomodoro with "Start study session" and show its progress. Client: `study/pomodoro.ts` with `usePomodoro` (starts only if none is running) and `pomodoroProgress`; `study/StudyPomodoro.tsx` with the bar and its one-second interval; `App` renders it and passes `start` to `StudyPage` as `onSessionOpen`, called when a started session opens. After 25 minutes the bar stays full. Scenarios: Starting a study session starts the Pomodoro; A failed study session start does not start the Pomodoro; The bar fills evenly over 25 minutes; Time passes while the device sleeps; A Pomodoro runs past midnight; A study page address with extra parts; Header controls stay inside the safe area; The bar reaches the bottom edge below the grading controls.
- [x] 1.2 Start a Pomodoro with "Continue study session" too. Client: `openSession` in `StudyPage`, used by both buttons. Scenarios: Continuing a study session starts the Pomodoro when none is running; Pomodoro runs independently of sources, sessions and navigation.

## 2. Time for a break

- [ ] 2.1 Blink and announce "Time for a break!" when the time is up, on study pages only and until a new Pomodoro starts. Client: the `pomodoro-blink` animation in `index.css`, used unless reduced motion is asked for; the always present, visually hidden status in `StudyPomodoro`. Scenarios: The bar blinks when the time is up; No blinking with reduced motion; Studying again after the time is up starts a fresh Pomodoro; The Pomodoro is out of sight on other pages; Grading after the time is up.
