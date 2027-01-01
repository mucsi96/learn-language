//! What a vocabulary, sentence or grammar draft holds and what completing it
//! stores.

use std::iter;

use serde_json::{Value, json};

use super::questions::{Language, Speaker};
use crate::cards::{Gender, WordType, given};
use crate::chat_answers::BestAnswer;
use crate::images::NewPicture;
use crate::sources::CardType;

/// The longest sentence the models are asked about, in characters.
const LONGEST_SENTENCE: usize = 1_000;

/// A vocabulary draft.
pub struct WordDraft<'a> {
    /// The card's content as stored.
    data: &'a Value,
    /// Its German word, never blank.
    word: &'a str,
    /// The German sentences of its examples, without blank ones.
    examples: Vec<&'a str>,
    missing: Vec<MissingTranslations<'a>>,
}

/// What a vocabulary draft misses in one language.
#[derive(Debug, PartialEq)]
pub struct MissingTranslations<'a> {
    pub language: Language,
    /// The German texts to translate, never none: the word before the examples,
    /// which keep their order.
    pub texts: Vec<&'a str>,
}

/// The word type the models gave a word, and a noun's gender.
pub struct Classification {
    pub word_type: BestAnswer<WordType>,
    pub gender: Option<Gender>,
}

impl<'a> WordDraft<'a> {
    /// Reads the stored content `data` of a vocabulary draft, or tells the
    /// learner why it cannot be completed.
    pub fn read(data: &'a Value) -> Result<Self, &'static str> {
        let word = given(&data["word"]).ok_or("The card has no German word")?;
        let examples: Vec<_> = data["examples"]
            .as_array()
            .into_iter()
            .flatten()
            .filter_map(|example| Some((given(&example["de"])?, example)))
            .collect();
        examples
            .iter()
            .try_for_each(|&(german, _)| check_length(german))?;
        let missing = [
            Language::Hungarian,
            Language::SwissGerman,
            Language::English,
        ]
        .into_iter()
        .map(|language| MissingTranslations {
            language,
            texts: iter::once(&(word, data))
                .chain(&examples)
                .filter(|(_, stored)| misses(stored, language))
                .map(|&(german, _)| german)
                .collect(),
        })
        .filter(|missing| !missing.texts.is_empty())
        .collect();
        Ok(Self {
            data,
            word,
            examples: examples.into_iter().map(|(german, _)| german).collect(),
            missing,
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

    /// The translations the word and its examples have yet to get, in the order
    /// Hungarian, Swiss German, English.
    pub fn missing(&self) -> &[MissingTranslations<'a>] {
        &self.missing
    }

    /// The content to store: the word type and gender are those of
    /// `classification`, whose model the card remembers, and examples without a
    /// German sentence are gone, with the first of the others as the chosen one.
    /// `translations` fill what is `missing`, in the same order, and the card
    /// remembers the model that gave the first of them, unless it still has the one
    /// that gave its Hungarian when its word was found on a page. Everything else is
    /// as it was.
    pub fn completed(
        &self,
        classification: &Classification,
        translations: &[BestAnswer<Vec<String>>],
    ) -> Value {
        let mut data = self.data.clone();
        data["wordType"] = json!(classification.word_type.content);
        data["classificationModel"] = json!(classification.word_type.model.name);
        if let Some(gender) = classification.gender {
            data["gender"] = json!(gender);
        } else if let Some(data) = data.as_object_mut() {
            data.remove("gender");
        }
        if let Some(examples) = data.get_mut("examples").and_then(Value::as_array_mut) {
            examples.retain(|example| given(&example["de"]).is_some());
            for (index, example) in examples.iter_mut().enumerate() {
                example["isSelected"] = json!(index == 0);
            }
        }
        for (MissingTranslations { language, .. }, answer) in self.missing.iter().zip(translations)
        {
            let mut translations = answer.content.iter();
            fill(&mut data, *language, &mut translations);
            let examples = data.get_mut("examples").and_then(Value::as_array_mut);
            for example in examples.into_iter().flatten() {
                fill(example, *language, &mut translations);
            }
        }
        if let Some(answer) = translations.first()
            && !self.keeps_translation_model()
        {
            data["translationModel"] = json!(answer.model.name);
        }
        data
    }

    /// Whether the word was found on a page, which only such a card's extraction model
    /// tells, and still has all its Hungarian translations.
    fn keeps_translation_model(&self) -> bool {
        given(&self.data["extractionModel"]).is_some()
            && self
                .missing
                .iter()
                .all(|missing| missing.language != Language::Hungarian)
    }
}

/// Gives the stored word or example the next of `translations` if it misses one
/// into `language`.
fn fill<'t>(
    stored: &mut Value,
    language: Language,
    translations: &mut impl Iterator<Item = &'t String>,
) {
    if misses(stored, language)
        && let Some(translation) = translations.next()
    {
        stored["translation"][stored_key(language)] = json!(translation);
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
    /// Reads the stored content `data` of a sentence or grammar draft, or tells
    /// the learner why it cannot be completed.
    pub fn read(card_type: CardType, data: &'a Value) -> Result<Self, &'static str> {
        let needed: &[Language] = match card_type {
            CardType::Grammar => &[Language::Hungarian],
            _ => &[Language::Hungarian, Language::English],
        };
        let first = &data["examples"][0];
        let sentence = given(&first["de"]).ok_or("The card has no German sentence")?;
        let missing: Vec<_> = needed
            .iter()
            .copied()
            .filter(|&language| misses(first, language))
            .collect();
        check_length(sentence)?;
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

    /// The German text the models are asked about: the sentence without the marks
    /// of a grammar card's gaps.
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

/// The `completed` content with the new `pictures` in place of all its examples
/// had: the n-th example gets the n-th list, none of them a favourite. An
/// example without new pictures has none.
pub fn replace_pictures(mut completed: Value, pictures: &[Vec<NewPicture>]) -> Value {
    let examples = completed.get_mut("examples").and_then(Value::as_array_mut);
    for (index, example) in examples.into_iter().flatten().enumerate() {
        let images: Vec<_> = pictures
            .get(index)
            .into_iter()
            .flatten()
            .map(|NewPicture { id, model, .. }| {
                json!({ "id": id, "isFavorite": false, "model": model.label })
            })
            .collect();
        if !images.is_empty() {
            example["images"] = json!(images);
        } else if let Some(example) = example.as_object_mut() {
            example.remove("images");
        }
    }
    completed
}

/// The `completed` content with the `speakers` in place of all that was noted for
/// its examples: the n-th example gets the n-th speaker. An example whose speaker
/// is unclear has none.
pub fn note_speakers(mut completed: Value, speakers: &[Speaker]) -> Value {
    let examples = completed.get_mut("examples").and_then(Value::as_array_mut);
    for (index, example) in examples.into_iter().flatten().enumerate() {
        if let Some(Speaker::Clear(gender)) = speakers.get(index) {
            example["speakerGender"] = json!(gender);
        } else if let Some(example) = example.as_object_mut() {
            example.remove("speakerGender");
        }
    }
    completed
}

/// Tells the learner when a German `sentence` is too long to ask about. This holds
/// whatever the sentence misses, because its speaker is always asked for.
fn check_length(sentence: &str) -> Result<(), &'static str> {
    if sentence.chars().count() > LONGEST_SENTENCE {
        return Err("The sentence is longer than 1,000 characters");
    }
    Ok(())
}

/// What a translation into `language` is stored under.
fn stored_key(language: Language) -> &'static str {
    match language {
        Language::Hungarian => "hu",
        Language::SwissGerman => "ch",
        Language::English => "en",
    }
}

/// Whether the stored word or example has no translation into `language`.
fn misses(stored: &Value, language: Language) -> bool {
    given(&stored["translation"][stored_key(language)]).is_none()
}

#[cfg(test)]
mod tests {
    use uuid::Uuid;

    use super::*;
    use crate::ai::Picture;
    use crate::cards::SpeakerGender;
    use crate::chat_model_settings::{ChatModel, Provider, TokenPrice};
    use crate::image_model_settings::ImageModel;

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
            let completed =
                WordDraft::read(&data).map(|draft| draft.completed(&classification, &[]));
            assert_eq!(completed, Ok(expected), "{name}");
        }
    }

    #[test]
    fn fills_only_what_a_word_and_its_examples_miss() {
        use Language::{English, Hungarian, SwissGerman};
        let data = json!({
            "word": "gehen",
            "translation": { "hu": "menni", "ch": " \n", "x": 1 },
            "examples": [
                { "de": " " },
                { "de": "Ich gehe.", "translation": { "hu": null, "ch": "I gang.", "en": "I go." } },
                { "de": "Geh!" },
            ],
        });
        let draft = WordDraft::read(&data).expect("a word");
        let missing = |language, texts: &[&'static str]| MissingTranslations {
            language,
            texts: texts.to_vec(),
        };
        assert_eq!(
            draft.missing(),
            [
                missing(Hungarian, &["Ich gehe.", "Geh!"]),
                missing(SwissGerman, &["gehen", "Geh!"]),
                missing(English, &["gehen", "Geh!"]),
            ]
        );

        let word_type = BestAnswer {
            model: &SOL,
            content: WordType::Verb,
        };
        let classification = Classification {
            word_type,
            gender: None,
        };
        let answer = |model, texts: [&str; 2]| BestAnswer {
            model,
            content: texts.map(str::to_owned).to_vec(),
        };
        let translations = [
            answer(&GROK, ["Megyek.", "Menj!"]),
            answer(&SOL, ["gaa", "Gang!"]),
            answer(&SOL, ["to go", "Go!"]),
        ];
        assert_eq!(
            draft.completed(&classification, &translations),
            json!({
                "word": "gehen",
                "wordType": "VERB",
                "translation": { "hu": "menni", "ch": "gaa", "en": "to go", "x": 1 },
                "examples": [
                    {
                        "de": "Ich gehe.",
                        "translation": { "hu": "Megyek.", "ch": "I gang.", "en": "I go." },
                        "isSelected": true,
                    },
                    {
                        "de": "Geh!",
                        "translation": { "hu": "Menj!", "ch": "Gang!", "en": "Go!" },
                        "isSelected": false,
                    },
                ],
                "translationModel": "grok-4.6",
                "classificationModel": "gpt-5.6-sol",
            })
        );
    }

    #[test]
    fn fills_a_word_without_a_key_for_examples() {
        let data = json!({ "word": "gehen", "translation": { "hu": "menni", "ch": "gaa" } });
        let classification = Classification {
            word_type: BestAnswer {
                model: &SOL,
                content: WordType::Verb,
            },
            gender: None,
        };
        let english = BestAnswer {
            model: &SOL,
            content: vec!["to go".to_owned()],
        };
        let completed =
            WordDraft::read(&data).map(|draft| draft.completed(&classification, &[english]));
        assert_eq!(
            completed,
            Ok(json!({
                "word": "gehen",
                "wordType": "VERB",
                "translation": { "hu": "menni", "ch": "gaa", "en": "to go" },
                "translationModel": "gpt-5.6-sol",
                "classificationModel": "gpt-5.6-sol",
            }))
        );
    }

    #[test]
    fn keeps_the_model_of_hungarian_made_on_a_page() {
        let found = json!({ "hu": "menni" });
        let cases = [
            (
                "found on a page",
                json!({ "extractionModel": "gpt-5.6-sol", "translation": found }),
                "gpt-5.6-sol",
            ),
            (
                "found on a page, without its Hungarian by now",
                json!({ "extractionModel": "gpt-5.6-sol" }),
                "grok-4.6",
            ),
            (
                "found on a page, with an example that has no Hungarian",
                json!({
                    "extractionModel": "gpt-5.6-sol",
                    "translation": found,
                    "examples": [{ "de": "Geh!" }],
                }),
                "grok-4.6",
            ),
            (
                "not found on a page",
                json!({ "translation": found }),
                "grok-4.6",
            ),
        ];
        for (name, mut data, expected) in cases {
            data["word"] = json!("gehen");
            data["translationModel"] = json!("gpt-5.6-sol");
            let draft = WordDraft::read(&data).expect(name);
            let word_type = BestAnswer {
                model: &SOL,
                content: WordType::Verb,
            };
            let classification = Classification {
                word_type,
                gender: None,
            };
            let translations: Vec<_> = draft
                .missing()
                .iter()
                .map(|missing| BestAnswer {
                    model: &GROK,
                    content: vec!["a".to_owned(); missing.texts.len()],
                })
                .collect();
            let completed = draft.completed(&classification, &translations);
            assert_eq!(completed["translationModel"], expected, "{name}");
        }
    }

    #[test]
    fn tells_why_a_word_cannot_be_completed() {
        const NO_WORD: &str = "The card has no German word";
        const TOO_LONG: &str = "The sentence is longer than 1,000 characters";
        let translated = |length| {
            let translation = json!({ "hu": "a", "ch": "a", "en": "a" });
            json!({ "de": "ä".repeat(length), "translation": translation })
        };
        let cases = [
            ("no word", json!({}), Err(NO_WORD)),
            ("a word that is null", json!({ "word": null }), Err(NO_WORD)),
            ("a blank word", json!({ "word": " " }), Err(NO_WORD)),
            (
                "no word and a long example",
                json!({ "examples": [translated(1_001)] }),
                Err(NO_WORD),
            ),
            (
                "1,000 characters",
                json!({ "word": "Haus", "examples": [translated(1_000)] }),
                Ok("Haus"),
            ),
            (
                "1,001 characters of a translated example after another",
                json!({ "word": "Haus", "examples": [translated(1), translated(1_001)] }),
                Err(TOO_LONG),
            ),
            (
                "1,001 blank characters, which do not stay",
                json!({ "word": "Haus", "examples": [{ "de": " ".repeat(1_001) }] }),
                Ok("Haus"),
            ),
        ];
        for (name, data, expected) in cases {
            let read = WordDraft::read(&data).map(|draft| draft.word());
            assert_eq!(read, expected, "{name}");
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
            let completed = SentenceDraft::read(card_type, &data).map(|draft| draft.completed(&[]));
            assert_eq!(completed, Ok(expected), "{name}");
        }
    }

    #[test]
    fn asks_only_for_the_missing_translations_a_card_needs() {
        use CardType::{Grammar, Speech};
        use Language::{English, Hungarian};
        let longest = "ä".repeat(1_000);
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
                "1,000 characters, translated",
                Speech,
                &longest,
                json!({ "hu": "a", "en": "a" }),
                &[],
            ),
        ];
        for (name, card_type, german, translation, missing) in cases {
            let data = json!({ "examples": [{ "de": german, "translation": translation }] });
            let draft = SentenceDraft::read(card_type, &data).expect(name);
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
            let draft = SentenceDraft::read(card_type, &data).expect(asked);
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
            let completed = SentenceDraft::read(CardType::Speech, &data)
                .map(|draft| draft.completed(&translations));
            assert_eq!(completed, Ok(expected));
        }
    }

    #[test]
    fn replaces_the_pictures_of_each_example() {
        static FLARE: ImageModel = ImageModel {
            name: "gpt-image-2.6-flare-medium",
            label: "GPT Image 2.6 Flare",
            provider_model: "gpt-image-2.6-flare",
        };
        let picture = |id| NewPicture {
            id: Uuid::from_u128(id),
            model: &FLARE,
            picture: Picture {
                content_type: "image/webp".to_owned(),
                data: Vec::new(),
            },
        };
        let stored = |id| json!({ "id": Uuid::from_u128(id), "isFavorite": false, "model": "GPT Image 2.6 Flare" });
        let earlier = json!([{ "id": "p1", "isFavorite": true }]);
        let completed = json!({
            "word": "gehen",
            "examples": [
                { "de": "Ich gehe.", "note": 1, "images": earlier },
                { "de": "Geh!", "note": 2, "images": earlier },
                { "de": "Wir gehen." },
            ],
        });

        let pictures = [vec![picture(1), picture(2)], vec![], vec![picture(3)]];
        assert_eq!(
            replace_pictures(completed.clone(), &pictures),
            json!({
                "word": "gehen",
                "examples": [
                    { "de": "Ich gehe.", "note": 1, "images": [stored(1), stored(2)] },
                    { "de": "Geh!", "note": 2 },
                    { "de": "Wir gehen.", "images": [stored(3)] },
                ],
            })
        );
        assert_eq!(
            replace_pictures(completed, &[]),
            json!({
                "word": "gehen",
                "examples": [
                    { "de": "Ich gehe.", "note": 1 },
                    { "de": "Geh!", "note": 2 },
                    { "de": "Wir gehen." },
                ],
            })
        );
    }

    #[test]
    fn replaces_the_speaker_of_each_example() {
        let completed = json!({
            "word": "sein",
            "examples": [
                { "de": "Ich bin Vater.", "note": 1, "speakerGender": "FEMALE" },
                { "de": "Ich bin müde.", "speakerGender": "MALE" },
                { "de": "Ich bin Mutter." },
            ],
        });
        let speakers = [
            Speaker::Clear(SpeakerGender::Male),
            Speaker::Unclear,
            Speaker::Clear(SpeakerGender::Female),
        ];
        assert_eq!(
            note_speakers(completed, &speakers),
            json!({
                "word": "sein",
                "examples": [
                    { "de": "Ich bin Vater.", "note": 1, "speakerGender": "MALE" },
                    { "de": "Ich bin müde." },
                    { "de": "Ich bin Mutter.", "speakerGender": "FEMALE" },
                ],
            })
        );
        let without_examples = json!({ "word": "sein" });
        assert_eq!(
            note_speakers(without_examples.clone(), &[]),
            without_examples
        );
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
                "1,001 characters of a translated grammar sentence",
                CardType::Grammar,
                sentence(json!("ä".repeat(1_001)), json!({ "hu": "a" })),
                TOO_LONG,
            ),
            (
                "1,001 characters of a translated sentence",
                CardType::Speech,
                sentence(json!("ä".repeat(1_001)), translated),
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
            let read = SentenceDraft::read(card_type, &data).map(|draft| draft.completed(&[]));
            assert_eq!(read, Err(reason), "{name}");
        }
    }
}
