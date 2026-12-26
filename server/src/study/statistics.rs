//! How well a session's cards went, from the day's gradings of them.

use std::collections::BTreeMap;

use super::schedule::Rating;

/// How a person, the learner (`None`) or a learning partner, graded a card.
pub struct Grading {
    pub card_id: String,
    pub person: Option<i32>,
    pub rating: Rating,
}

/// How many results were good and how many struggled, and the share of good
/// ones in whole percents, 0 without results. All the gradings of one card by
/// one person are one result, struggled when any of them is below Good.
#[derive(Debug, PartialEq, Eq)]
pub struct Figures {
    pub good: usize,
    pub struggled: usize,
    pub accuracy: usize,
}

impl Figures {
    /// The figures of all `gradings` together, whoever gave them.
    pub fn of_session(gradings: impl IntoIterator<Item = Grading>) -> Self {
        let mut struggled_results: BTreeMap<(Option<i32>, String), bool> = BTreeMap::new();
        for grading in gradings {
            *struggled_results
                .entry((grading.person, grading.card_id))
                .or_default() |= matches!(grading.rating, Rating::Again | Rating::Hard);
        }
        let results = struggled_results.len();
        let struggled = struggled_results.into_values().filter(|it| *it).count();
        let good = results - struggled;
        Self {
            good,
            struggled,
            // Rounded half up.
            accuracy: (200 * good + results).checked_div(2 * results).unwrap_or(0),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{Figures, Grading, Rating::*};

    #[test]
    fn counts_results_and_rounds_their_accuracy() {
        let cases = [
            ("no gradings", vec![], (0, 0, 0)),
            ("an easy card", vec![("a", None, Easy)], (1, 0, 100)),
            ("a hard card", vec![("a", None, Hard)], (0, 1, 0)),
            (
                "a card graded Good twice",
                vec![("a", None, Good), ("a", None, Good)],
                (1, 0, 100),
            ),
            (
                "a wrong answer between right ones",
                vec![("a", None, Good), ("a", None, Again), ("a", None, Good)],
                (0, 1, 0),
            ),
            (
                "a card graded by two people",
                vec![("a", None, Good), ("a", Some(1), Again)],
                (1, 1, 50),
            ),
            (
                "one of three good, 33.3%",
                vec![("a", None, Good), ("b", None, Again), ("c", None, Again)],
                (1, 2, 33),
            ),
            (
                "one of eight good, 12.5%",
                vec![
                    ("a", None, Good),
                    ("b", None, Again),
                    ("c", None, Again),
                    ("d", None, Again),
                    ("e", None, Again),
                    ("f", None, Again),
                    ("g", None, Again),
                    ("h", None, Again),
                ],
                (1, 7, 13),
            ),
        ];
        for (name, gradings, (good, struggled, accuracy)) in cases {
            let gradings = gradings
                .into_iter()
                .map(|(card_id, person, rating)| Grading {
                    card_id: card_id.to_owned(),
                    person,
                    rating,
                });
            let expected = Figures {
                good,
                struggled,
                accuracy,
            };
            assert_eq!(Figures::of_session(gradings), expected, "{name}");
        }
    }
}
