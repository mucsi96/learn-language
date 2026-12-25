//! How many of a source's cards are due today, by learning state.

use serde::Serialize;

use super::schedule::CardState;

/// The number of cards due in each learning state.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize)]
pub struct DueCounts {
    pub new: u32,
    pub learning: u32,
    pub review: u32,
    pub relearning: u32,
}

impl DueCounts {
    /// Counts every card under its state.
    pub fn tally(states: impl IntoIterator<Item = CardState>) -> Self {
        states
            .into_iter()
            .fold(Self::default(), |mut counts, state| {
                *counts.of(state) += 1;
                counts
            })
    }

    fn of(&mut self, state: CardState) -> &mut u32 {
        match state {
            CardState::New => &mut self.new,
            CardState::Learning => &mut self.learning,
            CardState::Review => &mut self.review,
            CardState::Relearning => &mut self.relearning,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tally_counts_each_state() {
        use CardState::*;
        let counts = DueCounts::tally([Review, New, Relearning, New, Review, New]);
        assert_eq!(
            counts,
            DueCounts {
                new: 3,
                learning: 0,
                review: 2,
                relearning: 1
            }
        );
    }

    #[test]
    fn tally_of_no_cards_is_zero() {
        assert_eq!(DueCounts::tally([]), DueCounts::default());
    }
}
