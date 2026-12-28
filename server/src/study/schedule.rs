//! When a card is due again after a grading: FSRS-6 with fixed settings.
//!
//! The model gives each grade's memory and interval in days; the learning
//! and relearning steps, the day arithmetic and the card's counters are the
//! rules on top of it.

use std::sync::LazyLock;

use chrono::{DateTime, TimeDelta, Utc};
use fsrs::{FSRS, FSRS6_DEFAULT_PARAMETERS, MemoryState, NextStates};
use serde::{Deserialize, Serialize};

/// The chance of recalling a card on its due day the intervals aim for.
const DESIRED_RETENTION: f32 = 0.9;
/// Minutes between gradings of a card being learned.
const LEARNING_STEPS: [f64; 2] = [1.0, 10.0];
/// Minutes between gradings of a forgotten card being relearned.
const RELEARNING_STEPS: [f64; 1] = [10.0];
/// No card is scheduled further ahead than this.
const MAXIMUM_INTERVAL_DAYS: u32 = 36_500;

static MODEL: LazyLock<FSRS> = LazyLock::new(|| {
    FSRS::new(&FSRS6_DEFAULT_PARAMETERS).expect("the FSRS-6 default parameters are valid")
});

/// Where a card is in its learning.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all(serialize = "lowercase", deserialize = "SCREAMING_SNAKE_CASE"))]
pub enum CardState {
    New,
    Learning,
    Review,
    Relearning,
}

impl CardState {
    /// The state as the database stores it.
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::New => "NEW",
            Self::Learning => "LEARNING",
            Self::Review => "REVIEW",
            Self::Relearning => "RELEARNING",
        }
    }

    /// The state a stored value names, if any.
    pub fn parse(stored: &str) -> Option<Self> {
        [Self::New, Self::Learning, Self::Review, Self::Relearning]
            .into_iter()
            .find(|state| state.as_str() == stored)
    }
}

/// How well the learner remembered a card.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize)]
pub enum Rating {
    Again,
    Hard,
    Good,
    Easy,
}

impl Rating {
    /// Whether the card was remembered well enough: Good or Easy.
    pub fn is_correct(self) -> bool {
        matches!(self, Self::Good | Self::Easy)
    }
}

/// A card's scheduling state.
#[derive(Clone, Debug, PartialEq)]
pub struct Schedule {
    pub state: CardState,
    pub due: DateTime<Utc>,
    pub stability: f32,
    pub difficulty: f32,
    pub elapsed_days: u32,
    pub scheduled_days: u32,
    /// Index of the current learning or relearning step.
    pub learning_steps: i32,
    pub reps: i32,
    pub lapses: i32,
    pub last_review: Option<DateTime<Utc>>,
}

/// The time until a card is due again.
#[derive(Clone, Copy)]
enum Interval {
    /// A learning or relearning step, with the step index it leads to.
    Step {
        minutes: f64,
        next_index: i32,
    },
    Days(u32),
}

/// The schedule after grading the card `rating` at `now`.
pub fn review(schedule: &Schedule, rating: Rating, now: DateTime<Utc>) -> Schedule {
    let elapsed_days = match (schedule.state, schedule.last_review) {
        (CardState::New, _) | (_, None) => 0,
        (_, Some(last_review)) => calendar_days(last_review, now),
    };
    let memory = (schedule.state != CardState::New).then_some(MemoryState {
        stability: schedule.stability,
        difficulty: schedule.difficulty,
        stability_fast: schedule.stability,
    });
    let next = MODEL
        .next_states(memory, DESIRED_RETENTION, elapsed_days)
        .expect("the model schedules any memory state");
    let graded = match rating {
        Rating::Again => &next.again,
        Rating::Hard => &next.hard,
        Rating::Good => &next.good,
        Rating::Easy => &next.easy,
    };
    let interval = intervals(schedule, &next)[rating as usize];

    let (state, learning_steps, due, scheduled_days) = match interval {
        Interval::Step {
            minutes,
            next_index,
        } => {
            let state = match schedule.state {
                CardState::New => CardState::Learning,
                CardState::Review => CardState::Relearning,
                other => other,
            };
            // Whole steps are minutes; Hard's half-way step may add seconds.
            let delay = TimeDelta::milliseconds((minutes * 60_000.0).round() as i64);
            (state, next_index, now + delay, 0)
        }
        Interval::Days(days) => (
            CardState::Review,
            0,
            now + TimeDelta::days(days.into()),
            days,
        ),
    };
    let forgotten = schedule.state == CardState::Review && rating == Rating::Again;

    Schedule {
        state,
        due,
        stability: graded.memory.stability,
        difficulty: graded.memory.difficulty,
        elapsed_days,
        scheduled_days,
        learning_steps,
        reps: schedule.reps + 1,
        lapses: schedule.lapses + i32::from(forgotten),
        last_review: Some(now),
    }
}

