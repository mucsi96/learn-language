//! Which of a source's due cards a day's session holds, in what order, and
//! whose card each is.

use std::collections::VecDeque;

use super::schedule::CardState;

/// How many cards, and how many new cards, a day's session holds; `None`
/// sets no limit.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Limits {
    pub cards: Option<usize>,
    pub new_cards: Option<usize>,
}

/// The cards a day's session holds, in the order they have when the learner
/// studies alone, from the cards that qualify in due order: the first `limits.cards`, and of those every card that is not
/// new and the first `limits.new_cards` new ones. With a new-card limit, the
/// cards that are not new come first and the new ones after them, each group
/// still earliest due first.
pub fn select<T>(
    due_order: impl IntoIterator<Item = (T, CardState)>,
    limits: Limits,
) -> Vec<(T, CardState)> {
    let mut new_cards = 0;
    let held = due_order
        .into_iter()
        .take(limits.cards.unwrap_or(usize::MAX))
        .filter(|(_, state)| {
            if *state != CardState::New {
                return true;
            }
            new_cards += 1;
            limits.new_cards.is_none_or(|limit| new_cards <= limit)
        });
    if limits.new_cards.is_none() {
        return held.collect();
    }
    let (not_new, new): (Vec<_>, Vec<_>) = held.partition(|(_, state)| *state != CardState::New);
    not_new.into_iter().chain(new).collect()
}

/// Who studies a session: the learner alone, or the learner taking turns with
/// the source's learning partner.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum StudyMode {
    Solo,
    WithPartner,
}

impl StudyMode {
    /// The mode as the database stores it.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Solo => "SOLO",
            Self::WithPartner => "WITH_PARTNER",
        }
    }

    /// The mode a stored value names, if any.
    pub fn parse(stored: &str) -> Option<Self> {
        [Self::Solo, Self::WithPartner]
            .into_iter()
            .find(|mode| mode.as_str() == stored)
    }
}

/// Each of `cards` with its person, in the session's order: the two `people`
/// take turns, the first of them starting, until no card is left. The learner
/// (`None`) takes the first remaining card and a partner the last, so a
/// learner alone on both turns keeps the cards' order.
pub fn take_turns<T>(
    cards: impl IntoIterator<Item = T>,
    people: [Option<i32>; 2],
) -> Vec<(T, Option<i32>)> {
    let mut remaining: VecDeque<T> = cards.into_iter().collect();
    people
        .into_iter()
        .cycle()
        .map_while(|person| {
            let card = match person {
                None => remaining.pop_front(),
                Some(_) => remaining.pop_back(),
            };
            card.map(|card| (card, person))
        })
        .collect()
}

/// Whose card a card of `person` becomes when it changes hands, while the
/// source has the partner `source_partner`: a partner's goes to the learner
/// (`None`), and the learner's to the source's partner, or stays the learner's
/// when there is none.
pub fn hand_over(person: Option<i32>, source_partner: Option<i32>) -> Option<i32> {
    match person {
        Some(_) => None,
        None => source_partner,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// `count` cards in `state`.
    fn cards(state: CardState, count: usize) -> impl Iterator<Item = CardState> {
        std::iter::repeat_n(state, count)
    }

    fn limits(cards: Option<usize>, new_cards: Option<usize>) -> Limits {
        Limits { cards, new_cards }
    }

    #[test]
    fn select_applies_the_limits_and_the_order() {
        use CardState::*;
        // The states in due order, the limits, and the due-order positions of
        // the selected cards in the session's order.
        let cases: Vec<(&str, Vec<CardState>, Limits, Vec<usize>)> = vec![
            (
                "card limit of 0 holds nothing",
                cards(Review, 3).chain(cards(New, 2)).collect(),
                limits(Some(0), Some(50)),
                vec![],
            ),
            (
                "new-card limit of 0 holds no new card",
                cards(New, 2).chain(cards(Review, 3)).collect(),
                limits(Some(50), Some(0)),
                vec![2, 3, 4],
            ),
            (
                "fewer cards than the card limit are all held",
                cards(New, 2)
                    .chain(cards(Learning, 1))
                    .chain(cards(Relearning, 1))
                    .collect(),
                limits(Some(50), Some(50)),
                vec![2, 3, 0, 1],
            ),
            (
                "the card limit takes the earliest due",
                cards(New, 20)
                    .chain(cards(Learning, 15))
                    .chain(cards(Review, 10))
                    .chain(cards(Relearning, 25))
                    .collect(),
                limits(Some(50), Some(50)),
                (20..50).chain(0..20).collect(),
            ),
            (
                "more new cards than the new-card limit keeps the earliest",
                cards(New, 30).chain(cards(Review, 5)).collect(),
                limits(Some(50), Some(10)),
                (30..35).chain(0..10).collect(),
            ),
            (
                "new cards beyond the card limit are left out",
                cards(Review, 45).chain(cards(New, 10)).collect(),
                limits(Some(50), Some(50)),
                (0..50).collect(),
            ),
            (
                "the new-card limit applies within the card limit",
                cards(New, 8).chain(cards(Review, 8)).collect(),
                limits(Some(10), Some(5)),
                vec![8, 9, 0, 1, 2, 3, 4],
            ),
            (
                "the card limit before the new-card limit",
                vec![New, New, Review, Review],
                limits(Some(3), Some(1)),
                vec![2, 0],
            ),
            (
                "no limits hold every card in due order",
                cards(New, 60).chain(cards(Review, 3)).collect(),
                limits(None, None),
                (0..63).collect(),
            ),
            (
                "no card limit holds every card within the new-card limit",
                cards(New, 60).chain(cards(Review, 3)).collect(),
                limits(None, Some(2)),
                vec![60, 61, 62, 0, 1],
            ),
            (
                "no new-card limit holds every new card within the card limit",
                cards(New, 5).chain(cards(Review, 2)).collect(),
                limits(Some(6), None),
                (0..6).collect(),
            ),
            (
                "without a new-card limit the order stays due order",
                vec![New, Review, Learning, New, Relearning],
                limits(Some(50), None),
                vec![0, 1, 2, 3, 4],
            ),
            (
                "with a new-card limit the cards that are not new come first",
                vec![New, Review, Learning, New, Relearning],
                limits(Some(50), Some(50)),
                vec![1, 2, 4, 0, 3],
            ),
        ];
        for (name, states, limits, expected) in cases {
            let selected: Vec<usize> = select(states.into_iter().enumerate(), limits)
                .into_iter()
                .map(|(position, _)| position)
                .collect();
            assert_eq!(selected, expected, "{name}");
        }
    }
}
