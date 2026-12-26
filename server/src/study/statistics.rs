//! How long a session's cards took and how well they went, from the day's
//! gradings of them.

use std::collections::BTreeMap;

use super::schedule::Rating;

/// How a person, the learner (`None`) or a learning partner, graded a card.
pub struct Grading {
    pub card_id: String,
    pub person: Option<i32>,
    pub rating: Rating,
    /// How long the answer took to reveal, when that is remembered.
    pub reveal_duration_ms: Option<i64>,
}

/// How long the results took, in all and on average, how many were good and how
/// many struggled, and the share of good ones in whole percents; all 0 without
/// results. All the gradings of one card by one person are one result. It took
/// as long as the first of them, and struggled when any of them is below Good.
#[derive(Debug, PartialEq, Eq)]
pub struct Figures {
    pub total_time_ms: i64,
    pub average_time_ms: i64,
    pub good: usize,
    pub struggled: usize,
    pub accuracy: usize,
}

struct CardResult {
    time_ms: i64,
    struggled: bool,
}

impl Figures {
    /// The figures of all `gradings`, earliest first, together, whoever gave them.
    pub fn of_session(gradings: impl IntoIterator<Item = Grading>) -> Self {
        let mut card_results: BTreeMap<(Option<i32>, String), CardResult> = BTreeMap::new();
        for grading in gradings {
            let below_good = matches!(grading.rating, Rating::Again | Rating::Hard);
            card_results
                .entry((grading.person, grading.card_id))
                .and_modify(|result| result.struggled |= below_good)
                .or_insert(CardResult {
                    time_ms: grading.reveal_duration_ms.unwrap_or(0),
                    struggled: below_good,
                });
        }
        let results = card_results.len();
        let struggled = card_results.values().filter(|it| it.struggled).count();
        let good = results - struggled;
        let total_time_ms: i64 = card_results.values().map(|it| it.time_ms).sum();
        Self {
            total_time_ms,
            average_time_ms: total_time_ms.checked_div(results as i64).unwrap_or(0),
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
                    reveal_duration_ms: None,
                });
            let expected = Figures {
                total_time_ms: 0,
                average_time_ms: 0,
                good,
                struggled,
                accuracy,
            };
            assert_eq!(Figures::of_session(gradings), expected, "{name}");
        }
    }

    #[test]
    fn adds_up_the_time_of_each_results_first_grading() {
        let cases = [
            ("no gradings", vec![], (0, 0)),
            (
                "a later grading of a card",
                vec![
                    ("a", None, Some(4000)),
                    ("b", None, Some(8000)),
                    ("a", None, Some(30_000)),
                ],
                (12_000, 6000),
            ),
            (
                "a card without a remembered time",
                vec![("a", None, None), ("b", None, Some(5000))],
                (5000, 2500),
            ),
            (
                "a first grading without a remembered time",
                vec![("a", None, None), ("a", None, Some(5000))],
                (0, 0),
            ),
            (
                "a card graded by two people",
                vec![("a", Some(1), Some(4000)), ("a", None, Some(2000))],
                (6000, 3000),
            ),
            (
                "an average between two milliseconds",
                vec![("a", None, Some(1000)), ("b", None, Some(1001))],
                (2001, 1000),
            ),
        ];
        for (name, gradings, expected) in cases {
            let gradings = gradings
                .into_iter()
                .map(|(card_id, person, reveal_duration_ms)| Grading {
                    card_id: card_id.to_owned(),
                    person,
                    rating: Good,
                    reveal_duration_ms,
                });
            let figures = Figures::of_session(gradings);
            assert_eq!(
                (figures.total_time_ms, figures.average_time_ms),
                expected,
                "{name}"
            );
        }
    }
}
