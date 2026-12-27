//! How a card has been going, from every grading of it.

use super::schedule::Rating;

/// How the latest gradings of a card went.
#[derive(Clone, Copy)]
pub struct History {
    /// How many of the latest gradings in a row were correct.
    pub streak: usize,
    /// The latest grading weighed as much as all earlier ones together, in
    /// whole percents.
    pub score: usize,
}

impl History {
    /// The history that `ratings`, latest first, make; `None` without any.
    pub fn of(ratings: &[Rating]) -> Option<Self> {
        let (latest, earlier) = ratings.split_first()?;
        let latest = usize::from(latest.is_correct());
        let correct = earlier.iter().filter(|rating| rating.is_correct()).count();
        let count = earlier.len();
        Some(Self {
            streak: ratings
                .iter()
                .take_while(|rating| rating.is_correct())
                .count(),
            // Half of each share, rounded half up; a single grading counts alone.
            score: (100 * (latest * count + correct) + count)
                .checked_div(2 * count)
                .unwrap_or(100 * latest),
        })
    }
}
