//! The words a chat model found in a story: what counts as an answer, which words can be used,
//! and how words that it found more than once become one.

use serde::{Deserialize, Serialize};
use serde_json::Value;

/// What can stand before a word in its basic form.
const ARTICLES: [&str; 5] = ["der", "die", "das", "ein", "eine"];

/// What a noun's article can be.
const DEFINITE_ARTICLES: [&str; 3] = ["der", "die", "das"];

/// The kind of a word, as models answer it and as it is stored.
#[derive(Clone, Copy, Debug, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "UPPERCASE")]
pub enum WordType {
    Noun,
    Verb,
    Adjective,
    Adverb,
    Expression,
    Other,
}

impl WordType {
    pub const ALL: [Self; 6] = [
        Self::Noun,
        Self::Verb,
        Self::Adjective,
        Self::Adverb,
        Self::Expression,
        Self::Other,
    ];
}

/// A word found in a story, as it is stored.
#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FoundWord {
    /// Its basic form, a noun's without the article.
    lemma: String,
    /// None when the model told none of the kinds it was given.
    word_type: Option<WordType>,
    /// A noun's definite article; none for any other kind of word.
    article: Option<String>,
    forms: Vec<String>,
    /// Those of the story with the word, as they are there.
    sentences: Vec<String>,
    /// How the word is written in the story.
    spellings: Vec<String>,
}

/// The words in the answered `text`, as the model gave them but without surrounding white
/// space and blank texts. `None` when it has no list of words; an empty list is one. What a
/// word lacks is empty.
pub fn read_words(text: &str) -> Option<Vec<FoundWord>> {
    let answer: Value = serde_json::from_str(text).ok()?;
    let words = answer["vocabulary"].as_array()?;
    Some(words.iter().map(read_word).collect())
}

fn read_word(word: &Value) -> FoundWord {
    let lemma = trimmed(&word["lemma"]).unwrap_or_default();
    let word_type = WordType::deserialize(&word["wordType"]).ok();
    let is_noun = word_type == Some(WordType::Noun);
    FoundWord {
        lemma: if is_noun {
            without_article(lemma)
        } else {
            lemma
        }
        .to_owned(),
        word_type,
        article: trimmed(&word["article"])
            .filter(|_| is_noun)
            .map(str::to_owned),
        forms: texts(&word["forms"]),
        sentences: texts(&word["sentences"]),
        spellings: texts(&word["spellings"]),
    }
}

/// The text in `value` without surrounding white space, unless it is blank or no text.
fn trimmed(value: &Value) -> Option<&str> {
    value
        .as_str()
        .map(str::trim)
        .filter(|text| !text.is_empty())
}

/// The texts in the list `value`, each once.
fn texts(value: &Value) -> Vec<String> {
    let mut texts = Vec::new();
    let listed = value.as_array().into_iter().flatten();
    add_new(
        &mut texts,
        listed.filter_map(trimmed).map(str::to_owned).collect(),
    );
    texts
}

/// Why the words a model gave for a story can't be used.
#[derive(Debug, PartialEq, thiserror::Error)]
pub enum UnusableWords {
    #[error("Vocabulary has missing data or context outside the story")]
    MissingOrOutside,
    #[error("Noun is missing a valid definite article: {0}")]
    NoArticle(String),
    #[error("Conflicting articles for vocabulary lemma: {0}")]
    ConflictingArticles(String),
}

/// The `words` found in the story told in `transcript`, each basic form once. One word that
/// can't be used makes all of them unusable.
pub fn usable_words(
    words: Vec<FoundWord>,
    transcript: &str,
) -> Result<Vec<FoundWord>, UnusableWords> {
    let story = on_one_line(transcript);
    for word in &words {
        check(word, &story)?;
    }
    merged(words)
}

/// Checks that the `word` has all its details, with texts from the `story`, which is
/// `on_one_line`.
fn check(word: &FoundWord, story: &str) -> Result<(), UnusableWords> {
    let are_from_story = |texts: &[String]| {
        !texts.is_empty() && texts.iter().all(|text| story.contains(&on_one_line(text)))
    };
    let is_complete = !word.lemma.is_empty()
        && word.word_type.is_some()
        && are_from_story(&word.sentences)
        && are_from_story(&word.spellings);
    if !is_complete {
        return Err(UnusableWords::MissingOrOutside);
    }
    let has_article = word
        .article
        .as_deref()
        .is_some_and(|article| DEFINITE_ARTICLES.contains(&article));
    if word.word_type == Some(WordType::Noun) && !has_article {
        return Err(UnusableWords::NoArticle(word.lemma.clone()));
    }
    Ok(())
}

/// The `text` with every run of white space as one space, so that a sentence is found in a
/// story that breaks the line within it.
fn on_one_line(text: &str) -> String {
    text.split_whitespace().collect::<Vec<_>>().join(" ")
}

