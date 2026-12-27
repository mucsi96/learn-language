# Proposal

## Why

Backlog item **F30 `study-pomodoro` (extend)** - Pomodoro survives reloads. A focus period is only
worth something if it can be relied on. Today it ends as soon as the page is reloaded, the tab is
closed or the learner picks up another device, and the next session quietly starts a new 25 minutes,
so the break comes too late. The Pomodoro should belong to the learner, not to an open tab.

## What Changes

- The product remembers each learner's Pomodoro. Reloading, closing the tab, using another device or
  a restart of the product brings back the same Pomodoro with the same end.
- A Pomodoro whose time is up comes back as finished and stays so until the learner studies again.
- Starting or continuing to study goes by the remembered Pomodoro, so one started in another window
  runs on, and a window that is behind cannot overwrite a newer Pomodoro.
- When the Pomodoro cannot be saved, the one shown stays, the learner is told, and studying goes on.
- When it cannot be loaded, the study page says so and offers "Retry Pomodoro".
- Learners see and change only their own Pomodoro. Being allowed to read decks is enough for both;
  the permission to create decks is not needed.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `study-pomodoro`: the Pomodoro is remembered for the learner, with rules for restoring it, for
  several windows, and for saving or loading that fails.

## Impact

- Learners can trust the break to come on time, whatever happens to the tab or the device.
- Trouble with the Pomodoro never keeps anyone from studying: sessions, the order of cards, grading
  and scheduling are not affected.
- Pausing, resuming and resetting the Pomodoro are delivered by F31. This change adds no control
  other than "Retry Pomodoro".
