//! The words a chat model found in a story: what counts as an answer, and how words that it
//! found more than once become one.

use serde::{Deserialize, Serialize};
use serde_json::Value;

/// What can stand before a word in its basic form.
const ARTICLES: [&str; 5] = ["der", "die", "das", "ein", "eine"];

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

/// The `words` in their order, those with the same basic form as one: as it was given first,
/// with the forms, sentences and spellings of all of them. Upper and lower case and a leading
/// article make no difference.
pub fn merged(words: Vec<FoundWord>) -> Vec<FoundWord> {
    let mut merged: Vec<FoundWord> = Vec::new();
    for word in words {
        let same = merged
            .iter_mut()
            .find(|known| compared(&known.lemma) == compared(&word.lemma));
        match same {
            Some(known) => {
                add_new(&mut known.forms, word.forms);
                add_new(&mut known.sentences, word.sentences);
                add_new(&mut known.spellings, word.spellings);
            }
            None => merged.push(word),
        }
    }
    merged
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
        let sehen = FoundWord {
            lemma: "sehen".to_owned(),
            word_type: Some(WordType::Verb),
            article: None,
            forms: Vec::new(),
            sentences: owned(&["Wir sehen ein Haus."]),
            spellings: owned(&["sehen"]),
        };
        assert_eq!(
            read_words(&answer.to_string()),
            Some(vec![
                noun("Haus", "die Häuser", "Wir sehen ein Haus.", "Haus"),
                sehen,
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
        assert_eq!(merged(words), vec![haus, aerger]);
    }
}
