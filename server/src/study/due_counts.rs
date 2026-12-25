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

    /// Counts the cards a day's session holds before it starts: of the cards
    /// in due order, the first `card_limit`, and of those at most
    /// `new_card_limit` in the new state, earliest due first.
    pub fn before_session(
        states_in_due_order: impl IntoIterator<Item = CardState>,
        card_limit: usize,
        new_card_limit: usize,
    ) -> Self {
        let mut new_cards = 0;
        Self::tally(
            states_in_due_order
                .into_iter()
                .take(card_limit)
                .filter(|state| {
                    if *state != CardState::New {
                        return true;
                    }
                    new_cards += 1;
                    new_cards <= new_card_limit
                }),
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

    /// `count` cards in `state`.
    fn cards(state: CardState, count: usize) -> impl Iterator<Item = CardState> {
        std::iter::repeat_n(state, count)
    }

    fn counts(new: u32, learning: u32, review: u32, relearning: u32) -> DueCounts {
        DueCounts {
            new,
            learning,
            review,
            relearning,
        }
    }

    #[test]
    fn before_session_takes_the_limits_in_due_order() {
        use CardState::*;
        let cases: Vec<(&str, Vec<CardState>, usize, usize, DueCounts)> = vec![
            (
                "card limit of 0 counts nothing",
                cards(Review, 3).chain(cards(New, 2)).collect(),
                0,
                50,
                counts(0, 0, 0, 0),
            ),
            (
                "new-card limit of 0 counts no new card",
                cards(New, 2).chain(cards(Review, 3)).collect(),
                50,
                0,
                counts(0, 0, 3, 0),
            ),
            (
                "fewer cards than the card limit are all counted",
                cards(New, 2)
                    .chain(cards(Learning, 1))
                    .chain(cards(Relearning, 1))
                    .collect(),
                50,
                50,
                counts(2, 1, 0, 1),
            ),
            (
                "the card limit takes the earliest due",
                cards(New, 20)
                    .chain(cards(Learning, 15))
                    .chain(cards(Review, 10))
                    .chain(cards(Relearning, 25))
                    .collect(),
                50,
                50,
                counts(20, 15, 10, 5),
            ),
            (
                "more new cards than the new-card limit keeps the earliest",
                cards(New, 30).chain(cards(Review, 5)).collect(),
                50,
                10,
                counts(10, 0, 5, 0),
            ),
            (
                "new cards beyond the card limit are not counted",
                cards(Review, 45).chain(cards(New, 10)).collect(),
                50,
                50,
                counts(5, 0, 45, 0),
            ),
            (
                "the new-card limit applies within the card limit",
                cards(New, 8).chain(cards(Review, 8)).collect(),
                10,
                5,
                counts(5, 0, 2, 0),
            ),
        ];
        for (name, states, card_limit, new_card_limit, expected) in cases {
            assert_eq!(
                DueCounts::before_session(states, card_limit, new_card_limit),
                expected,
                "{name}"
            );
        }
    }
}
