//! Which of a source's due cards a day's session holds, in what order, and
//! whose card each is.

use std::cmp::Reverse;
use std::collections::VecDeque;

use chrono::{DateTime, TimeDelta, Utc};

use super::schedule::{CardState, Rating};

/// How many cards, and how many new cards, a day's session holds; `None`
/// sets no limit.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Limits {
    pub cards: Option<usize>,
    pub new_cards: Option<usize>,
}

impl Limits {
    /// What is left of the limits for cards joining a session that holds cards
    /// in the states `held`: every held card takes a place, and those still new
    /// take one of a new card. There is always a new-card limit left, one never
    /// reached when the source sets none, so that [`select`] puts the joining
    /// cards that are not new first.
    pub fn left_beside(self, held: &[CardState]) -> Self {
        let held_new = held.iter().filter(|state| **state == CardState::New);
        Self {
            cards: self.cards.map(|limit| limit.saturating_sub(held.len())),
            new_cards: Some(
                self.new_cards
                    .map_or(usize::MAX, |limit| limit.saturating_sub(held_new.count())),
            ),
        }
    }
}

/// The cards a day's session takes, in the order they have when the learner
/// studies alone, from the cards that qualify in the order they are given: the
/// first `limits.cards`, and of those every card that is not new and the first
/// `limits.new_cards` new ones. With a new-card limit, the cards that are not
/// new come first and the new ones after them, each group still in the given
/// order.
pub fn select<T>(
    qualifying: impl IntoIterator<Item = (T, CardState)>,
    limits: Limits,
) -> Vec<(T, CardState)> {
    let mut new_cards = 0;
    let taken = qualifying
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
        return taken.collect();
    }
    let (not_new, new): (Vec<_>, Vec<_>) = taken.partition(|(_, state)| *state != CardState::New);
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

/// How a person graded a card, and when.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Grading {
    pub rating: Rating,
    pub at: DateTime<Utc>,
}

/// How hard a card is at `now` for a person whose grading that counts is
/// `grading`: the time since then, at least a day, multiplied by the grade's
/// weight. A card the person never graded is as hard as 120 days.
pub fn hardness(grading: Option<Grading>, now: DateTime<Utc>) -> TimeDelta {
    let Some(Grading { rating, at }) = grading else {
        return TimeDelta::days(120);
    };
    let weight = match rating {
        Rating::Again => 3,
        Rating::Hard => 2,
        Rating::Good => 1,
        Rating::Easy => 0,
    };
    (now - at).max(TimeDelta::days(1)) * weight
}

/// How hard a card is for each of the two people of a session studied
/// together.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Hardness {
    pub learner: TimeDelta,
    pub partner: TimeDelta,
}

