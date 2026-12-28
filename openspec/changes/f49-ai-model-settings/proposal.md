# Proposal

## Why

Backlog item **F49 `ai-model-settings` (new)** - Choose AI models per task. The product is about to
use AI for several different tasks, such as translating words or checking a typed answer. Chat models
differ in quality, speed and price, and the best one for a short classification is rarely the best
one for writing an explanation. The learner, who pays for the calls, wants to decide which models may
be used for which task before the first AI feature arrives.

## What Changes

- The Settings area gets a page "Data Models" with a matrix: one row per chat model, marked with its
  provider, and one column per AI task.
- A switch in each cell enables or disables that model for that task. It changes at once and is saved
  in the background; when saving fails, it goes back and the learner is told.
- "Enable all models" in a task's column enables every model for that task in one step.
- A newly set up product starts with a few models enabled for card generation and answer checking.
- "Data Models" becomes the first page of the settings navigation, so "Settings" in the profile menu
  opens it.

## Capabilities

### New Capabilities

- `ai-model-settings`: the "Data Models" settings page, the chat models and AI tasks it offers,
  enabling and disabling a model for a task, enabling all models for a task, the starting choices,
  and who may see and change them.

### Modified Capabilities

- `app-shell`: the "Settings" entry in the profile menu opens "Data Models", now the first page of
  the settings navigation.

## Impact

- The learner controls which models, and so which providers, each AI task may use.
- No AI task exists yet, so the choices have no other effect for now. The items that bring AI tasks
  rely on them.
- Choosing the primary model of a task is not part of this change (F50). Image models (F52) and
  voices (F54) get their own settings pages.
- Cards, sources and study are not affected.
