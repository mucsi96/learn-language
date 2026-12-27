//! What is printed of the cards struggled with.

use std::mem;

use chrono::NaiveDate;

use super::store::{
    CardContent, GrammarData, SentenceData, StoredExample, StruggledCards, StruggledPerson, Turn,
    VocabularyData,
};

/// A table to print under a title, on as many pages as it needs.
pub struct Sheet {
    pub title: String,
    /// The name of the person it belongs to, after studying together.
    pub person: Option<String>,
    pub columns: &'static [Column],
    /// The rows' cells, one for each column.
    pub rows: Vec<Vec<String>>,
}

/// A column of a sheet's table.
pub struct Column {
    pub heading: &'static str,
    /// Its share of the table's width; the shares of a table add up to 1.
    pub share: f32,
}

/// The columns of vocabulary cards, wider for sentences than for words. Simple
/// cards are printed under them too.
const VOCABULARY_COLUMNS: &[Column] = &[
    Column {
        heading: "Hungarian",
        share: 0.16,
    },
    Column {
        heading: "Hungarian Example",
        share: 0.26,
    },
    Column {
        heading: "German",
        share: 0.16,
    },
    Column {
        heading: "Forms",
        share: 0.16,
    },
    Column {
        heading: "German Example",
        share: 0.26,
    },
];

/// The columns of sentence cards.
const SENTENCE_COLUMNS: &[Column] = &[
    Column {
        heading: "Hungarian (Front)",
        share: 0.34,
    },
    Column {
        heading: "German (Back)",
        share: 0.33,
    },
    Column {
        heading: "English",
        share: 0.33,
    },
];

/// The columns of grammar cards, the narrowest for the few words of the gaps.
const GRAMMAR_COLUMNS: &[Column] = &[
    Column {
        heading: "German (Front)",
        share: 0.4,
    },
    Column {
        heading: "English",
        share: 0.36,
    },
    Column {
        heading: "Answer",
        share: 0.24,
    },
];

/// The sheets of the cards `struggled` with on the learner's day that began on
/// `date` in UTC, one person's after the other's. The learner's carry the name
/// `learner_name`.
pub fn sheets(struggled: StruggledCards, date: NaiveDate, learner_name: &str) -> Vec<Sheet> {
    let title = format!("{} - {date}", struggled.source_name);
    struggled
        .people
        .into_iter()
        .flat_map(|StruggledPerson { who, cards }| {
            let person = who.map(|who| match who {
                Turn::Learner => learner_name.to_owned(),
                Turn::Partner { name, .. } => name,
            });
            persons_sheets(&title, person.as_deref(), cards)
        })
        .collect()
}

/// The sheets of one person's `cards`: one for each card type, in the order the
/// types first appear, its cards in their order.
fn persons_sheets(title: &str, person: Option<&str>, cards: Vec<CardContent>) -> Vec<Sheet> {
    let mut sheets = Vec::new();
    for card in cards {
        let card_type = mem::discriminant(&card);
        let (columns, row) = printed(card);
        match sheets.iter_mut().find(|(of, _)| *of == card_type) {
            Some((_, Sheet { rows, .. })) => rows.push(row),
            None => {
                let sheet = Sheet {
                    title: title.to_owned(),
                    person: person.map(str::to_owned),
                    columns,
                    rows: vec![row],
                };
                sheets.push((card_type, sheet));
            }
        }
    }
    sheets.into_iter().map(|(_, sheet)| sheet).collect()
}

/// The columns `card` is printed under, and its row.
fn printed(card: CardContent) -> (&'static [Column], Vec<String>) {
    match card {
        // Its texts are left for the learner to recall and write down.
        CardContent::Simple(_) => (
            VOCABULARY_COLUMNS,
            vec![String::new(); VOCABULARY_COLUMNS.len()],
        ),
        CardContent::Vocabulary(data) => (VOCABULARY_COLUMNS, vocabulary_row(data)),
        CardContent::Speech(data) => (SENTENCE_COLUMNS, sentence_row(data)),
        CardContent::Grammar(data) => (GRAMMAR_COLUMNS, grammar_row(data)),
    }
}

