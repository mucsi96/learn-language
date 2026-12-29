//! What a vocabulary, sentence or grammar draft holds and what completing it
//! stores.

use serde_json::{Value, json};

use super::questions::Language;
use crate::cards::{Gender, WordType};
use crate::chat_answers::BestAnswer;
use crate::sources::CardType;

/// Why a draft cannot be completed yet, as shown to the learner.
pub const NOT_YET: &str = "This card cannot be completed yet";

/// The longest sentence the models are asked to translate, in characters.
const LONGEST_SENTENCE: usize = 1_000;

/// A draft with everything its completion needs.
pub enum Draft<'a> {
    Word(WordDraft<'a>),
    /// Of a sentence or grammar card.
    Sentence(SentenceDraft<'a>),
}

impl<'a> Draft<'a> {
    /// Reads the stored content `data` of a draft of type `card_type`, or tells
    /// the learner why it cannot be completed.
    pub fn read(card_type: CardType, data: &'a Value) -> Result<Self, &'static str> {
        match card_type {
            CardType::Vocabulary => WordDraft::read(data).map(Self::Word),
            CardType::Speech | CardType::Grammar => {
                SentenceDraft::read(card_type, data).map(Self::Sentence)
            }
            CardType::Simple => Err(NOT_YET),
        }
    }

    /// The German word or sentence the learner knows the card by.
    pub fn text(&self) -> &'a str {
        match self {
            Self::Word(draft) => draft.word,
            Self::Sentence(draft) => draft.sentence,
        }
    }
}

/// A vocabulary draft.
pub struct WordDraft<'a> {
    /// The card's content as stored.
    data: &'a Value,
    /// Its German word, never blank.
    word: &'a str,
    /// The German sentences of its examples, without blank ones.
    examples: Vec<&'a str>,
}

/// The word type the models gave a word, and a noun's gender.
pub struct Classification {
    pub word_type: BestAnswer<WordType>,
    pub gender: Option<Gender>,
}

impl<'a> WordDraft<'a> {
    fn read(data: &'a Value) -> Result<Self, &'static str> {
        let word = given(&data["word"]).ok_or("The card has no German word")?;
        let examples: Vec<_> = data["examples"]
            .as_array()
            .into_iter()
            .flatten()
            .filter(|example| has_sentence(example))
            .collect();
        let is_translated = |text: &Value| {
            let translation = &text["translation"];
            ["hu", "ch", "en"]
                .iter()
                .all(|key| given(&translation[key]).is_some())
        };
        if !is_translated(data) || !examples.iter().all(|example| is_translated(example)) {
            return Err(NOT_YET);
        }
        Ok(Self {
            data,
            word,
            examples: examples
                .iter()
                .filter_map(|example| given(&example["de"]))
                .collect(),
        })
    }

    /// The German word as stored, also with its article.
    pub fn word(&self) -> &'a str {
        self.word
    }

    /// The German sentences that show how the word is used.
    pub fn examples(&self) -> &[&'a str] {
        &self.examples
    }

    /// The content to store: the word type and gender are those of
    /// `classification`, whose model the card remembers, and examples without a
    /// German sentence are gone, with the first of the others as the chosen one.
    /// Everything else is as it was.
    pub fn completed(&self, classification: &Classification) -> Value {
        let mut data = self.data.clone();
        data["wordType"] = json!(classification.word_type.content);
        data["classificationModel"] = json!(classification.word_type.model.name);
        if let Some(gender) = classification.gender {
            data["gender"] = json!(gender);
        } else if let Some(data) = data.as_object_mut() {
            data.remove("gender");
        }
        if let Some(examples) = data.get_mut("examples").and_then(Value::as_array_mut) {
            examples.retain(has_sentence);
            for (index, example) in examples.iter_mut().enumerate() {
                example["isSelected"] = json!(index == 0);
            }
        }
        data
    }
}

/// A sentence or grammar draft.
pub struct SentenceDraft<'a> {
    /// The card's content as stored.
    data: &'a Value,
    /// Its first German sentence, never blank.
    sentence: &'a str,
    /// The same sentence as the models are asked about it.
    question_text: String,
    missing: Vec<Language>,
}

