//! Which words of an uploaded list the learner still has to decide on.

use std::collections::HashSet;

use super::Word;
use crate::cards;

/// The words of a list by what became of them. Every word counts once.
#[derive(Debug, PartialEq)]
pub struct SortedWords {
    /// In the order of the list.
    pub to_triage: Vec<Word>,
    pub known: usize,
    pub with_cards: usize,
    pub duplicates: usize,
}

/// Sorts out the `words` of a list: the learner's `known` words, those that are `in_triage`
/// at the source already, waiting or decided, and those with a card among `card_ids`, the
/// identifiers of the cards that count. Upper and lower case make no difference.
pub fn sort_out(
    words: Vec<Word>,
    known: &[String],
    in_triage: &[String],
    card_ids: &[String],
) -> SortedWords {
    let known = compared_all(known);
    let in_triage = compared_all(in_triage);
    let card_beginnings: HashSet<&str> = card_ids.iter().flat_map(|id| beginnings(id)).collect();
    let mut seen = HashSet::new();
    let mut sorted = SortedWords {
        to_triage: Vec::new(),
        known: 0,
        with_cards: 0,
        duplicates: 0,
    };
    // The first rule that applies counts.
    for word in words {
        let compared = compared(&word.lemma);
        if seen.contains(&compared) {
            sorted.duplicates += 1;
        } else if known.contains(&compared) {
            sorted.known += 1;
        } else if in_triage.contains(&compared) {
            sorted.duplicates += 1;
        } else if card_beginnings.contains(cards::word_id_prefix(&word.lemma).as_str()) {
            sorted.with_cards += 1;
        } else {
            sorted.to_triage.push(word);
        }
        seen.insert(compared);
    }
    sorted
}

/// What a word is compared by.
fn compared(word: &str) -> String {
    word.trim().to_lowercase()
}

fn compared_all(words: &[String]) -> HashSet<String> {
    words.iter().map(|word| compared(word)).collect()
}

/// Every beginning of a card's identifier that ends in "-", as what the identifiers of
/// a word's cards begin with does. Looking a word up among them takes the same time
/// however many cards there are.
fn beginnings(card_id: &str) -> impl Iterator<Item = &str> {
    card_id.match_indices('-').map(|(at, _)| &card_id[..=at])
}

#[cfg(test)]
mod tests {
    use super::*;

    fn word(lemma: &str) -> Word {
        Word {
            lemma: lemma.into(),
            word_type: None,
            article: None,
            count: 1,
            sentences: Vec::new(),
        }
    }

    fn texts(texts: &[&str]) -> Vec<String> {
        texts.iter().copied().map(String::from).collect()
    }

    /// The words to triage, and how many are known, have cards and are duplicates.
    fn sorted(
        words: &[&str],
        known: &[&str],
        waiting: &[&str],
        card_ids: &[&str],
    ) -> (Vec<String>, [usize; 3]) {
        let sorted = sort_out(
            words.iter().copied().map(word).collect(),
            &texts(known),
            &texts(waiting),
            &texts(card_ids),
        );
        (
            sorted
                .to_triage
                .into_iter()
                .map(|word| word.lemma)
                .collect(),
            [sorted.known, sorted.with_cards, sorted.duplicates],
        )
    }

    #[test]
    fn the_first_rule_that_applies_counts() {
        let (known, waiting, cards) = (
            ["sehen"],
            ["sehen", "Denken"],
            ["sehen-latni", "denken-gondolkodni"],
        );
        let cases: [(&[&str], &[&str], [usize; 3]); 6] = [
            // Known, although it waits and has a card.
            (&["Sehen"], &[], [1, 0, 0]),
            // Waiting, although it has a card.
            (&["denken"], &[], [0, 0, 1]),
            // A further one is a duplicate, whatever became of the first.
            (&["sehen", "SEHEN", "sehen"], &[], [1, 0, 2]),
            (&["denken", "Denken"], &[], [0, 0, 2]),
            (&["Essen", "essen"], &["Essen"], [0, 0, 1]),
            (&["Öl", "bauen", "öl"], &["Öl", "bauen"], [0, 0, 1]),
        ];
        for (words, to_triage, counts) in cases {
            assert_eq!(
                sorted(words, &known, &waiting, &cards),
                (texts(to_triage), counts),
                "{words:?}"
            );
        }
        assert_eq!(
            sorted(&["denken", "Denken"], &[], &[], &cards),
            (vec![], [0, 1, 1])
        );
    }

    #[test]
    fn a_word_has_a_card_when_an_identifier_begins_with_it() {
        let cards = ["bank-pad", "tur-ajto", "auf-jeden-fall-mindenkepp", "e-e"];
        let cases = [
            ("die Bank", true),
            ("Tür", true),
            ("auf jeden Fall", true),
            // Identifiers of longer phrases begin with the word, too.
            ("auf jeden", true),
            ("auf", true),
            ("E-Mail", true),
            // Only whole parts of an identifier count, and only from its beginning.
            ("Ban", false),
            ("Banken", false),
            ("jeden Fall", false),
            // The last part is the meaning.
            ("bank pad", false),
        ];
        for (word, has_card) in cases {
            let expected = if has_card {
                (vec![], [0, 1, 0])
            } else {
                (texts(&[word]), [0, 0, 0])
            };
            assert_eq!(sorted(&[word], &[], &[], &cards), expected, "{word}");
        }
    }
}