fn vocabulary_row(data: VocabularyData) -> Vec<String> {
    let (german_example, hungarian_example) = printed_example(data.examples)
        .map(|example| (example.de, example.translation.hu.unwrap_or_default()))
        .unwrap_or_default();
    vec![
        data.translation.hu.unwrap_or_default(),
        hungarian_example,
        data.word,
        data.forms.join(", "),
        german_example,
    ]
}

fn sentence_row(data: SentenceData) -> Vec<String> {
    let (german, translation) = printed_example(data.examples)
        .map(|example| (example.de, example.translation))
        .unwrap_or_default();
    vec![
        translation.hu.unwrap_or_default(),
        german,
        translation.en.unwrap_or_default(),
    ]
}

fn grammar_row(data: GrammarData) -> Vec<String> {
    let (german, translation) = printed_example(data.examples)
        .map(|example| (example.de, example.translation))
        .unwrap_or_default();
    let (front, answers) = blank_gaps(&german);
    vec![
        front,
        translation.en.unwrap_or_default(),
        answers.join(", "),
    ]
}

/// The grammar sentence `sentence` with each gap replaced by one underscore per
/// character of its words, and the words of the gaps in order. A gap is a
/// bracketed part holding at least one character and no other bracket; other
/// brackets stay as written.
fn blank_gaps(sentence: &str) -> (String, Vec<&str>) {
    let mut front = String::new();
    let mut answers = Vec::new();
    let mut rest = sentence;
    while let Some((before, after)) = rest.split_once(']') {
        match before.rsplit_once('[') {
            Some((text, words)) if !words.is_empty() => {
                front.push_str(text);
                front.push_str(&"_".repeat(words.chars().count()));
                answers.push(words);
            }
            _ => {
                front.push_str(before);
                front.push(']');
            }
        }
        rest = after;
    }
    front.push_str(rest);
    (front, answers)
}

/// The chosen one of a card's examples or, when none is chosen, its first.
fn printed_example(mut examples: Vec<StoredExample>) -> Option<StoredExample> {
    let chosen = examples.iter().position(|example| example.is_selected);
    (!examples.is_empty()).then(|| examples.swap_remove(chosen.unwrap_or(0)))
}

#[cfg(test)]
mod tests {
    use super::blank_gaps;

    #[test]
    fn blanks_the_gaps_of_a_sentence() {
        let cases: [(&str, &str, &str, &[&str]); 13] = [
            ("no gaps", "Ich wohne.", "Ich wohne.", &[]),
            ("one gap", "Der [Hund] läuft.", "Der ____ läuft.", &["Hund"]),
            (
                "several gaps",
                "Ich [habe] Pizza [gegessen].",
                "Ich ____ Pizza ________.",
                &["habe", "gegessen"],
            ),
            (
                "a gap of several words",
                "[Ich bin] müde.",
                "_______ müde.",
                &["Ich bin"],
            ),
            ("adjacent gaps", "[a][b]", "__", &["a", "b"]),
            ("a gap at the end", "Der [Park]", "Der ____", &["Park"]),
            (
                "characters of several bytes",
                "Er [läuft] [😀].",
                "Er _____ _.",
                &["läuft", "😀"],
            ),
            ("empty brackets", "Ich [] gehe.", "Ich [] gehe.", &[]),
            (
                "brackets holding a space",
                "Ich [ ] gehe.",
                "Ich _ gehe.",
                &[" "],
            ),
            (
                "an unmatched opening bracket",
                "Ich [gehe.",
                "Ich [gehe.",
                &[],
            ),
            (
                "an unmatched closing bracket",
                "Ich gehe].",
                "Ich gehe].",
                &[],
            ),
            (
                "nested brackets",
                "Ich [[gehe]] heim.",
                "Ich [____] heim.",
                &["gehe"],
            ),
            ("an empty sentence", "", "", &[]),
        ];
        for (name, sentence, front, answers) in cases {
            assert_eq!(
                blank_gaps(sentence),
                (front.to_owned(), answers.to_vec()),
                "{name}"
            );
        }
    }
}