/// The `words` in their order, those with the same basic form as one: as it was given first,
/// with the forms, sentences and spellings of all of them. Upper and lower case and a leading
/// article make no difference. Fails when their articles differ, also when only one of them is
/// a noun and has any.
fn merged(words: Vec<FoundWord>) -> Result<Vec<FoundWord>, UnusableWords> {
    let mut merged: Vec<FoundWord> = Vec::new();
    for word in words {
        let same = merged
            .iter_mut()
            .find(|known| compared(&known.lemma) == compared(&word.lemma));
        match same {
            Some(known) if known.article != word.article => {
                return Err(UnusableWords::ConflictingArticles(known.lemma.clone()));
            }
            Some(known) => {
                add_new(&mut known.forms, word.forms);
                add_new(&mut known.sentences, word.sentences);
                add_new(&mut known.spellings, word.spellings);
            }
            None => merged.push(word),
        }
    }
    Ok(merged)
}

/// What tells whether two basic forms are the same.
fn compared(lemma: &str) -> String {
    without_article(lemma).to_lowercase()
}

/// The `lemma` without an article before it.
fn without_article(lemma: &str) -> &str {
    lemma
        .split_once(char::is_whitespace)
        .filter(|(first, _)| ARTICLES.contains(&first.to_lowercase().as_str()))
        .map_or(lemma, |(_, word)| word.trim_start())
}