impl<'a> SentenceDraft<'a> {
    fn read(card_type: CardType, data: &'a Value) -> Result<Self, &'static str> {
        let needed: &[Language] = match card_type {
            CardType::Grammar => &[Language::Hungarian],
            _ => &[Language::Hungarian, Language::English],
        };
        let first = &data["examples"][0];
        let sentence = given(&first["de"]).ok_or("The card has no German sentence")?;
        let missing: Vec<_> = needed
            .iter()
            .copied()
            .filter(|language| given(&first["translation"][stored_key(*language)]).is_none())
            .collect();
        if !missing.is_empty() && sentence.chars().count() > LONGEST_SENTENCE {
            return Err("The sentence is longer than 1,000 characters");
        }
        let question_text = match card_type {
            // The brackets around the gaps are the product's marks, not German.
            CardType::Grammar => sentence.replace(['[', ']'], ""),
            _ => sentence.to_owned(),
        };
        Ok(Self {
            data,
            sentence,
            question_text,
            missing,
        })
    }

    /// The German sentence as stored.
    pub fn sentence(&self) -> &'a str {
        self.sentence
    }

    /// The German text to ask the missing translations of: the sentence without
    /// the marks of a grammar card's gaps.
    pub fn question_text(&self) -> &str {
        &self.question_text
    }

    /// The languages the sentence has yet to be translated into, in the order
    /// to ask for them.
    pub fn missing(&self) -> &[Language] {
        &self.missing
    }

    /// The content to store: only the first sentence stays, as the chosen one,
    /// with the `translations` that were asked for, in the order asked. The card
    /// remembers the model that gave the first of them. Everything else is as it
    /// was.
    pub fn completed(&self, translations: &[(Language, BestAnswer<String>)]) -> Value {
        let mut data = self.data.clone();
        let mut first = data["examples"][0].take();
        for (language, answer) in translations {
            first["translation"][stored_key(*language)] = json!(answer.content);
        }
        if let Some((_, answer)) = translations.first() {
            data["translationModel"] = json!(answer.model.name);
        }
        first["isSelected"] = json!(true);
        data["examples"] = json!([first]);
        data
    }
}

/// What a translation into `language` is stored under.
fn stored_key(language: Language) -> &'static str {
    match language {
        Language::Hungarian => "hu",
        Language::English => "en",
    }
}

/// Whether the stored example has a German sentence.
fn has_sentence(example: &Value) -> bool {
    given(&example["de"]).is_some()
}

