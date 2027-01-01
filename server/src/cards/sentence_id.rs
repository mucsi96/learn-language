//! The identifier that tells which card a sentence has.

use sha2::{Digest, Sha256};

/// The identifier of the card for the German `sentence`: the first 16 hexadecimal
/// digits of its checksum. Upper and lower case and the spaces around it make no
/// difference, but anything else does, also punctuation.
pub fn sentence_id(sentence: &str) -> String {
    Sha256::digest(sentence.trim().to_lowercase())
        .iter()
        .take(8)
        .map(|byte| format!("{byte:02x}"))
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn makes_the_card_identifier_from_the_sentence() {
        let cases = [
            ("Hören Sie.", "5b5c1de9333fd9b6"),
            ("HÖREN SIE.", "5b5c1de9333fd9b6"),
            (" \tHören Sie.\n", "5b5c1de9333fd9b6"),
            ("Wie heißt das Lied?", "d1a5463f2d36ff61"),
            ("Wie heißt das Lied", "b4dedb005ae356c0"),
            ("Guten Tag!", "f3350d31c4a1a53e"),
            ("Wie geht es dir?", "f3a182b881e8a29a"),
            ("Das [ist] Paco.", "2e0cf999eb6089b8"),
            ("DAS [IST] PACO.", "2e0cf999eb6089b8"),
            ("Das ist [Paco].", "21106847239deb74"),
            ("Das ist Paco.", "6cac42d4966da0ad"),
        ];
        for (sentence, expected) in cases {
            assert_eq!(sentence_id(sentence), expected, "{sentence}");
        }
    }
}
