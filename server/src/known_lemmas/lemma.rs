//! The form in which German words are compared with other texts.

use std::collections::BTreeSet;

use unicode_normalization::UnicodeNormalization;

const DEFINITE_ARTICLES: [&str; 3] = ["der ", "die ", "das "];

/// How a word list writes "all" with any ending.
const ALL: &str = "all-";
const FORMS_OF_ALL: [&str; 7] = [ALL, "all", "alle", "allem", "allen", "aller", "alles"];

/// The lemmas of `words`, each once and ordered by code point: a bracket comes
/// before the letters, umlauts and ß after z.
pub fn lemmas(words: impl IntoIterator<Item = String>) -> BTreeSet<String> {
    words
        .into_iter()
        .flat_map(|word| variants(plain_form(&word)))
        .collect()
}

/// `word` in lowercase, with single spaces and without its leading definite
/// article; empty for a blank word. Different encodings of the same letters
/// give the same form.
fn plain_form(word: &str) -> String {
    // Normalized first, so that compatibility capitals become lowercase too.
    let lower = word.nfkc().collect::<String>().to_lowercase();
    let text = lower.split_whitespace().collect::<Vec<_>>().join(" ");
    // The text ends in no space, so one after an article means a word follows.
    DEFINITE_ARTICLES
        .iter()
        .find_map(|article| text.strip_prefix(article))
        .unwrap_or(&text)
        .to_owned()
}

/// Every lemma that a word in its plain form stands for: a verb with an
/// optional "(sich)" is used with and without it, and "all-" with each ending.
fn variants(word: String) -> Vec<String> {
    if word.is_empty() {
        Vec::new()
    } else if word == ALL {
        FORMS_OF_ALL.map(str::to_owned).to_vec()
    } else if let Some(verb) = word.strip_prefix("(sich) ") {
        vec![format!("sich {verb}"), verb.to_owned(), word]
    } else {
        vec![word]
    }
}

#[cfg(test)]
mod tests {
    use super::lemmas;

    #[test]
    fn gives_the_lemmas_of_unusual_words() {
        let cases: [(&str, &[&str]); 6] = [
            // An article alone is a word of its own.
            ("Der", &["der"]),
            (" das ", &["das"]),
            // Only one article is left out.
            ("die der Hund", &["der hund"]),
            // Without a verb after it, "(sich)" is a word of its own.
            ("(sich) ", &["(sich)"]),
            // A non-breaking space is a space.
            ("das\u{a0}Haus", &["haus"]),
            (" \u{a0}\t", &[]),
        ];
        for (word, expected) in cases {
            let given = lemmas([word.to_owned()]);

            assert!(given.iter().eq(expected), "{word:?} gave {given:?}");
        }
    }
}
