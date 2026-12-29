//! What a sentence or grammar draft holds and what completing it stores.

use serde_json::{Value, json};

use crate::chat_answers::BestAnswer;
use crate::sources::CardType;

/// Why a draft cannot be completed yet, as shown to the learner.
pub const NOT_YET: &str = "This card cannot be completed yet";

/// The longest sentence the models are asked to translate, in characters.
const LONGEST_SENTENCE: usize = 1_000;

/// A sentence or grammar draft with everything its completion needs.
#[derive(Debug)]
pub struct Draft<'a> {
    /// The card's content as stored.
    data: &'a Value,
    /// Its first German sentence, never blank.
    sentence: &'a str,
    misses_hungarian: bool,
}

impl<'a> Draft<'a> {
    /// Reads the stored content `data` of a draft of type `card_type`, or tells
    /// the learner why it cannot be completed.
    pub fn read(card_type: CardType, data: &'a Value) -> Result<Self, &'static str> {
        let is_sentence_card = match card_type {
            CardType::Speech => true,
            CardType::Grammar => false,
            CardType::Vocabulary | CardType::Simple => return Err(NOT_YET),
        };
        let first = &data["examples"][0];
        let sentence = given(&first["de"]).ok_or("The card has no German sentence")?;
        let misses = |language: &str| given(&first["translation"][language]).is_none();
        let misses_hungarian = misses("hu");
        let misses_any = misses_hungarian || (is_sentence_card && misses("en"));
        if misses_any && sentence.chars().count() > LONGEST_SENTENCE {
            return Err("The sentence is longer than 1,000 characters");
        }
        if misses_any && is_sentence_card {
            return Err(NOT_YET);
        }
        Ok(Self {
            data,
            sentence,
            misses_hungarian,
        })
    }

    /// The German sentence the learner knows the card by.
    pub fn sentence(&self) -> &'a str {
        self.sentence
    }

    /// The sentence to ask the Hungarian translation of, if it is missing. The
    /// brackets around a grammar sentence's gaps are left out: they are the
    /// product's marks, not German.
    pub fn without_hungarian(&self) -> Option<String> {
        self.misses_hungarian
            .then(|| self.sentence.replace(['[', ']'], ""))
    }

    /// The content to store: only the first sentence stays, as the chosen one,
    /// with the `hungarian` translation if one was asked for. The card then
    /// remembers the model that gave it. Everything else is as it was.
    pub fn completed(&self, hungarian: Option<&BestAnswer<String>>) -> Value {
        let mut data = self.data.clone();
        let mut first = data["examples"][0].take();
        if let Some(BestAnswer { model, content }) = hungarian {
            first["translation"]["hu"] = json!(content);
            data["translationModel"] = json!(model.name);
        }
        first["isSelected"] = json!(true);
        data["examples"] = json!([first]);
        data
    }
}

/// The stored text, or none when it is absent, `null` or blank.
fn given(text: &Value) -> Option<&str> {
    text.as_str().filter(|text| !text.trim().is_empty())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::chat_model_settings::{ChatModel, Provider, TokenPrice};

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
            let completed = Draft::read(card_type, &data).map(|draft| draft.completed(None));
            assert_eq!(completed, Ok(expected), "{name}");
        }
    }

    #[test]
    fn asks_for_a_missing_hungarian_translation_only() {
        let longest = "ä".repeat(1_000);
        let too_long = "ä".repeat(1_001);
        let cases = [
            ("absent", "A", json!({}), Some("A")),
            ("null", "A", json!({ "hu": null }), Some("A")),
            ("blank", "A", json!({ "hu": " \n" }), Some("A")),
            ("present", "A", json!({ "hu": "a" }), None),
            (
                "gaps",
                "Der [Hund] [läuft].",
                json!({}),
                Some("Der Hund läuft."),
            ),
            (
                "1,000 characters",
                longest.as_str(),
                json!({}),
                Some(longest.as_str()),
            ),
            (
                "1,001 characters, translated",
                too_long.as_str(),
                json!({ "hu": "a" }),
                None,
            ),
        ];
        for (name, german, translation, asked) in cases {
            let data = json!({ "examples": [{ "de": german, "translation": translation }] });
            let draft = Draft::read(CardType::Grammar, &data).expect(name);
            assert_eq!(draft.without_hungarian().as_deref(), asked, "{name}");
        }
    }

    #[test]
    fn stores_the_answer_with_its_model() {
        static MODEL: ChatModel = ChatModel {
            name: "gpt-5.6-sol",
            provider: Provider::OpenAi,
            price: TokenPrice {
                input: 0,
                output: 0,
            },
        };
        let answer = BestAnswer {
            model: &MODEL,
            content: "Megyek.".to_owned(),
        };
        let cases = [
            (
                json!({ "examples": [{ "de": "Ich gehe." }] }),
                json!({
                    "examples": [{
                        "de": "Ich gehe.",
                        "translation": { "hu": "Megyek." },
                        "isSelected": true,
                    }],
                    "translationModel": "gpt-5.6-sol",
                }),
            ),
            (
                json!({
                    "hint": "gehen",
                    "examples": [{ "de": "Ich gehe.", "translation": { "hu": null, "x": 1 } }],
                    "translationModel": "grok-4.6",
                }),
                json!({
                    "hint": "gehen",
                    "examples": [{
                        "de": "Ich gehe.",
                        "translation": { "hu": "Megyek.", "x": 1 },
                        "isSelected": true,
                    }],
                    "translationModel": "gpt-5.6-sol",
                }),
            ),
        ];
        for (data, expected) in cases {
            let completed =
                Draft::read(CardType::Grammar, &data).map(|draft| draft.completed(Some(&answer)));
            assert_eq!(completed, Ok(expected));
        }
    }

    #[test]
    fn tells_why_a_draft_cannot_be_completed() {
        const NO_SENTENCE: &str = "The card has no German sentence";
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
                "no translations",
                CardType::Speech,
                json!({ "examples": [{ "de": "A" }] }),
                NOT_YET,
            ),
            (
                "an English translation that is null",
                CardType::Speech,
                sentence(json!("A"), json!({ "hu": "a", "en": null })),
                NOT_YET,
            ),
            (
                "a blank Hungarian translation",
                CardType::Speech,
                sentence(json!("A"), json!({ "hu": " \n", "en": "a" })),
                NOT_YET,
            ),
        ];
        let too_long = sentence(json!("ä".repeat(1_001)), json!({}));
        let cases = cases.into_iter().chain([(
            "1,001 characters without a translation",
            CardType::Grammar,
            too_long,
            "The sentence is longer than 1,000 characters",
        )]);
        for (name, card_type, data, reason) in cases {
            let read = Draft::read(card_type, &data).map(|draft| draft.completed(None));
            assert_eq!(read, Err(reason), "{name}");
        }
    }
}
