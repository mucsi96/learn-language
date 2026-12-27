# Proposal

## Why

Backlog item **F29 `study-pomodoro` (new)** - Study Pomodoro. Learners remember more when they study
in focused stretches with breaks between them, but nobody wants to set a timer before every session.
Starting to study should start a 25-minute focus period by itself, show quietly how much of it has
passed, and say when it is time for a break, without ever interrupting the card at hand.

## What Changes

- Starting or continuing a study session starts a 25-minute timer, the Pomodoro, unless one is
  already running. A session that could not be started does not start it.
- A thin bar along the bottom of the screen fills over the 25 minutes. It is shown only on study
  pages, and no remaining time is written out.
- When the time is up the full bar blinks and "Time for a break!" is announced. With reduced motion
  the bar stays still. The learner can go on studying.
- The timer belongs to the learner's studying as a whole, not to one source: switching sources,
  finishing a session or visiting other pages of the app neither stops nor restarts it.

## Capabilities

### New Capabilities

- `study-pomodoro`: the 25-minute focus timer of studying: when it starts, how its progress is
  shown, what happens when the time is up, and where it is shown.

### Modified Capabilities

(none)

## Impact

- Learners get a focus period and a reminder to take a break without doing anything extra.
- Study sessions, the order of cards, grading and scheduling are not affected by the timer.
- Keeping the timer when the page is reloaded, the tab is closed or the app is opened anew is
  delivered by F30; pausing, resuming and resetting it by F31. This change makes no promise about
  either, and offers no Pomodoro control.
