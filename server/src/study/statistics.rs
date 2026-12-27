//! How long a session's cards took, how well they went and which of them people
//! struggled with, from the day's gradings of them.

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
    /// The place of its first grading among all gradings.
    place: usize,
    time_ms: i64,
    struggled: bool,
}

/// The results of `gradings`, earliest first, by person and card.
fn card_results(
    gradings: impl IntoIterator<Item = Grading>,
) -> BTreeMap<(Option<i32>, String), CardResult> {
    let mut results = BTreeMap::new();
    for (place, grading) in gradings.into_iter().enumerate() {
        let below_good = matches!(grading.rating, Rating::Again | Rating::Hard);
        results
            .entry((grading.person, grading.card_id))
            .and_modify(|result: &mut CardResult| result.struggled |= below_good)
            .or_insert(CardResult {
                place,
                time_ms: grading.reveal_duration_ms.unwrap_or(0),
                struggled: below_good,
            });
    }
    results
}

/// The cards each person struggled with by `gradings`, earliest first, in the
/// order in which that person first graded them: the learner's, then the
/// partners' in the order they were added. A person who struggled with no card
/// is left out.
pub fn struggled_by_person(
    gradings: impl IntoIterator<Item = Grading>,
) -> Vec<(Option<i32>, Vec<String>)> {
    let mut struggled: Vec<_> = card_results(gradings)
        .into_iter()
        .filter(|(_, result)| result.struggled)
        .collect();
    struggled.sort_by_key(|(_, result)| result.place);
    // `None`, the learner, sorts before every partner.
    let mut cards_by_person: BTreeMap<Option<i32>, Vec<String>> = BTreeMap::new();
    for ((person, card_id), _) in struggled {
        cards_by_person.entry(person).or_default().push(card_id);
    }
    cards_by_person.into_iter().collect()
}

impl Figures {
    /// The figures of all `gradings`, earliest first, together, whoever gave them.
    pub fn of_session(gradings: impl IntoIterator<Item = Grading>) -> Self {
        Self::of_results(card_results(gradings).into_values().collect())
    }

    /// The figures of each person who gave one of `gradings`, earliest first:
    /// the learner's, then the partners' in the order they were added.
    pub fn per_person(
        gradings: impl IntoIterator<Item = Grading>,
    ) -> impl Iterator<Item = (Option<i32>, Self)> {
        // `None`, the learner, sorts before every partner.
        let mut results_by_person: BTreeMap<Option<i32>, Vec<CardResult>> = BTreeMap::new();
        for ((person, _), result) in card_results(gradings) {
            results_by_person.entry(person).or_default().push(result);
        }
        results_by_person
            .into_iter()
            .map(|(person, results)| (person, Self::of_results(results)))
    }

    fn of_results(card_results: Vec<CardResult>) -> Self {
        let results = card_results.len();
        let struggled = card_results.iter().filter(|it| it.struggled).count();
        let good = results - struggled;
        let total_time_ms: i64 = card_results.iter().map(|it| it.time_ms).sum();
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
    use super::{Figures, Grading, Rating::*, struggled_by_person};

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

    #[test]
    fn gives_each_person_their_own_figures_the_learner_first() {
        let gradings = [
            ("a", Some(7), Good, 1000),
            ("b", Some(2), Again, 2000),
            ("a", None, Good, 3000),
            ("b", Some(2), Good, 9000),
            ("c", Some(2), Easy, 4000),
        ]
        .map(|(card_id, person, rating, reveal_duration_ms)| Grading {
            card_id: card_id.to_owned(),
            person,
            rating,
            reveal_duration_ms: Some(reveal_duration_ms),
        });
        let one_good = |time_ms| Figures {
            total_time_ms: time_ms,
            average_time_ms: time_ms,
            good: 1,
            struggled: 0,
            accuracy: 100,
        };
        let one_of_two_good = Figures {
            total_time_ms: 6000,
            average_time_ms: 3000,
            good: 1,
            struggled: 1,
            accuracy: 50,
        };
        assert_eq!(
            Figures::per_person(gradings).collect::<Vec<_>>(),
            [
                (None, one_good(3000)),
                (Some(2), one_of_two_good),
                (Some(7), one_good(1000)),
            ]
        );
    }

    #[test]
    fn gives_no_figures_per_person_without_gradings() {
        assert_eq!(Figures::per_person([]).count(), 0);
    }

    #[test]
    fn lists_the_cards_each_person_struggled_with() {
        let cases = [
            ("no gradings", vec![], vec![]),
            (
                "only right answers",
                vec![("a", None, Good), ("b", Some(1), Easy)],
                vec![],
            ),
            (
                "the order of the first gradings, not of the wrong answers",
                vec![
                    ("c", None, Good),
                    ("b", None, Again),
                    ("a", None, Hard),
                    ("c", None, Again),
                    ("b", None, Good),
                ],
                vec![(None, vec!["c", "b", "a"])],
            ),
            (
                "the learner first, whoever graded first",
                vec![
                    ("a", Some(7), Again),
                    ("b", Some(2), Again),
                    ("c", None, Again),
                ],
                vec![
                    (None, vec!["c"]),
                    (Some(2), vec!["b"]),
                    (Some(7), vec!["a"]),
                ],
            ),
            (
                "a card both people struggled with",
                vec![("a", None, Again), ("a", Some(1), Again)],
                vec![(None, vec!["a"]), (Some(1), vec!["a"])],
            ),
            (
                "a card only one of two people struggled with",
                vec![("a", None, Good), ("a", Some(1), Again)],
                vec![(Some(1), vec!["a"])],
            ),
        ];
        for (name, gradings, expected) in cases {
            let gradings = gradings
                .into_iter()
                .map(|(card_id, person, rating)| Grading {
                    card_id: card_id.to_owned(),
                    person,
                    rating,
                    reveal_duration_ms: None,
                });
            let struggled = struggled_by_person(gradings);
            let struggled: Vec<(Option<i32>, Vec<&str>)> = struggled
                .iter()
                .map(|(person, cards)| (*person, cards.iter().map(String::as_str).collect()))
                .collect();
            assert_eq!(struggled, expected, "{name}");
        }
    }
}
