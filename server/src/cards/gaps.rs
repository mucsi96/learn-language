//! The gaps of a grammar sentence, marked in square brackets.

/// The grammar sentence `sentence` with each gap replaced by one underscore per
/// character of its words, and the words of the gaps in order. A gap is a
/// bracketed part holding at least one character and no other bracket; other
/// brackets stay as written.
pub(crate) fn blank_gaps(sentence: &str) -> (String, Vec<&str>) {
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
