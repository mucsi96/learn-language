//! The identifier that tells which card a word has.

use unicode_normalization::UnicodeNormalization;

const GERMAN_ARTICLES: [&str; 9] = [
    "der", "die", "das", "ein", "eine", "einen", "einem", "einer", "eines",
];

/// Dropped from an English translation too, where "a" is an article as well.
const HUNGARIAN_ARTICLES: [&str; 3] = ["a", "az", "egy"];

/// The identifier of the card for the German `word` in the meaning of its
/// `translation`: the main part of each, without its article.
pub fn word_id(word: &str, translation: &str) -> String {
    word_id_prefix(word) + &main_part(translation, &HUNGARIAN_ARTICLES)
}

/// What the identifiers of the cards for the German `word` begin with, whatever
/// its meaning. Those of longer phrases that begin with the word do, too.
pub fn word_id_prefix(word: &str) -> String {
    main_part(word, &GERMAN_ARTICLES) + "-"
}

/// The words of `text` before its first comma, slash, bracket or hyphen, joined
/// by "-", without a leading one of the `articles`. Only the letters a-z are
/// left, in lower case and without accents. It may be empty.
fn main_part(text: &str, articles: &[&str]) -> String {
    let lower = text.trim().to_lowercase();
    let without_article = lower
        // The text ends in no space, so one after an article means a word follows.
        .split_once(char::is_whitespace)
        .filter(|(first, _)| articles.contains(first))
        .map_or(lower.as_str(), |(_, rest)| rest);
    without_article
        .split([',', '/', '(', '-'])
        .next()
        .unwrap_or_default()
        // Splits an accent off its letter, so that only the letter is kept.
        .nfd()
        .filter(|c| c.is_ascii_lowercase() || c.is_whitespace())
        .collect::<String>()
        .split_whitespace()
        .collect::<Vec<_>>()
        .join("-")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn makes_the_card_identifier_from_the_word_and_its_translation() {
        let cases = [
            ("die Bank", "a pad", "bank-pad"),
            ("die Bank", "bench", "bank-bench"),
            ("das Haus", "a house", "haus-house"),
            ("die Tür", "az ajtó", "tur-ajto"),
            ("die Tu\u{308}r", "az ajto\u{301}", "tur-ajto"),
            ("Ein Paar", "egy pár", "paar-par"),
            ("einem Freund", "Egy barát", "freund-barat"),
            ("abfahren", "elindulni, elhagyni", "abfahren-elindulni"),
            ("groß", "nagy", "gro-nagy"),
            ("GROẞ", "NAGY", "gro-nagy"),
            ("sich freuen (auf)", "örülni", "sich-freuen-orulni"),
            ("auf jeden Fall", "definitely", "auf-jeden-fall-definitely"),
            (
                "der/die Angestellte",
                "alkalmazott/dolgozó",
                "der-alkalmazott",
            ),
            ("die E-Mail", "az e-mail", "e-e"),
            // Only one article is left out, and only as a word of its own.
            ("die der Hund", "a az", "der-hund-az"),
            ("dasselbe", "azonos", "dasselbe-azonos"),
            ("einer", "az", "einer-az"),
            (" das\u{a0}Haus ", "\ta  ház\n", "haus-haz"),
            ("Wie geht's?", "Hogy vagy 1x!", "wie-gehts-hogy-vagy-x"),
            ("(sich) freuen", "örülni", "-orulni"),
            ("日本", "...", "-"),
        ];
        for (word, translation, expected) in cases {
            assert_eq!(
                word_id(word, translation),
                expected,
                "{word}: {translation}"
            );
        }
    }

    #[test]
    fn makes_the_beginning_of_card_identifiers_from_the_word() {
        let cases = [
            ("abfahren", "abfahren-"),
            ("die Tür", "tur-"),
            ("auf jeden Fall", "auf-jeden-fall-"),
            ("sich freuen (auf)", "sich-freuen-"),
            ("die E-Mail", "e-"),
            ("日本", "-"),
        ];
        for (word, expected) in cases {
            assert_eq!(word_id_prefix(word), expected, "{word}");
        }
    }
}
