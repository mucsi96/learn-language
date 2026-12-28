# Proposal

## Why

Backlog item **F50 `ai-model-settings` (extend)** - Primary model per task. The learner can already
enable several chat models for one AI task, for example to compare them. A card can hold only one
translation, though, so the learner has to say whose answer counts. The primary model of a task is
that choice. It has to exist before the first AI feature arrives.

## What Changes

- Beside each switch on the "Data Models" page, a primary choice shows whether the model is the
  task's primary model and lets the learner make it so. It is available only for enabled models.
- A task has at most one primary model: choosing another one replaces it. The choice changes at once
  and goes back, with a notification, when saving fails.
- Disabling the primary model leaves the task without one until the learner chooses again. The
  product never picks a primary model by itself.
- The starting choices of a newly set up product get their primary models: "claude-opus-4-8" for Card
  Generation and "claude-haiku-4-5" for Answer Check.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `ai-model-settings`: adds the primary model of a task. The starting choices, the refusal of unknown
  models and tasks, taking back a choice that cannot be saved, the small-screen layout and the
  permission rule now cover it too.

## Impact

- The learner decides whose answer each AI task will use, and still may enable further models.
- No AI task exists yet, so the choice has no other effect for now. How a task asks its enabled
  models, and what happens when the primary model fails, comes with the first item in which the
  learner can see it: completing drafts (F56). The backlog says so.
- Cards, sources and study are not affected.
