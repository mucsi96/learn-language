//! What a sentence or grammar draft holds and what completing it stores.

use serde_json::{Value, json};

use crate::sources::CardType;

/// Why a draft cannot be completed yet, as shown to the learner.
pub const NOT_YET: &str = "This card cannot be completed yet";

/// A sentence or grammar draft with everything its completion needs.
#[derive(Debug)]
pub struct Draft<'a> {
    /// The card's content as stored.
    data: &'a Value,
    /// Its first German sentence, never blank.
    sentence: &'a str,
}

impl<'a> Draft<'a> {
    /// Reads the stored content `data` of a draft of type `card_type`, or tells
    /// the learner why it cannot be completed.
    pub fn read(card_type: CardType, data: &'a Value) -> Result<Self, &'static str> {
        let languages: &[&str] = match card_type {
            CardType::Speech => &["hu", "en"],
            CardType::Grammar => &["hu"],
            CardType::Vocabulary | CardType::Simple => return Err(NOT_YET),
        };
        let first = &data["examples"][0];
        let sentence = given(&first["de"]).ok_or("The card has no German sentence")?;
        if languages
            .iter()
            .any(|language| given(&first["translation"][language]).is_none())
        {
            return Err(NOT_YET);
        }
        Ok(Self { data, sentence })
    }

    /// The German sentence the learner knows the card by.
    pub fn sentence(&self) -> &'a str {
        self.sentence
    }

    /// The content to store: only the first sentence stays, as the chosen one.
    /// Everything else is as it was.
    pub fn completed(&self) -> Value {
        let mut data = self.data.clone();
        let mut first = data["examples"][0].take();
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
            let completed = Draft::read(card_type, &data).map(|draft| draft.completed());
            assert_eq!(completed, Ok(expected), "{name}");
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
                CardType::Grammar,
                sentence(json!("A"), json!({ "hu": " \n", "en": "a" })),
                NOT_YET,
            ),
        ];
        for (name, card_type, data, reason) in cases {
            let read = Draft::read(card_type, &data).map(|draft| draft.completed());
            assert_eq!(read, Err(reason), "{name}");
        }
    }
}
