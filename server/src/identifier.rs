//! The readable identifier a source or a source group gets from its name, used
//! in addresses.

use unicode_normalization::UnicodeNormalization;
use unicode_normalization::char::is_combining_mark;

/// Longest identifier, in characters.
const MAX_LEN: usize = 50;

/// Lower-case letters a-z and digits, with every other run of characters as
/// one "-": accents are dropped, "ß" becomes "ss", and the result is cut to
/// 50 characters without a leading or trailing "-". It may be empty.
pub fn readable_id(name: &str) -> String {
    let lower = name.to_lowercase().replace('ß', "ss");
    let mut id = String::with_capacity(lower.len());
    for c in lower.nfd().filter(|&c| !is_combining_mark(c)) {
        if c.is_ascii_lowercase() || c.is_ascii_digit() {
            id.push(c);
        } else if !id.is_empty() && !id.ends_with('-') {
            id.push('-');
        }
    }
    // Only ASCII is left, so bytes are characters.
    id.truncate(MAX_LEN);
    id.trim_end_matches('-').to_owned()
}

#[cfg(test)]
mod tests {
    use super::readable_id;

    #[test]
    fn joins_words_with_a_hyphen() {
        assert_eq!(readable_id("CKAD Prep"), "ckad-prep");
    }

    #[test]
    fn drops_accents_and_spells_out_sharp_s() {
        assert_eq!(readable_id("Größe & Übung: A1!"), "grosse-ubung-a1");
    }

    #[test]
    fn spells_out_capital_sharp_s() {
        assert_eq!(readable_id("GROẞE"), "grosse");
    }

    #[test]
    fn drops_accents_of_other_languages() {
        assert_eq!(
            readable_id("Café crème à la française"),
            "cafe-creme-a-la-francaise"
        );
    }

    #[test]
    fn keeps_digits() {
        assert_eq!(readable_id("Lektion 12 - Teil 3"), "lektion-12-teil-3");
    }

    #[test]
    fn removes_leading_and_trailing_punctuation() {
        assert_eq!(readable_id("  ...Hallo, Welt!!  "), "hallo-welt");
    }

    #[test]
    fn a_name_without_letters_or_digits_gives_an_empty_identifier() {
        assert_eq!(readable_id("!?"), "");
        assert_eq!(readable_id(""), "");
        assert_eq!(readable_id("日本語"), "");
    }

    #[test]
    fn a_long_name_is_cut_without_a_trailing_hyphen() {
        let id = readable_id("Deutsch lernen mit Spaß und Freude im Alltag und Beruf Teil 1");

        assert_eq!(id, "deutsch-lernen-mit-spass-und-freude-im-alltag-und");
        assert_eq!(id.len(), 49);
    }

    #[test]
    fn keeps_an_identifier_of_exactly_fifty_characters() {
        let name = "a".repeat(50);

        assert_eq!(readable_id(&name), name);
    }

    #[test]
    fn cuts_inside_a_word_at_fifty_characters() {
        assert_eq!(readable_id(&"b".repeat(60)), "b".repeat(50));
    }

    #[test]
    fn cuts_inside_a_run_of_punctuation() {
        let name = format!("{}  !!  {}", "c".repeat(49), "d".repeat(10));

        assert_eq!(readable_id(&name), "c".repeat(49));
    }
}
