//! The gaps of a grammar sentence, marked in square brackets.

/// The grammar sentence `sentence` with each gap replaced by one underscore per
/// character of its words, and the words of the gaps in order.
pub(crate) fn blank_gaps(sentence: &str) -> (String, Vec<&str>) {
    let mut front = String::new();
    let mut answers = Vec::new();
    for (text, gap) in split_at_gaps(sentence) {
        front.push_str(text);
        if let Some(words) = gap {
            front.push_str(&"_".repeat(words.chars().count()));
            answers.push(words);
        }
    }
    (front, answers)
}

/// The grammar sentence `sentence` as it is spoken: the words of every gap in
/// place, without the brackets around them.
pub(crate) fn without_gaps(sentence: &str) -> String {
    split_at_gaps(sentence)
        .flat_map(|(text, gap)| [text, gap.unwrap_or_default()])
        .collect()
}

/// The parts of `sentence` in order, each a text and the words of the gap that
/// follows it, if one does. A gap is a bracketed part holding at least one
/// character and no other bracket; other brackets stay in the text.
fn split_at_gaps(sentence: &str) -> impl Iterator<Item = (&str, Option<&str>)> {
    sentence.split_inclusive(']').map(|part| {
        part.strip_suffix(']')
            .and_then(|opened| opened.rsplit_once('['))
            .filter(|(_, words)| !words.is_empty())
            .map_or((part, None), |(text, words)| (text, Some(words)))
    })
}

#[cfg(test)]
mod tests {
    use super::{blank_gaps, without_gaps};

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

    #[test]
    fn keeps_the_words_of_the_gaps_without_their_brackets() {
        let cases = [
            ("no gaps", "Ich wohne.", "Ich wohne."),
            (
                "several gaps",
                "Ich [habe] Pizza [gegessen].",
                "Ich habe Pizza gegessen.",
            ),
            ("adjacent gaps", "[auf][stehen]", "aufstehen"),
            ("empty brackets", "Ich [] gehe.", "Ich [] gehe."),
            ("brackets holding a space", "Ich[ ]gehe.", "Ich gehe."),
            ("an unmatched opening bracket", "Ich [gehe.", "Ich [gehe."),
            ("an unmatched closing bracket", "Ich gehe].", "Ich gehe]."),
            ("nested brackets", "Ich [[gehe]] heim.", "Ich [gehe] heim."),
            ("an empty sentence", "", ""),
        ];
        for (name, sentence, spoken) in cases {
            assert_eq!(without_gaps(sentence), spoken, "{name}");
        }
    }
}
