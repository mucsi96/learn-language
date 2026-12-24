---
name: fsrs
description: FSRS review scheduling. Use when grading a card, creating a card's schedule, or writing review logs.
---

# FSRS scheduling

Scheduling is one pure function in its own module, e.g. `review(&Schedule, Rating, now) -> Review`, built on the [`fsrs`](https://crates.io/crates/fsrs) crate.

Done when it replays every chain in [`reference-reviews.json`](reference-reviews.json), starting from a `NEW` card created at `2026-01-01T08:00:00Z`:

- exact: `state`, `learning_steps`, `scheduled_days`, `elapsed_days`, `reps`, `lapses`, `due`
- within 0.001: `stability`, `difficulty`

That replay is the function's unit test.

## Configuration

- Model: FSRS-6, `FSRS::new(&FSRS6_DEFAULT_PARAMETERS)`, built once. `FSRS::default()` selects FSRS-7 and fails the replay.
- Desired retention: 0.9
- Learning steps: 1 min, 10 min
- Relearning step: 10 min
- Graduating interval: 1 day
- Maximum interval: 36500 days
- No fuzz

## The crate's part

- `next_states(memory, 0.9, elapsed_days)` returns each grade's `MemoryState` and raw interval in days.
- `memory` is `None` for a `NEW` card. Otherwise it is `MemoryState { stability, difficulty, stability_fast: stability }`.
- Everything below is app code.

## Review rules

Ratings are `Again` 1, `Hard` 2, `Good` 3 and `Easy` 4. The rules cover all four; implement the ones the specs use.

1. **Elapsed days**: 0 for `NEW`. Otherwise, UTC calendar days from `last_review` to `now` (23:59 → 00:05 is 1).
2. **Memory**: the rated grade's `MemoryState`.
3. **Model interval**: `interval.round().max(1.0)` days.
4. **Step list**: learning steps for `NEW` and `LEARNING`, relearning steps for `REVIEW` and `RELEARNING`. If `learning_steps` is at or past the end of the list, no grade takes a step.
5. **Step taken**:
   - `REVIEW`: `Again` takes the first step and next index 0.
   - Other states:
     - `Again` takes the first step, next index 0.
     - `Hard` takes the mean of the first two steps (1.5 × the first if there is one step), index unchanged.
     - `Good` takes the next step, index + 1, when one exists.
6. **Interval**:
   - A grade that takes a step uses the step's duration.
   - Any other grade uses the model interval, at least 1 day.
   - For `Hard`, `Good` and `Easy`: once a lower grade's interval is in whole days, each higher grade gets at least 1 day more.
   - Cap at 36500 days.
7. **New values**:
   - `due` = `now` + interval
   - `last_review` = `now`
   - `scheduled_days` = interval floored to whole days
   - `elapsed_days` = rule 1
   - `reps` + 1
   - `lapses` + 1 when a `REVIEW` card gets `Again`
   - Step taken: `NEW` → `LEARNING`, `REVIEW` → `RELEARNING`, other states stay the same; `learning_steps` = next index
   - Otherwise: `state` = `REVIEW`, `learning_steps` = 0

## New card

- `state` = `NEW`, `due` = creation time, `last_review` = null.
- Every number is 0: `stability`, `difficulty`, `elapsed_days`, `scheduled_days`, `learning_steps`, `reps`, `lapses`.

## Review log

Each grading inserts one `review_logs` row with:

- `rating`
- `review` = `now`
- `review_duration` and `learning_partner_id`, when given
- the card's new `state`, `due`, `stability`, `difficulty`, `elapsed_days`, `scheduled_days` and `learning_steps`
- `last_elapsed_days` = null