/// Adds those of the `new` texts to `texts` that are not among them yet.
fn add_new(texts: &mut Vec<String>, new: Vec<String>) {
    for text in new {
        if !texts.contains(&text) {
            texts.push(text);
        }
    }
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;

    fn owned(texts: &[&str]) -> Vec<String> {
        texts.iter().map(ToString::to_string).collect()
    }

    /// The noun `lemma` with the article "das", found in one sentence.
    fn noun(lemma: &str, form: &str, sentence: &str, spelling: &str) -> FoundWord {
        FoundWord {
            lemma: lemma.to_owned(),
            word_type: Some(WordType::Noun),
            article: Some("das".to_owned()),
            forms: owned(&[form]),
            sentences: owned(&[sentence]),
            spellings: owned(&[spelling]),
        }
    }

    /// The verb `lemma`, found in one sentence.
    fn verb(lemma: &str, sentence: &str, spelling: &str) -> FoundWord {
        FoundWord {
            lemma: lemma.to_owned(),
            word_type: Some(WordType::Verb),
            article: None,
            forms: Vec::new(),
            sentences: owned(&[sentence]),
            spellings: owned(&[spelling]),
        }
    }

    #[test]
    fn reads_the_details_of_each_word() {
        let answer = json!({ "vocabulary": [
            {
                "lemma": " Haus\n", "wordType": "NOUN", "article": " das ",
                "forms": ["die Häuser", " "], "sentences": [" Wir sehen ein Haus.", "Wir sehen ein Haus."],
                "spellings": ["Haus"],
            },
            {
                "lemma": "sehen", "wordType": "VERB", "article": "das",
                "forms": [], "sentences": ["Wir sehen ein Haus."], "spellings": ["sehen"],
            },
        ] });
        assert_eq!(
            read_words(&answer.to_string()),
            Some(vec![
                noun("Haus", "die Häuser", "Wir sehen ein Haus.", "Haus"),
                verb("sehen", "Wir sehen ein Haus.", "sehen"),
            ])
        );
    }

    #[test]
    fn leaves_empty_what_a_word_lacks() {
        let empty = || FoundWord {
            lemma: String::new(),
            word_type: None,
            article: None,
            forms: Vec::new(),
            sentences: Vec::new(),
            spellings: Vec::new(),
        };
        for word in [
            json!({}),
            json!("Haus"),
            json!({
                "lemma": null, "wordType": "PRONOUN", "article": "das",
                "forms": null, "sentences": "Wir sehen ein Haus.", "spellings": [null, 7],
            }),
        ] {
            let answer = json!({ "vocabulary": [word] }).to_string();
            assert_eq!(read_words(&answer), Some(vec![empty()]), "{answer}");
        }
    }

    #[test]
    fn needs_a_list_of_words() {
        assert_eq!(read_words(r#"{ "vocabulary": [] }"#), Some(Vec::new()));
        for answer in [
            r#"{ "vocabulary": null }"#,
            r#"{ "vocabulary": {} }"#,
            r#"{ "words": [] }"#,
            "[]",
            "Sorry, I cannot help with that.",
            "",
        ] {
            assert_eq!(read_words(answer), None, "{answer}");
        }
    }

    #[test]
    fn only_a_noun_loses_its_article() {
        for (lemma, word_type, expected) in [
            ("das Haus", "NOUN", "Haus"),
            ("Die  Abfahrt", "NOUN", "Abfahrt"),
            ("eine Brezel", "NOUN", "Brezel"),
            ("das", "NOUN", "das"),
            ("Dasein", "NOUN", "Dasein"),
            ("das heißt", "EXPRESSION", "das heißt"),
        ] {
            let answer = json!({ "vocabulary": [{ "lemma": lemma, "wordType": word_type }] });
            let words = read_words(&answer.to_string()).expect(lemma);
            assert_eq!(words[0].lemma, expected, "{lemma}");
        }
    }

    #[test]
    fn joins_words_with_the_same_basic_form() {
        let words = vec![
            noun("Haus", "die Häuser", "Das Haus ist alt.", "Haus"),
            noun("Ärger", "", "Es gibt Ärger.", "Ärger"),
            noun("HAUS", "die Häuser", "Die Häuser sind neu.", "Häuser"),
            noun("das Haus", "des Hauses", "Das Haus ist alt.", "Haus"),
            noun("ärger", "", "Kein Ärger!", "Ärger"),
        ];
        let haus = FoundWord {
            forms: owned(&["die Häuser", "des Hauses"]),
            sentences: owned(&["Das Haus ist alt.", "Die Häuser sind neu."]),
            spellings: owned(&["Haus", "Häuser"]),
            ..noun("Haus", "", "", "")
        };
        let aerger = FoundWord {
            sentences: owned(&["Es gibt Ärger.", "Kein Ärger!"]),
            ..noun("Ärger", "", "", "Ärger")
        };
        let transcript = "Das Haus ist alt. Die Häuser sind neu. HAUS! Es gibt Ärger. Kein Ärger!";
        assert_eq!(usable_words(words, transcript), Ok(vec![haus, aerger]));
    }

    #[test]
    fn words_with_the_same_basic_form_need_the_same_article() {
        let transcript = "Der See ist kalt. Die See ist wild. Das Essen ist da. Wir essen.";
        let with_article = |article: &str, word: FoundWord| FoundWord {
            article: Some(article.to_owned()),
            ..word
        };
        let lake = with_article("der", noun("See", "die Seen", "Der See ist kalt.", "See"));
        let sea = with_article("die", noun("see", "", "Die See ist wild.", "See"));
        let meal = || noun("Essen", "", "Das Essen ist da.", "Essen");
        let eat = || verb("essen", "Wir essen.", "essen");
        for (words, lemma) in [
            (vec![lake, sea], "See"),
            (vec![meal(), eat()], "Essen"),
            (vec![eat(), meal()], "essen"),
        ] {
            assert_eq!(
                usable_words(words, transcript),
                Err(UnusableWords::ConflictingArticles(lemma.to_owned()))
            );
        }
    }

    #[test]
    fn a_noun_needs_a_definite_article() {
        for article in [
            None,
            Some("ein"),
            Some("den"),
            Some("Das"),
            Some("das Haus"),
        ] {
            let haus = FoundWord {
                article: article.map(str::to_owned),
                ..noun("Haus", "", "Wir sehen ein Haus.", "Haus")
            };
            let words = vec![verb("sehen", "Wir sehen ein Haus.", "sehen"), haus];
            assert_eq!(
                usable_words(words, "Wir sehen ein Haus."),
                Err(UnusableWords::NoArticle("Haus".to_owned())),
                "{article:?}"
            );
        }
    }

    #[test]
    fn a_word_needs_its_details_and_texts_from_the_story() {
        // Without an article, which is only looked at when nothing else is wrong.
        let haus = || FoundWord {
            article: None,
            ..noun("Haus", "", "Wir sehen ein Haus.", "Haus")
        };
        for word in [
            FoundWord {
                lemma: String::new(),
                ..haus()
            },
            FoundWord {
                word_type: None,
                ..haus()
            },
            FoundWord {
                sentences: Vec::new(),
                ..haus()
            },
            FoundWord {
                spellings: Vec::new(),
                ..haus()
            },
            FoundWord {
                sentences: owned(&["Wir sehen ein Haus.", "Das Haus ist groß."]),
                ..haus()
            },
            FoundWord {
                sentences: owned(&["wir sehen ein haus."]),
                ..haus()
            },
            FoundWord {
                spellings: owned(&["Haus", "Häuser"]),
                ..haus()
            },
        ] {
            let message = format!("{word:?}");
            assert_eq!(
                usable_words(vec![word], "Wir sehen ein Haus. Wir sehen ein Haus."),
                Err(UnusableWords::MissingOrOutside),
                "{message}"
            );
        }
    }

    #[test]
    fn white_space_in_the_story_makes_no_difference() {
        let words = || {
            vec![
                verb("sehen", "Wir sehen ein Haus.", "sehen"),
                verb("auf jeden Fall", "Auf\njeden Fall!", "Auf jeden  Fall"),
            ]
        };
        let transcript = "Wir sehen\r\nein  Haus.\n\nAuf jeden\u{a0}Fall!";
        assert_eq!(usable_words(words(), transcript), Ok(words()));
    }

    #[test]
    fn a_story_may_have_no_words() {
        assert_eq!(usable_words(Vec::new(), "Hallo!"), Ok(Vec::new()));
    }
}
