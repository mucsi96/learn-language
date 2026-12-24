---
name: fsrs
description: How Learn Language schedules flashcard reviews in server/ with the `fsrs` crate (open-spaced-repetition/fsrs-rs). Use when grading a card, computing a card's next due date, memory state or learning step, creating a new card's schedule, writing review logs, or testing any of these. Covers the FSRS-6 parameters, the learning-step and graduation rules the crate doesn't have, how the result maps to the `cards` and `review_logs` columns, and the reference reviews that keep the server compatible with the schedules production already holds.
---

# FSRS scheduling

Cards are scheduled with [FSRS](https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm)
through the [`fsrs`](https://crates.io/crates/fsrs) crate
([open-spaced-repetition/fsrs-rs](https://github.com/open-spaced-repetition/fsrs-rs)), version 7.

Production holds schedules written by the previous app, which ran ts-fsrs 6.0.1 with the
configuration below. The server continues them, so the rules on this page reproduce that scheduler
exactly. [`reference-reviews.json`](reference-reviews.json) holds review chains recorded from it
([`reference-reviews.mjs`](reference-reviews.mjs) regenerates them).

| Setting | Value |
| --- | --- |
| Model | FSRS-6 with its default weights: `fsrs::FSRS6_DEFAULT_PARAMETERS` (21 values) |
| Desired retention | 0.9 |
| Learning steps | 1 minute, 10 minutes |
| Relearning steps | 10 minutes |
| Graduating interval | 1 day |
| Short-term (same-day) stability | on |
| Fuzz | off |
| Maximum interval | 36500 days |

## Using the crate

- Build the model with `FSRS::new(&FSRS6_DEFAULT_PARAMETERS)` once and keep it in `AppState` or a
  `LazyLock`. **Never use `FSRS::default()` or `DEFAULT_PARAMETERS`.** They select FSRS-7, whose
  stability means something else, and would corrupt every stored schedule.
- Use only `FSRS::next_states(memory, 0.9, elapsed_days)`. It returns a `NextStates` holding the
  `MemoryState` and raw interval in days for each of `again`, `hard`, `good` and `easy`.
  Pass `None` for a `NEW` card. Otherwise pass
  `MemoryState { stability, difficulty, stability_fast: stability }`, because in FSRS-6
  `stability_fast` equals `stability`.
- The crate computes memory and intervals only. Card state, learning steps, counters and dates are
  this project's code, described below.
- Don't use the optimizer, simulator or Cost ADR APIs. Nothing in the product needs them.

Scheduling is a complex utility: a pure function with no I/O, for example
`review(card: &Schedule, rating: Rating, now: DateTime<Utc>) -> Review`. Keep it in its own module,
and have the grading handler call it and store the result.

## Review rules

The inputs are the card's `state`, `learning_steps` (index of the current step), `stability`,
`difficulty`, `reps`, `lapses` and `last_review`, plus a rating (`Again` 1, `Hard` 2, `Good` 3,
`Easy` 4) and `now`. The previous app graded only `Again` and `Good`. Add `Hard` and `Easy` only
when a spec asks for them; the rules and reference reviews cover them.

1. **Elapsed days**: 0 for a `NEW` card. Otherwise, the number of UTC calendar days from
   `last_review` to `now`: compare UTC dates, not 24-hour periods, so 23:59 → 00:05 is 1 day.
2. **Memory**: `next_states` for the elapsed days, taking the rated grade's memory. An elapsed
   time of 0 uses FSRS-6's short-term stability, which the crate applies by itself.
3. **Model interval**: the grade's raw interval, rounded to whole days and at least 1
   (`interval.round().max(1.0)`).
4. **Steps**: `REVIEW` and `RELEARNING` cards use the relearning steps. `NEW` and `LEARNING` cards
   use the learning steps. When `learning_steps` is at or past the end of the list, there is no step.
   - `REVIEW` card: `Again` → first relearning step (10 min), next step 0. Other grades have no
     step.
   - Other states: `Again` → first step, next step 0. `Hard` → mean of the first two steps, or 1.5 ×
     the first step if there is only one, with the step index unchanged. `Good` → the next step,
     with the index plus one, if a next step exists. `Easy` has no step.
5. **Interval**: a grade with a step uses the step's duration. A grade without one uses the model
   interval, at least 1 day (the graduating interval).
6. **Monotonic intervals**: for `Hard`, `Good` and `Easy`, compute the intervals of the lower grades
   by the same rules. Once one of those is a whole number of days, each higher grade's interval is
   at least one day longer than the previous one. A step's duration always takes precedence.
   Cap everything at 36500 days.
7. **Result**:
   - `due` = `now` + interval (minutes for steps, days otherwise). `last_review` = `now`.
   - `scheduled_days` = interval in whole days, rounded down (0 for a step).
   - `elapsed_days` = elapsed days from 1.
   - `reps` + 1. `lapses` + 1 when a `REVIEW` card is rated `Again`.
   - `state` and `learning_steps`: when the grade took a step, a `NEW` card becomes `LEARNING`, a
     `REVIEW` card becomes `RELEARNING`, and other states stay. `learning_steps` becomes the step's
     next index. Otherwise the card graduates: `state` = `REVIEW`, `learning_steps` = 0.

A new card is stored as `state` `NEW`, `stability` 0, `difficulty` 0, `elapsed_days` 0,
`scheduled_days` 0, `learning_steps` 0, `reps` 0, `lapses` 0, `due` = creation time and
`last_review` empty.

## Storage

The `db` skill's `cards` columns hold the result: `state` as `NEW`, `LEARNING`, `REVIEW` or
`RELEARNING`, `stability` and `difficulty` as `real`, and the rest as listed above. Each grading
also inserts a `review_logs` row with the rating, `review` = `now`, the optional `review_duration`
and `learning_partner_id`, and the card's **new** `state`, `due`, `stability`, `difficulty`,
`elapsed_days`, `scheduled_days` and `learning_steps`. Production rows have `last_elapsed_days`
empty; leave it empty.

## Testing

Unit test the scheduling function with `cargo test` (the `testing` skill's complex-utility
exception). Replay every chain in `reference-reviews.json` from a new card created at
`2026-01-01T08:00:00Z`. After each review, compare `state`, `learning_steps`, `scheduled_days`,
`elapsed_days`, `reps`, `lapses` and `due` exactly, and `stability` and `difficulty` to within 0.001.
The crate computes in `f32`, while ts-fsrs rounded to 8 decimals, so the last digit can differ.
Grading itself (what the learner sees next) is tested e2e like any other behavior.
