//! The identifiers that tell which source a book has.

use unicode_normalization::UnicodeNormalization;

/// The identifier of the source of the book titled `title`: its letters a-z in
/// lower case and its digits, with every other run of characters, accented
/// letters included, as one "-". It may be empty.
pub fn source_id(title: &str) -> String {
    title
        // An accented letter is one character then, however the book encodes it.
        .nfc()
        .collect::<String>()
        .to_ascii_lowercase()
        .split(|c: char| !c.is_ascii_alphanumeric())
        .filter(|part| !part.is_empty())
        .collect::<Vec<_>>()
        .join("-")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn makes_the_source_identifier_from_the_title() {
        let cases = [
            ("Level Book", "level-book"),
            ("LEVEL BOOK!", "level-book"),
            ("Mein erstes Buch", "mein-erstes-buch"),
            ("Größe zählt!", "gr-e-z-hlt"),
            ("Gro\u{308}ße za\u{308}hlt!", "gr-e-z-hlt"),
            ("ÄRGER", "rger"),
            ("  ...Teil 2 -- (Band 10)  ", "teil-2-band-10"),
            (
                "Deutsch lernen mit viel Freude im Alltag und im Beruf Teil 1",
                "deutsch-lernen-mit-viel-freude-im-alltag-und-im-beruf-teil-1",
            ),
            ("???", ""),
            ("日本語", ""),
            ("", ""),
        ];
        for (title, expected) in cases {
            assert_eq!(source_id(title), expected, "{title}");
        }
    }
}