/// The stored text, or none when it is absent, `null` or blank.
fn given(text: &Value) -> Option<&str> {
    text.as_str().filter(|text| !text.trim().is_empty())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::chat_model_settings::{ChatModel, Provider, TokenPrice};

    const fn model(name: &'static str) -> ChatModel {
        ChatModel {
            name,
            provider: Provider::OpenAi,
            price: TokenPrice {
                input: 0,
                output: 0,
            },
        }
    }
    static SOL: ChatModel = model("gpt-5.6-sol");
    static GROK: ChatModel = model("grok-4.6");

    fn read_word(data: &Value) -> Result<WordDraft<'_>, &'static str> {
        match Draft::read(CardType::Vocabulary, data)? {
            Draft::Word(draft) => Ok(draft),
            Draft::Sentence(_) => panic!("read as a sentence"),
        }
    }

    fn read_sentence(card_type: CardType, data: &Value) -> Result<SentenceDraft<'_>, &'static str> {
        match Draft::read(card_type, data)? {
            Draft::Sentence(draft) => Ok(draft),
            Draft::Word(_) => panic!("read as a word"),
        }
    }

    #[test]
    fn stores_the_classification_of_a_word_and_chooses_its_first_example() {
        let translation = json!({ "hu": "a", "ch": "b", "en": "c" });
        let cases = [
            (
                "a noun that was a verb, without a key for examples",
                (WordType::Noun, Some(Gender::Neuter)),
                json!({ "word": "das Haus", "translation": translation, "wordType": "VERB" }),
                json!({
                    "word": "das Haus",
                    "translation": translation,
                    "wordType": "NOUN",
                    "gender": "NEUTER",
                    "classificationModel": "grok-4.6",
                }),
            ),
            (
                "a verb that was a noun, with unknown keys and unusable examples",
                (WordType::Verb, None),
                json!({
                    "word": "gehen",
                    "translation": translation,
                    "wordType": "NOUN",
                    "gender": "FEMININE",
                    "forms": ["geht"],
                    "audio": "a1",
                    "translationModel": "gpt-5.6-sol",
                    "classificationModel": "gpt-5.6-sol",
                    "examples": [
                        { "de": null, "isSelected": true },
                        { "de": "Ich gehe.", "translation": translation, "note": 1 },
                        { "de": " \n", "translation": translation },
                        { "de": "Geh!", "translation": translation, "isSelected": true },
                        { "translation": translation },
                    ],
                }),
                json!({
                    "word": "gehen",
                    "translation": translation,
                    "wordType": "VERB",
                    "forms": ["geht"],
                    "audio": "a1",
                    "translationModel": "gpt-5.6-sol",
                    "classificationModel": "grok-4.6",
                    "examples": [
                        { "de": "Ich gehe.", "translation": translation, "note": 1, "isSelected": true },
                        { "de": "Geh!", "translation": translation, "isSelected": false },
                    ],
                }),
            ),
        ];
        for (name, (word_type, gender), data, expected) in cases {
            let word_type = BestAnswer {
                model: &GROK,
                content: word_type,
            };
            let classification = Classification { word_type, gender };
            let completed = read_word(&data).map(|draft| draft.completed(&classification));
            assert_eq!(completed, Ok(expected), "{name}");
        }
    }

    #[test]
    fn tells_why_a_word_cannot_be_completed() {
        const NO_WORD: &str = "The card has no German word";
        let translation = json!({ "hu": "a", "ch": "b", "en": "c" });
        let without_swiss_german = json!({ "hu": "a", "ch": " ", "en": "c" });
        let example = |translation: &Value| json!([{ "de": "A", "translation": translation }]);
        let cases = [
            ("no word", json!({ "translation": translation }), NO_WORD),
            ("a blank word", json!({ "word": " " }), NO_WORD),
            ("no translations", json!({ "word": "Haus" }), NOT_YET),
            (
                "a blank translation",
                json!({ "word": "Haus", "translation": without_swiss_german }),
                NOT_YET,
            ),
            (
                "an example that misses a translation",
                json!({
                    "word": "Haus",
                    "translation": translation,
                    "examples": example(&without_swiss_german),
                }),
                NOT_YET,
            ),
        ];
        for (name, data, reason) in cases {
            assert_eq!(read_word(&data).err(), Some(reason), "{name}");
        }
    }

    #[test]
    fn completes_drafts_without_gaps() {
        let cases = [
            (
                "keeps unknown keys, pictures and a Swiss German translation",
                CardType::Speech,
                json!({
                    "audio": "a1",
                    "examples": [{
                        "de": "Guten Tag!",
                        "translation": { "hu": "Jó napot!", "en": "Good day!", "ch": "Grüezi!" },
                        "images": [{ "id": "p1", "isFavorite": true }],
                        "note": 1,
                    }],
                }),
                json!({
                    "audio": "a1",
                    "examples": [{
                        "de": "Guten Tag!",
                        "translation": { "hu": "Jó napot!", "en": "Good day!", "ch": "Grüezi!" },
                        "images": [{ "id": "p1", "isFavorite": true }],
                        "note": 1,
                        "isSelected": true,
                    }],
                }),
            ),
            (
                "drops the sentences after the first, whatever they miss",
                CardType::Speech,
                json!({ "examples": [
                    { "de": "A", "translation": { "hu": "a", "en": "a" }, "isSelected": false },
                    { "de": "B", "translation": {}, "isSelected": true },
                ] }),
                json!({ "examples": [
                    { "de": "A", "translation": { "hu": "a", "en": "a" }, "isSelected": true },
                ] }),
            ),
            (
                "keeps the gaps, topic and hint of a grammar card, which needs no English",
                CardType::Grammar,
                json!({
                    "grammarTopic": "Präsens",
                    "hint": "laufen",
                    "examples": [{
                        "de": "Der Hund [läuft] schnell.",
                        "translation": { "hu": "A kutya gyorsan fut.", "en": null },
                    }],
                }),
                json!({
                    "grammarTopic": "Präsens",
                    "hint": "laufen",
                    "examples": [{
                        "de": "Der Hund [läuft] schnell.",
                        "translation": { "hu": "A kutya gyorsan fut.", "en": null },
                        "isSelected": true,
                    }],
                }),
            ),
        ];
        for (name, card_type, data, expected) in cases {
            let completed = read_sentence(card_type, &data).map(|draft| draft.completed(&[]));
            assert_eq!(completed, Ok(expected), "{name}");
        }
    }

    #[test]
    fn asks_only_for_the_missing_translations_a_card_needs() {
        use CardType::{Grammar, Speech};
        use Language::{English, Hungarian};
        let longest = "ä".repeat(1_000);
        let too_long = "ä".repeat(1_001);
        let cases: [(_, _, _, _, &[Language]); 9] = [
            ("absent", Speech, "A", json!({}), &[Hungarian, English]),
            (
                "null and blank",
                Speech,
                "A",
                json!({ "hu": null, "en": " \n" }),
                &[Hungarian, English],
            ),
            (
                "only English",
                Speech,
                "A",
                json!({ "hu": "a" }),
                &[English],
            ),
            (
                "only Hungarian",
                Speech,
                "A",
                json!({ "en": "a", "ch": "a" }),
                &[Hungarian],
            ),
            (
                "no Swiss German",
                Speech,
                "A",
                json!({ "hu": "a", "en": "a" }),
                &[],
            ),
            (
                "no English for grammar",
                Grammar,
                "A",
                json!({}),
                &[Hungarian],
            ),
            ("grammar", Grammar, "A", json!({ "hu": "a" }), &[]),
            (
                "1,000 characters",
                Speech,
                &longest,
                json!({}),
                &[Hungarian, English],
            ),
            (
                "1,001 characters, translated",
                Grammar,
                &too_long,
                json!({ "hu": "a" }),
                &[],
            ),
        ];
        for (name, card_type, german, translation, missing) in cases {
            let data = json!({ "examples": [{ "de": german, "translation": translation }] });
            let draft = read_sentence(card_type, &data).expect(name);
            assert_eq!(draft.missing(), missing, "{name}");
        }
    }

    #[test]
    fn asks_about_a_grammar_sentence_without_its_gaps() {
        let data = json!({ "examples": [{ "de": "Der [Hund] [läuft]." }] });
        let cases = [
            (CardType::Grammar, "Der Hund läuft."),
            (CardType::Speech, "Der [Hund] [läuft]."),
        ];
        for (card_type, asked) in cases {
            let draft = read_sentence(card_type, &data).expect(asked);
            assert_eq!(draft.question_text(), asked);
        }
    }

    #[test]
    fn stores_the_answers_and_the_model_of_the_first() {
        let answer = |language, model, content: &str| {
            let content = content.to_owned();
            (language, BestAnswer { model, content })
        };
        let hungarian = || answer(Language::Hungarian, &SOL, "Megyek.");
        let english = || answer(Language::English, &GROK, "I go.");
        let cases = [
            (
                json!({ "examples": [{ "de": "Ich gehe." }] }),
                vec![hungarian(), english()],
                json!({
                    "examples": [{
                        "de": "Ich gehe.",
                        "translation": { "hu": "Megyek.", "en": "I go." },
                        "isSelected": true,
                    }],
                    "translationModel": "gpt-5.6-sol",
                }),
            ),
            (
                json!({
                    "audio": "a1",
                    "examples": [{ "de": "Ich gehe.", "translation": { "hu": "Én megyek.", "en": null, "x": 1 } }],
                    "translationModel": "gpt-5.6-sol",
                }),
                vec![english()],
                json!({
                    "audio": "a1",
                    "examples": [{
                        "de": "Ich gehe.",
                        "translation": { "hu": "Én megyek.", "en": "I go.", "x": 1 },
                        "isSelected": true,
                    }],
                    "translationModel": "grok-4.6",
                }),
            ),
        ];
        for (data, translations, expected) in cases {
            let completed =
                read_sentence(CardType::Speech, &data).map(|draft| draft.completed(&translations));
            assert_eq!(completed, Ok(expected));
        }
    }

    #[test]
    fn tells_why_a_draft_cannot_be_completed() {
        const NO_SENTENCE: &str = "The card has no German sentence";
        const TOO_LONG: &str = "The sentence is longer than 1,000 characters";
        let sentence = |de: Value, translation: Value| json!({ "examples": [{ "de": de, "translation": translation }] });
        let translated = json!({ "hu": "a", "en": "a" });
        let cases = [
            ("no examples", CardType::Speech, json!({}), NO_SENTENCE),
            (
                "an empty list of examples",
                CardType::Grammar,
                json!({ "examples": [] }),
                NO_SENTENCE,
            ),
            (
                "a sentence that is null",
                CardType::Speech,
                sentence(Value::Null, translated.clone()),
                NO_SENTENCE,
            ),
            (
                "a blank sentence without translations",
                CardType::Grammar,
                sentence(json!("   "), json!({})),
                NO_SENTENCE,
            ),
            (
                "a blank first sentence before a usable one",
                CardType::Speech,
                json!({ "examples": [{ "de": "" }, { "de": "B", "translation": translated }] }),
                NO_SENTENCE,
            ),
            (
                "1,001 characters without a translation",
                CardType::Grammar,
                sentence(json!("ä".repeat(1_001)), json!({})),
                TOO_LONG,
            ),
            (
                "1,001 characters without only the English translation",
                CardType::Speech,
                sentence(json!("ä".repeat(1_001)), json!({ "hu": "a" })),
                TOO_LONG,
            ),
        ];
        for (name, card_type, data, reason) in cases {
            let read = read_sentence(card_type, &data).map(|draft| draft.completed(&[]));
            assert_eq!(read, Err(reason), "{name}");
        }
    }
}
