//! What is printed of the cards struggled with.

use chrono::NaiveDate;

use super::store::{CardContent, StoredExample, VocabularyData};

/// A table to print under a title, on as many pages as it needs.
pub struct Sheet {
    pub title: String,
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

/// The sheet of `cards`, struggled with in a session of the source
/// `source_name` on the learner's day that began on `date` in UTC.
pub fn sheet(
    source_name: &str,
    date: NaiveDate,
    cards: Vec<CardContent>,
) -> Result<Sheet, UnprintableCard> {
    Ok(Sheet {
        title: format!("{source_name} - {date}"),
        columns: VOCABULARY_COLUMNS,
        rows: cards.into_iter().map(row).collect::<Result<_, _>>()?,
    })
}

/// Cards of this type have no printed form.
#[derive(Debug, thiserror::Error)]
#[error("{0} cards cannot be printed")]
pub struct UnprintableCard(&'static str);

fn row(card: CardContent) -> Result<Vec<String>, UnprintableCard> {
    match card {
        // Its texts are left for the learner to recall and write down.
        CardContent::Simple(_) => Ok(vec![String::new(); VOCABULARY_COLUMNS.len()]),
        CardContent::Vocabulary(data) => Ok(vocabulary_row(data)),
        CardContent::Speech(_) => Err(UnprintableCard("sentence")),
        CardContent::Grammar(_) => Err(UnprintableCard("grammar")),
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

/// The chosen one of a card's examples or, when none is chosen, its first.
fn printed_example(mut examples: Vec<StoredExample>) -> Option<StoredExample> {
    let chosen = examples.iter().position(|example| example.is_selected);
    (!examples.is_empty()).then(|| examples.swap_remove(chosen.unwrap_or(0)))
}
