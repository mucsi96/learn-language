//! The form in which German words are compared with other texts.

use std::collections::BTreeSet;

use unicode_normalization::UnicodeNormalization;

const DEFINITE_ARTICLES: [&str; 3] = ["der ", "die ", "das "];

/// The lemmas of `words`, each once and ordered by code point: a bracket comes
/// before the letters, umlauts and ß after z.
pub fn lemmas(words: impl IntoIterator<Item = String>) -> BTreeSet<String> {
    words.into_iter().filter_map(|word| lemma(&word)).collect()
}

/// `word` in lowercase, with single spaces and without its leading definite
/// article, or `None` for a blank word. Different encodings of the same letters
/// give the same lemma.
fn lemma(word: &str) -> Option<String> {
    // Normalized first, so that compatibility capitals become lowercase too.
    let lower = word.nfkc().collect::<String>().to_lowercase();
    let text = lower.split_whitespace().collect::<Vec<_>>().join(" ");
    // The text ends in no space, so one after an article means a word follows.
    let without_article = DEFINITE_ARTICLES
        .iter()
        .find_map(|article| text.strip_prefix(article))
        .unwrap_or(&text);
    (!without_article.is_empty()).then(|| without_article.to_owned())
}

#[cfg(test)]
mod tests {
    use super::lemmas;

    #[test]
    fn gives_the_lemmas_of_unusual_words() {
        let cases: [(&str, &[&str]); 5] = [
            // An article alone is a word of its own.
            ("Der", &["der"]),
            (" das ", &["das"]),
            // Only one article is left out.
            ("die der Hund", &["der hund"]),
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
