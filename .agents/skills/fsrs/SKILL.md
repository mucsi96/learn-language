---
name: fsrs
description: Spaced-repetition scheduling of flashcard reviews with the fsrs crate. Use when grading cards, scheduling new or reviewed cards, writing review logs, or testing scheduling.
---

# FSRS scheduling

## Configuration

- Crate: [`fsrs`](https://crates.io/crates/fsrs) 7 ([fsrs-rs](https://github.com/open-spaced-repetition/fsrs-rs))
- Model: FSRS-6, `FSRS::new(&FSRS6_DEFAULT_PARAMETERS)`
- Desired retention: 0.9
- Learning steps: 1 min, 10 min
- Relearning steps: 10 min
- Graduating interval: 1 day
- Maximum interval: 36500 days
- No fuzz

## Crate usage

- Create the model once (`AppState` or `LazyLock`).
- Never use `FSRS::default()` or `DEFAULT_PARAMETERS`: they select FSRS-7.
- Use only `next_states(memory, 0.9, elapsed_days)`.
- Memory: `None` for `NEW`; otherwise `MemoryState { stability, difficulty, stability_fast: stability }`.
- The crate gives memory and raw intervals only. States, steps, counters and dates are app code.
- No optimizer, simulator or Cost ADR.
- Scheduling is one pure function in its own module, e.g. `review(&Schedule, Rating, now) -> Review`.

## Review rules

Ratings: `Again` 1, `Hard` 2, `Good` 3, `Easy` 4. Implement only the grades the specs use.

1. **Elapsed days**
   - `NEW`: 0
   - Otherwise: UTC calendar days from `last_review` to `now` (23:59 → 00:05 = 1)
2. **Memory**: the rated grade's `MemoryState` from `next_states`
3. **Model interval**: `interval.round().max(1.0)` days
4. **Step list**
   - `NEW`, `LEARNING`: learning steps
   - `REVIEW`, `RELEARNING`: relearning steps
   - `learning_steps` at or past the end of the list: no step
5. **Step per grade**
   - `REVIEW` + `Again`: first relearning step, next index 0
   - `REVIEW` + other grades: no step
   - Other states + `Again`: first step, next index 0
   - Other states + `Hard`: mean of the first two steps (1.5 × first if only one), index unchanged
   - Other states + `Good`: next step, index + 1, if one exists
   - `Easy`: no step
6. **Interval**
   - With a step: the step's duration
   - Without: model interval, at least 1 day
   - `Hard`/`Good`/`Easy`: once a lower grade's interval is in days, each higher grade gets at least 1 day more (steps excepted)
   - Cap at 36500 days
7. **Result**
   - `due` = `now` + interval; `last_review` = `now`
   - `scheduled_days` = interval floored to days (0 for a step)
   - `elapsed_days` = step 1
   - `reps` + 1; `lapses` + 1 when a `REVIEW` card gets `Again`
   - Step taken: `NEW` → `LEARNING`, `REVIEW` → `RELEARNING`, others unchanged; `learning_steps` = next index
   - No step: `state` = `REVIEW`, `learning_steps` = 0

## New card

- `state` `NEW`; `stability`, `difficulty`, `elapsed_days`, `scheduled_days`, `learning_steps`, `reps`, `lapses` all 0
- `due` = creation time; `last_review` empty

## Storage

- `cards.state`: `NEW`, `LEARNING`, `REVIEW`, `RELEARNING`
- One `review_logs` row per grading:
  - `rating`, `review` = `now`, optional `review_duration` and `learning_partner_id`
  - The card's new `state`, `due`, `stability`, `difficulty`, `elapsed_days`, `scheduled_days`, `learning_steps`
  - `last_elapsed_days` empty

## Testing

- Unit test the scheduling function (`cargo test`).
- Replay every chain in [`reference-reviews.json`](reference-reviews.json), starting from a new card created at `2026-01-01T08:00:00Z`.
- Exact: `state`, `learning_steps`, `scheduled_days`, `elapsed_days`, `reps`, `lapses`, `due`
- Within 0.001: `stability`, `difficulty`
- Grading behavior is tested e2e.