/// The cards of a session studied together, from the hardest for the learner
/// compared with the partner to the hardest for the partner. Of equal
/// differences the card with the greater of its two values comes first; cards
/// that tie in both keep their order.
pub fn rank<T>(mut cards: Vec<(T, Hardness)>) -> Vec<T> {
    cards.sort_by_key(|(_, Hardness { learner, partner })| {
        Reverse((*learner - *partner, *learner.max(partner)))
    });
    cards.into_iter().map(|(card, _)| card).collect()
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

    #[test]
    fn joining_cards_take_the_places_left_in_the_session() {
        use CardState::*;
        // The states of the cards held, the source's limits, the states of the
        // joining cards in their order, and the positions of those selected.
        type Case = (
            &'static str,
            Vec<CardState>,
            Limits,
            Vec<CardState>,
            Vec<usize>,
        );
        let cases: Vec<Case> = vec![
            (
                "one place is left",
                cards(New, 49).collect(),
                limits(Some(50), Some(50)),
                vec![New, New],
                vec![0],
            ),
            (
                "a full session takes none",
                vec![Review],
                limits(Some(1), Some(50)),
                vec![Review, New],
                vec![],
            ),
            (
                "a session over a lowered card limit takes none",
                cards(Review, 3).collect(),
                limits(Some(2), Some(50)),
                vec![Review, New],
                vec![],
            ),
            (
                "over a lowered new-card limit only cards that are not new",
                cards(New, 3).collect(),
                limits(Some(50), Some(2)),
                vec![New, Review],
                vec![1],
            ),
            (
                "held cards graded since leave room for new ones",
                vec![New, Learning],
                limits(Some(50), Some(2)),
                vec![New, New],
                vec![0],
            ),
            (
                "the card limit before the new-card limit",
                vec![Review],
                limits(Some(3), Some(1)),
                vec![New, New, Review],
                vec![0],
            ),
            (
                "no card limit",
                cards(Review, 60).collect(),
                limits(None, Some(1)),
                vec![New, New, Review],
                vec![2, 0],
            ),
            (
                "without a new-card limit cards that are not new still come first",
                cards(New, 2).collect(),
                limits(Some(5), None),
                vec![New, Review, New, Review],
                vec![1, 0, 2],
            ),
            (
                "no limits",
                cards(New, 60).collect(),
                limits(None, None),
                vec![New, Learning, New],
                vec![1, 0, 2],
            ),
        ];
        for (name, held, limits, joining, expected) in cases {
            let selected: Vec<usize> =
                select(joining.into_iter().enumerate(), limits.left_beside(&held))
                    .into_iter()
                    .map(|(position, _)| position)
                    .collect();
            assert_eq!(selected, expected, "{name}");
        }
    }

    #[test]
    fn hardness_weighs_the_time_since_the_grading() {
        let now: DateTime<Utc> = "2026-03-10T12:00:00Z".parse().expect("a moment");
        let cases = [
            (
                "part of a day counts",
                Some((Rating::Hard, TimeDelta::hours(36))),
                TimeDelta::days(3),
            ),
            (
                "exactly one day",
                Some((Rating::Good, TimeDelta::days(1))),
                TimeDelta::days(1),
            ),
            (
                "just under one day counts as one",
                Some((Rating::Again, TimeDelta::days(1) - TimeDelta::seconds(1))),
                TimeDelta::days(3),
            ),
            (
                "a grading after the start counts as one day",
                Some((Rating::Again, TimeDelta::hours(-1))),
                TimeDelta::days(3),
            ),
            (
                "Easy is never hard",
                Some((Rating::Easy, TimeDelta::days(400))),
                TimeDelta::zero(),
            ),
            (
                "there is no upper limit",
                Some((Rating::Again, TimeDelta::days(400))),
                TimeDelta::days(1200),
            ),
            ("never graded", None, TimeDelta::days(120)),
        ];
        for (name, grading, expected) in cases {
            let grading = grading.map(|(rating, ago)| Grading {
                rating,
                at: now - ago,
            });
            assert_eq!(hardness(grading, now), expected, "{name}");
        }
    }

    #[test]
    fn rank_orders_by_difference_then_by_the_harder_value() {
        // Each card's days for the learner and the partner in the session's
        // order, and the positions of the cards in the ranking.
        let cases = [
            (
                "the greatest difference first",
                vec![(2, 10), (5, 5), (10, 2)],
                vec![2, 1, 0],
            ),
            (
                "of equal differences the greater value first",
                vec![(3, 1), (6, 4), (1, 3), (4, 6)],
                vec![1, 0, 3, 2],
            ),
            // The session's order can put cards that are not new before new
            // ones due earlier, so ties must not fall back to the due time.
            (
                "full ties keep the session's order",
                vec![(120, 120), (2, 2), (120, 120), (120, 120), (2, 2)],
                vec![0, 2, 3, 1, 4],
            ),
        ];
        for (name, days, expected) in cases {
            let cards = days
                .into_iter()
                .map(|(learner, partner)| Hardness {
                    learner: TimeDelta::days(learner),
                    partner: TimeDelta::days(partner),
                })
                .enumerate()
                .collect();
            assert_eq!(rank(cards), expected, "{name}");
        }
    }
}
