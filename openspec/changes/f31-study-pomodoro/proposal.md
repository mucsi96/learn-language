# Proposal

## Why

Backlog item **F31 `study-pomodoro` (extend)** - Pause, resume and reset the Pomodoro. A focus
period does not always go undisturbed. When the phone rings, the 25 minutes run on without the
learner, and the break is announced after far less studying than it should be. The only way to a
fresh Pomodoro is to wait until the time is up. The learner should be able to stop the timer, go on
with the time left, or begin again, without touching the study session.

## What Changes

- On study pages the profile menu offers "Pause Pomodoro" while the timer runs, "Resume Pomodoro"
  while it is paused, and "Reset Pomodoro" whenever there is one, also when its time is up.
- A paused Pomodoro stands still and keeps the time it has left, across pages, sources, reloads,
  devices and restarts of the product. Starting or continuing a session leaves it paused.
- Resetting starts a fresh 25 minutes and changes nothing else: the session, the order of cards, a
  revealed answer, whose turn it is and a grade that is being saved stay as they are.
- The three actions go by the remembered Pomodoro, so a window that is behind cannot undo what was
  done in another one. When an action cannot be saved, the timer shown stays and the learner is told.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `study-pomodoro`: a Pomodoro can also be paused, with rules for pausing, resuming and resetting it,
  for remembering a paused one, and for these actions failing.

## Impact

- The break comes after 25 minutes of studying, not 25 minutes after a start that was interrupted.
- Learners can begin a fresh focus period whenever they like, also in the middle of a card.
- Sessions, the order of cards, grading and scheduling are not affected.
- That resetting does not interrupt a card's audio is delivered with the audio, by F74.
