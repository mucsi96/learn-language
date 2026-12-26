//! How many of a source's cards are due today, by learning state.

use serde::Serialize;

use super::schedule::CardState;
use super::session_cards::{self, Limits};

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

    /// Counts the cards a day's session holds before it starts, from the
    /// cards that qualify in due order (see [`session_cards::select`]).
    pub fn before_session(
        states_in_due_order: impl IntoIterator<Item = CardState>,
        limits: Limits,
    ) -> Self {
        let in_due_order = states_in_due_order.into_iter().map(|state| ((), state));
        Self::tally(
            session_cards::select(in_due_order, limits)
                .into_iter()
                .map(|(_, state)| state),
        )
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