/// Each grade's interval, Again to Easy.
fn intervals(schedule: &Schedule, next: &NextStates) -> [Interval; 4] {
    let mut intervals = [Interval::Days(0); 4];
    let mut lower_days = None;
    for (grade, rating) in [Rating::Again, Rating::Hard, Rating::Good, Rating::Easy]
        .into_iter()
        .enumerate()
    {
        let state = [&next.again, &next.hard, &next.good, &next.easy][grade];
        intervals[grade] = step(schedule, rating).unwrap_or_else(|| {
            let model = state.interval.round().max(1.0) as u32;
            // A better grade never comes back sooner than a worse one.
            let days = lower_days.map_or(model, |lower: u32| model.max(lower + 1));
            Interval::Days(days.min(MAXIMUM_INTERVAL_DAYS))
        });
        lower_days = match intervals[grade] {
            Interval::Days(days) => Some(days),
            Interval::Step { .. } => None,
        };
    }
    intervals
}

/// The learning or relearning step `rating` takes, if any.
fn step(schedule: &Schedule, rating: Rating) -> Option<Interval> {
    let steps: &[f64] = match schedule.state {
        CardState::New | CardState::Learning => &LEARNING_STEPS,
        CardState::Review | CardState::Relearning => &RELEARNING_STEPS,
    };
    let index = usize::try_from(schedule.learning_steps)
        .ok()
        .filter(|&index| index < steps.len())?;
    let step = |minutes: f64, next_index: usize| Interval::Step {
        minutes,
        next_index: i32::try_from(next_index).expect("step lists are short"),
    };
    match (rating, schedule.state) {
        (Rating::Again, _) => Some(step(steps[0], 0)),
        (_, CardState::Review) | (Rating::Easy, _) => None,
        (Rating::Hard, _) => {
            let minutes = match steps {
                [only] => 1.5 * only,
                _ => (steps[0] + steps[1]) / 2.0,
            };
            Some(step(minutes, index))
        }
        (Rating::Good, _) => steps
            .get(index + 1)
            .map(|&minutes| step(minutes, index + 1)),
    }
}

/// UTC calendar days from `from` to `to`: 23:59 to 00:05 the next day is one.
pub fn calendar_days(from: DateTime<Utc>, to: DateTime<Utc>) -> u32 {
    let days = (to.date_naive() - from.date_naive()).num_days();
    u32::try_from(days).unwrap_or(0)
}

#[cfg(test)]
mod tests {
    use chrono::{DateTime, Utc};
    use serde::Deserialize;

    use super::{CardState, Rating, Schedule, review};

    #[derive(Deserialize)]
    struct Chain {
        name: String,
        reviews: Vec<Grading>,
    }

    #[derive(Deserialize)]
    struct Grading {
        rating: Rating,
        now: DateTime<Utc>,
        after: Expected,
    }

    #[derive(Deserialize)]
    #[serde(rename_all = "camelCase")]
    struct Expected {
        state: CardState,
        learning_steps: i32,
        stability: f32,
        difficulty: f32,
        scheduled_days: u32,
        elapsed_days: u32,
        reps: i32,
        lapses: i32,
        last_review: DateTime<Utc>,
        due: DateTime<Utc>,
    }

    fn new_card(created: DateTime<Utc>) -> Schedule {
        Schedule {
            state: CardState::New,
            due: created,
            stability: 0.0,
            difficulty: 0.0,
            elapsed_days: 0,
            scheduled_days: 0,
            learning_steps: 0,
            reps: 0,
            lapses: 0,
            last_review: None,
        }
    }

    #[test]
    fn replays_the_reference_reviews() {
        let chains: Vec<Chain> = serde_json::from_str(include_str!(
            "../../../.agents/skills/fsrs/reference-reviews.json"
        ))
        .expect("the reference reviews parse");
        let created = "2026-01-01T08:00:00Z".parse().expect("a moment");

        for chain in chains {
            let mut schedule = new_card(created);
            for (number, grading) in chain.reviews.into_iter().enumerate() {
                schedule = review(&schedule, grading.rating, grading.now);
                let at = format!("{}, review {}", chain.name, number + 1);
                let expected = grading.after;
                assert_eq!(schedule.state, expected.state, "state in {at}");
                assert_eq!(
                    schedule.learning_steps, expected.learning_steps,
                    "steps in {at}"
                );
                assert_eq!(
                    schedule.scheduled_days, expected.scheduled_days,
                    "scheduled days in {at}"
                );
                assert_eq!(
                    schedule.elapsed_days, expected.elapsed_days,
                    "elapsed days in {at}"
                );
                assert_eq!(schedule.reps, expected.reps, "reps in {at}");
                assert_eq!(schedule.lapses, expected.lapses, "lapses in {at}");
                assert_eq!(schedule.due, expected.due, "due in {at}");
                assert_eq!(
                    schedule.last_review,
                    Some(expected.last_review),
                    "last review in {at}"
                );
                assert!(
                    (schedule.stability - expected.stability).abs() < 0.001,
                    "stability in {at}: {} is not {}",
                    schedule.stability,
                    expected.stability
                );
                assert!(
                    (schedule.difficulty - expected.difficulty).abs() < 0.001,
                    "difficulty in {at}: {} is not {}",
                    schedule.difficulty,
                    expected.difficulty
                );
            }
        }
    }
}
