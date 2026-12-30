//! A single card as the Edit Card page shows it.

use serde::{Deserialize, Serialize};
use uuid::Uuid;

use super::{Gender, Readiness, WordType, blank_gaps};
use crate::sources::CardType;

/// A card with everything the Edit Card page shows of it.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CardDetails {
    pub id: String,
    pub source_id: String,
    pub flagged: bool,
    pub readiness: Readiness,
    #[serde(flatten)]
    pub content: ContentDetails,
}

/// What the Edit Card page shows of a card's content, by the card's type.
#[derive(Serialize)]
#[serde(tag = "type", rename_all = "UPPERCASE")]
pub enum ContentDetails {
    Vocabulary(VocabularyDetails),
    Simple(SimpleDetails),
    Speech { sentence: SentenceDetails },
    Grammar(GrammarDetails),
}

/// A grammar card's sentence, its gaps in square brackets, and its hint.
#[derive(Serialize)]
pub struct GrammarDetails {
    sentence: GrammarSentenceDetails,
    #[serde(skip_serializing_if = "Option::is_none")]
    hint: Option<String>,
}

/// The sentence a grammar card shows: the German sentence and its Hungarian
/// translation.
#[derive(Serialize)]
struct GrammarSentenceDetails {
    /// The German sentence, its gaps in square brackets.
    de: String,
    translation: HungarianTranslation,
}

/// A grammar sentence's only translation, Hungarian, when given.
#[derive(Serialize)]
struct HungarianTranslation {
    #[serde(skip_serializing_if = "Option::is_none")]
    hu: Option<String>,
}

/// A vocabulary card's word, its translations, word type, gender, forms and
/// examples.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VocabularyDetails {
    /// The German word.
    word: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    word_type: Option<WordType>,
    #[serde(skip_serializing_if = "Option::is_none")]
    gender: Option<Gender>,
    forms: Vec<String>,
    translation: Translations,
    examples: Vec<ExampleDetails>,
}

/// An example sentence, whether the card shows it while studying, and every
/// picture it has.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ExampleDetails {
    /// The German sentence.
    de: String,
    translation: Translations,
    is_selected: bool,
    pictures: Vec<ExamplePicture>,
}

/// The sentence a sentence card shows: the German sentence, its Hungarian and
/// English translations, and every picture it has.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SentenceDetails {
    /// The German sentence.
    de: String,
    /// Never holds a Swiss German translation: the page does not show one.
    translation: Translations,
    pictures: Vec<ExamplePicture>,
}

/// A simple card's front and back, written in Markdown, and the topic and
/// category it has. Read straight from the stored content, whose shape it
/// shares. A front or back the card misses is empty, so the card can be opened
/// and repaired.
#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SimpleDetails {
    #[serde(default)]
    front_text: String,
    #[serde(default)]
    back_text: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    topic: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    category: Option<String>,
}

/// A German text's translations by language code: Hungarian, English and
/// Swiss German. Only those given are stored and sent.
#[derive(Default, Deserialize, Serialize)]
struct Translations {
    #[serde(skip_serializing_if = "Option::is_none")]
    hu: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    en: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    ch: Option<String>,
}

/// A vocabulary card's content as stored in `data`.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct StoredVocabulary {
    word: String,
    word_type: Option<WordType>,
    gender: Option<Gender>,
    #[serde(default)]
    forms: Vec<String>,
    #[serde(default)]
    translation: Translations,
    #[serde(default)]
    examples: Vec<StoredExample>,
}

/// A sentence card's content as stored in `data`.
#[derive(Deserialize)]
struct StoredSentenceCard {
    #[serde(default)]
    examples: Vec<StoredExample>,
}

/// A grammar card's content as stored in `data`.
#[derive(Deserialize)]
struct StoredGrammarCard {
    #[serde(default)]
    examples: Vec<StoredExample>,
    hint: Option<String>,
}

/// The sentence a sentence or grammar card shows: its first chosen example,
/// else its first one.
fn shown_example(mut examples: Vec<StoredExample>) -> Result<StoredExample, ContentError> {
    let shown = examples
        .iter()
        .position(|example| example.is_selected)
        .unwrap_or(0);
    if shown >= examples.len() {
        return Err(ContentError::NoSentence);
    }
    Ok(examples.swap_remove(shown))
}

impl TryFrom<StoredGrammarCard> for GrammarDetails {
    type Error = ContentError;

    fn try_from(stored: StoredGrammarCard) -> Result<Self, Self::Error> {
        let example = shown_example(stored.examples)?;
        Ok(Self {
            sentence: GrammarSentenceDetails {
                de: example.de,
                translation: HungarianTranslation {
                    hu: example.translation.hu,
                },
            },
            hint: stored.hint,
        })
    }
}

impl TryFrom<StoredSentenceCard> for SentenceDetails {
    type Error = ContentError;

    fn try_from(stored: StoredSentenceCard) -> Result<Self, Self::Error> {
        let example = shown_example(stored.examples)?;
        Ok(Self {
            de: example.de,
            translation: Translations {
                ch: None,
                ..example.translation
            },
            pictures: example.images,
        })
    }
}

/// An example of a card as stored.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct StoredExample {
    /// Empty when the card misses it, so the card can be opened and repaired.
    #[serde(default)]
    de: String,
    #[serde(default)]
    translation: Translations,
    #[serde(default)]
    is_selected: bool,
    #[serde(default)]
    images: Vec<ExamplePicture>,
}

/// A picture of an example: a reference to it in `example_images`, and whether
/// the learner marked it as a favourite. Read straight from the stored content,
/// whose shape it shares.
#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
struct ExamplePicture {
    id: String,
    #[serde(default)]
    is_favorite: bool,
    /// The name of the model that made it, as shown to the learner.
    #[serde(skip_serializing_if = "Option::is_none")]
    model: Option<String>,
}

impl From<StoredVocabulary> for VocabularyDetails {
    fn from(stored: StoredVocabulary) -> Self {
        Self {
            word: stored.word,
            word_type: stored.word_type,
            gender: stored.gender,
            forms: stored.forms,
            translation: stored.translation,
            examples: stored
                .examples
                .into_iter()
                .map(|example| ExampleDetails {
                    de: example.de,
                    translation: example.translation,
                    is_selected: example.is_selected,
                    pictures: example.images,
                })
                .collect(),
        }
    }
}

/// The stored content does not match the card's type.
#[derive(Debug, thiserror::Error)]
pub enum ContentError {
    #[error("stored card content is unreadable: {0}")]
    Unreadable(#[from] serde_json::Error),
    #[error("the card has no sentence")]
    NoSentence,
}

impl ContentDetails {
    /// The content of a card of type `card_type` from its stored `data`.
    pub fn new(card_type: CardType, data: serde_json::Value) -> Result<Self, ContentError> {
        Ok(match card_type {
            CardType::Vocabulary => {
                Self::Vocabulary(serde_json::from_value::<StoredVocabulary>(data)?.into())
            }
            CardType::Simple => Self::Simple(serde_json::from_value(data)?),
            CardType::Speech => Self::Speech {
                sentence: serde_json::from_value::<StoredSentenceCard>(data)?.try_into()?,
            },
            CardType::Grammar => {
                Self::Grammar(serde_json::from_value::<StoredGrammarCard>(data)?.try_into()?)
            }
        })
    }
}

/// A card as the learner saves it from the Edit Card page, by its type.
#[derive(Deserialize)]
#[serde(tag = "type", rename_all = "UPPERCASE")]
pub enum CardEdit {
    Vocabulary(VocabularyEdit),
    Speech(SentenceEdit),
    Simple(SimpleEdit),
    Grammar(GrammarEdit),
}

impl CardEdit {
    /// Refuses a card that does not meet the rule its kind has for approval,
    /// telling what it still needs.
    pub fn check_approval(&self) -> Result<(), &'static str> {
        match self {
            Self::Vocabulary(edit) => edit
                .examples
                .iter()
                .any(|example| example.is_selected && has_favourite(&example.pictures))
                .then_some(())
                .ok_or("The chosen example needs a favourite picture"),
            Self::Speech(edit) => has_favourite(&edit.pictures)
                .then_some(())
                .ok_or("The sentence needs a favourite picture"),
            Self::Grammar(edit) => {
                let (_, gaps) = blank_gaps(&edit.de);
                (!gaps.is_empty())
                    .then_some(())
                    .ok_or("The sentence needs a gap")
            }
            // Its front and back were checked when the edit was read.
            Self::Simple(_) => Ok(()),
        }
    }
}

/// Whether the learner marked one of the pictures as a favourite.
fn has_favourite(pictures: &[PictureEdit]) -> bool {
    pictures.iter().any(|picture| picture.is_favorite)
}

/// A vocabulary card as the learner saves it from the Edit Card page: its
/// word, translations, word type, gender, forms and examples, the examples in
/// the stored order. Blank translations are left out.
#[derive(Deserialize)]
#[serde(try_from = "VocabularyEditInput")]
pub struct VocabularyEdit {
    /// The German word, never blank.
    word: String,
    word_type: Option<WordType>,
    gender: Option<Gender>,
    forms: Vec<String>,
    translation: Translations,
    examples: Vec<ExampleEdit>,
}

/// An example as saved: its sentence, translations, whether the card shows it
/// while studying, and its pictures.
struct ExampleEdit {
    de: String,
    translation: Translations,
    is_selected: bool,
    pictures: Vec<PictureEdit>,
}

/// A picture of an example as saved: which one it is, whether the learner
/// marked it as a favourite, and the name of the model that made it. A picture
/// the example does not have yet is stored just as it is sent.
#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct PictureEdit {
    id: Uuid,
    is_favorite: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    model: Option<String>,
}

/// A sentence card's sentence as the learner saves it: the German sentence as
/// typed, its Hungarian and English translations, blank ones left out, and its
/// pictures.
#[derive(Deserialize)]
#[serde(try_from = "SentenceEditInput")]
pub struct SentenceEdit {
    /// The German sentence, never blank.
    de: String,
    /// Never holds a Swiss German translation: the page does not show one.
    translation: Translations,
    pictures: Vec<PictureEdit>,
}

/// A grammar card as the learner saves it: the German sentence as typed, its
/// gaps in square brackets, its Hungarian translation unless blank, and its
/// hint trimmed, a blank one left out.
#[derive(Deserialize)]
#[serde(try_from = "GrammarEditInput")]
pub struct GrammarEdit {
    /// The German sentence, never blank.
    de: String,
    /// Only ever a Hungarian translation: the page shows no other.
    translation: Translations,
    hint: Option<String>,
}

/// A simple card as the learner saves it: its front and back in Markdown as
/// typed, and its topic and category trimmed, blank ones left out.
#[derive(Deserialize)]
#[serde(try_from = "SimpleEditInput")]
pub struct SimpleEdit {
    /// Never blank.
    front_text: String,
    /// Never blank.
    back_text: String,
    topic: Option<String>,
    category: Option<String>,
}

/// What the Edit Card page sends for a vocabulary card, and nothing else.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct VocabularyEditInput {
    word: String,
    word_type: Option<WordType>,
    gender: Option<Gender>,
    forms: Vec<String>,
    translation: TranslationsInput,
    examples: Vec<ExampleEditInput>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct ExampleEditInput {
    de: String,
    translation: TranslationsInput,
    is_selected: bool,
    pictures: Vec<PictureEdit>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct TranslationsInput {
    hu: Option<String>,
    en: Option<String>,
    ch: Option<String>,
}

/// What the Edit Card page sends for a sentence card, and nothing else.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct SentenceEditInput {
    de: String,
    translation: SentenceTranslationsInput,
    pictures: Vec<PictureEdit>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct SentenceTranslationsInput {
    hu: Option<String>,
    en: Option<String>,
}

/// What the Edit Card page sends for a grammar card, and nothing else.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct GrammarEditInput {
    de: String,
    translation: HungarianTranslationInput,
    hint: Option<String>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct HungarianTranslationInput {
    hu: Option<String>,
}

/// What the Edit Card page sends for a simple card, and nothing else.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct SimpleEditInput {
    front_text: String,
    back_text: String,
    topic: Option<String>,
    category: Option<String>,
}

/// The text, or none when it is blank.
fn given(text: Option<String>) -> Option<String> {
    text.filter(|text| !text.trim().is_empty())
}

/// The text without spaces at its start and end, or none when it is blank.
fn trimmed(text: Option<String>) -> Option<String> {
    given(text).map(|text| text.trim().to_owned())
}

impl From<TranslationsInput> for Translations {
    fn from(input: TranslationsInput) -> Self {
        Self {
            hu: given(input.hu),
            en: given(input.en),
            ch: given(input.ch),
        }
    }
}

impl TryFrom<VocabularyEditInput> for VocabularyEdit {
    type Error = &'static str;

    fn try_from(input: VocabularyEditInput) -> Result<Self, Self::Error> {
        let VocabularyEditInput {
            word,
            word_type,
            gender,
            forms,
            translation,
            examples,
        } = input;
        if word.trim().is_empty() {
            return Err("a vocabulary card needs a word");
        }
        if examples
            .iter()
            .filter(|example| example.is_selected)
            .count()
            > 1
        {
            return Err("a card shows at most one example while studying");
        }
        Ok(Self {
            word,
            word_type,
            gender,
            forms,
            translation: translation.into(),
            examples: examples
                .into_iter()
                .map(|example| ExampleEdit {
                    de: example.de,
                    translation: example.translation.into(),
                    is_selected: example.is_selected,
                    pictures: example.pictures,
                })
                .collect(),
        })
    }
}

impl TryFrom<SentenceEditInput> for SentenceEdit {
    type Error = &'static str;

    fn try_from(
        SentenceEditInput {
            de,
            translation,
            pictures,
        }: SentenceEditInput,
    ) -> Result<Self, Self::Error> {
        if de.trim().is_empty() {
            return Err("a sentence card needs a German sentence");
        }
        Ok(Self {
            de,
            translation: Translations {
                hu: given(translation.hu),
                en: given(translation.en),
                ch: None,
            },
            pictures,
        })
    }
}

impl TryFrom<GrammarEditInput> for GrammarEdit {
    type Error = &'static str;

    fn try_from(
        GrammarEditInput {
            de,
            translation,
            hint,
        }: GrammarEditInput,
    ) -> Result<Self, Self::Error> {
        if de.trim().is_empty() {
            return Err("a grammar card needs a German sentence");
        }
        Ok(Self {
            de,
            translation: Translations {
                hu: given(translation.hu),
                ..Translations::default()
            },
            hint: trimmed(hint),
        })
    }
}

impl TryFrom<SimpleEditInput> for SimpleEdit {
    type Error = &'static str;

    fn try_from(
        SimpleEditInput {
            front_text,
            back_text,
            topic,
            category,
        }: SimpleEditInput,
    ) -> Result<Self, Self::Error> {
        if front_text.trim().is_empty() || back_text.trim().is_empty() {
            return Err("a simple card needs a front and a back");
        }
        Ok(Self {
            front_text,
            back_text,
            topic: trimmed(topic),
            category: trimmed(category),
        })
    }
}

/// Why an edit cannot be applied to a stored card.
#[derive(Debug, PartialEq, thiserror::Error)]
pub enum EditError {
    /// The edit is for another kind of card than the stored one.
    #[error("a {edited} edit cannot change a {stored} card")]
    OtherKind {
        stored: String,
        edited: &'static str,
    },
    /// The page shows the card's examples, so an edit has exactly as many.
    #[error("the card has {stored} examples, the edit {edited}")]
    ExampleCount { stored: usize, edited: usize },
    #[error("stored card content is not an object with a list of example objects")]
    Unreadable,
}

/// The stored content `stored` of a card of type `card_type` with `edit`
/// applied. An edit of another kind of card is refused.
pub fn apply_edit(
    card_type: &str,
    stored: serde_json::Value,
    edit: &CardEdit,
) -> Result<serde_json::Value, EditError> {
    let edited = match edit {
        CardEdit::Vocabulary(_) => CardType::Vocabulary,
        CardEdit::Speech(_) => CardType::Speech,
        CardEdit::Simple(_) => CardType::Simple,
        CardEdit::Grammar(_) => CardType::Grammar,
    };
    if card_type != edited.as_str() {
        return Err(EditError::OtherKind {
            stored: card_type.to_owned(),
            edited: edited.as_str(),
        });
    }
    match edit {
        CardEdit::Vocabulary(edit) => apply_vocabulary_edit(stored, edit),
        CardEdit::Speech(edit) => apply_sentence_edit(stored, edit),
        CardEdit::Simple(edit) => apply_simple_edit(stored, edit),
        CardEdit::Grammar(edit) => apply_grammar_edit(stored, edit),
    }
}

/// The stored vocabulary content `stored` with `edit` applied: the word,
/// word type, gender, forms and translations replaced, and each example's
/// sentence set as [`set_german_sentence`] does, its translations and choice
/// replaced and its pictures merged as [`merge_pictures`] does, while it keeps
/// every other key it has. Any other key of the card stays too.
fn apply_vocabulary_edit(
    stored: serde_json::Value,
    edit: &VocabularyEdit,
) -> Result<serde_json::Value, EditError> {
    use serde_json::{Value, json};

    let Value::Object(mut data) = stored else {
        return Err(EditError::Unreadable);
    };
    let stored_examples = match data.remove("examples") {
        None => Vec::new(),
        Some(Value::Array(examples)) => examples,
        Some(_) => return Err(EditError::Unreadable),
    };
    if stored_examples.len() != edit.examples.len() {
        return Err(EditError::ExampleCount {
            stored: stored_examples.len(),
            edited: edit.examples.len(),
        });
    }
    let examples = stored_examples
        .into_iter()
        .zip(&edit.examples)
        .map(|(stored, edited)| {
            let Value::Object(mut example) = stored else {
                return Err(EditError::Unreadable);
            };
            set_german_sentence(&mut example, &edited.de);
            example.insert("translation".into(), json!(edited.translation));
            example.insert("isSelected".into(), json!(edited.is_selected));
            merge_pictures(&mut example, &edited.pictures)?;
            Ok(Value::Object(example))
        })
        .collect::<Result<Vec<_>, _>>()?;

    data.insert("word".into(), json!(edit.word));
    match &edit.word_type {
        Some(word_type) => data.insert("wordType".into(), json!(word_type)),
        None => data.remove("wordType"),
    };
    match &edit.gender {
        Some(gender) => data.insert("gender".into(), json!(gender)),
        None => data.remove("gender"),
    };
    data.insert("forms".into(), json!(edit.forms));
    data.insert("translation".into(), json!(edit.translation));
    data.insert("examples".into(), Value::Array(examples));
    Ok(Value::Object(data))
}

/// The stored sentence card content `stored` with `edit` applied to the
/// sentence it shows, as [`edit_shown_sentence`] does; any other key of the
/// card stays.
fn apply_sentence_edit(
    stored: serde_json::Value,
    edit: &SentenceEdit,
) -> Result<serde_json::Value, EditError> {
    let serde_json::Value::Object(mut data) = stored else {
        return Err(EditError::Unreadable);
    };
    edit_shown_sentence(&mut data, &edit.de, &edit.translation, &edit.pictures)?;
    Ok(serde_json::Value::Object(data))
}

/// The stored grammar card content `stored` with `edit` applied: the sentence
/// it shows edited as [`edit_shown_sentence`] does, and the hint set, or
/// removed when the edit has none. The grammar topic and any other key of the
/// card stay.
fn apply_grammar_edit(
    stored: serde_json::Value,
    edit: &GrammarEdit,
) -> Result<serde_json::Value, EditError> {
    use serde_json::{Value, json};

    let Value::Object(mut data) = stored else {
        return Err(EditError::Unreadable);
    };
    edit_shown_sentence(&mut data, &edit.de, &edit.translation, &[])?;
    match &edit.hint {
        Some(hint) => data.insert("hint".into(), json!(hint)),
        None => data.remove("hint"),
    };
    Ok(Value::Object(data))
}

/// Edits, in a card's stored content `data`, the sentence it shows (the first
/// chosen example, else the first): its German sentence set to `de` as
/// [`set_german_sentence`] does and its translations replaced by
/// `translation`, so any other goes, and made the chosen one, its `pictures`
/// merged as [`merge_pictures`] does, keeping every other key. The card holds
/// one sentence, so the other examples go.
fn edit_shown_sentence(
    data: &mut serde_json::Map<String, serde_json::Value>,
    de: &str,
    translation: &Translations,
    pictures: &[PictureEdit],
) -> Result<(), EditError> {
    use serde_json::{Value, json};

    let Some(Value::Array(mut examples)) = data.remove("examples") else {
        return Err(EditError::Unreadable);
    };
    let shown = examples
        .iter()
        .position(|example| example.get("isSelected") == Some(&Value::Bool(true)))
        .unwrap_or(0);
    if shown >= examples.len() {
        return Err(EditError::Unreadable);
    }
    let Value::Object(mut example) = examples.swap_remove(shown) else {
        return Err(EditError::Unreadable);
    };
    set_german_sentence(&mut example, de);
    example.insert("translation".into(), json!(translation));
    example.insert("isSelected".into(), json!(true));
    merge_pictures(&mut example, pictures)?;
    data.insert("examples".into(), json!([example]));
    Ok(())
}

/// Sets the German sentence of a stored `example` to `de`. The speaker gender
/// noted for it goes when that changes the sentence: it told who says the
/// earlier one.
fn set_german_sentence(example: &mut serde_json::Map<String, serde_json::Value>, de: &str) {
    if example.get("de").and_then(serde_json::Value::as_str) != Some(de) {
        example.remove("speakerGender");
    }
    example.insert("de".into(), de.into());
}

/// Merges the `edited` pictures into those of a stored `example`: a picture it
/// has stays in its place with every key and takes the edit's mark, and one the
/// edit does not name stays as it is, so a page that does not know of a picture
/// added meanwhile never removes it. A new one goes before the first picture
/// named after it that the example has, else at the end: it can be ready, and
/// saved, only after pictures that come later in the order of the models.
fn merge_pictures(
    example: &mut serde_json::Map<String, serde_json::Value>,
    edited: &[PictureEdit],
) -> Result<(), EditError> {
    use serde_json::{Value, json};

    if edited.is_empty() {
        return Ok(());
    }
    let images = example
        .entry("images")
        .or_insert_with(|| json!([]))
        .as_array_mut()
        .ok_or(EditError::Unreadable)?;
    for (index, picture) in edited.iter().enumerate() {
        match position_of(images, picture.id) {
            Some(position) => {
                let image = &mut images[position];
                // A picture stored without a mark is not a favourite.
                let marked = image.get("isFavorite") == Some(&Value::Bool(true));
                if marked != picture.is_favorite {
                    image["isFavorite"] = json!(picture.is_favorite);
                }
            }
            None => {
                let position = edited[index + 1..]
                    .iter()
                    .find_map(|later| position_of(images, later.id))
                    .unwrap_or(images.len());
                images.insert(position, json!(picture));
            }
        }
    }
    Ok(())
}

/// Where the picture `id` is among the stored `images`, if it is there.
fn position_of(images: &[serde_json::Value], id: Uuid) -> Option<usize> {
    images.iter().position(|image| {
        let stored = image.get("id").and_then(serde_json::Value::as_str);
        stored.and_then(|stored| Uuid::parse_str(stored).ok()) == Some(id)
    })
}

/// The stored simple card content `stored` with `edit` applied: front and
/// back replaced, topic and category set, or removed when the edit has none,
/// and every other key kept.
fn apply_simple_edit(
    stored: serde_json::Value,
    edit: &SimpleEdit,
) -> Result<serde_json::Value, EditError> {
    use serde_json::{Value, json};

    let Value::Object(mut data) = stored else {
        return Err(EditError::Unreadable);
    };
    data.insert("frontText".into(), json!(edit.front_text));
    data.insert("backText".into(), json!(edit.back_text));
    for (key, value) in [("topic", &edit.topic), ("category", &edit.category)] {
        match value {
            Some(value) => data.insert(key.into(), json!(value)),
            None => data.remove(key),
        };
    }
    Ok(Value::Object(data))
}

#[cfg(test)]
mod tests {
    use serde_json::{Value, json};

    use super::*;

    fn edit(body: Value) -> CardEdit {
        serde_json::from_value(body).expect("a valid edit")
    }

    /// An edit of a card with the given examples, everything else fixed.
    fn edit_with_examples(examples: Value) -> CardEdit {
        edit(json!({
            "type": "VOCABULARY",
            "word": "abfahren",
            "wordType": "VERB",
            "forms": ["fährt ab"],
            "translation": { "hu": "elindulni" },
            "examples": examples,
        }))
    }

    #[test]
    fn applies_edits_to_stored_content() {
        let cases = [
            (
                "keeps each example's pictures and unknown keys",
                json!({
                    "word": "abfahren",
                    "forms": [],
                    "translation": { "hu": "elhagyni" },
                    "examples": [
                        { "de": "Wir fahren ab.", "translation": {}, "images": [{ "id": "p1", "isFavorite": true }], "note": 1 },
                        { "de": "Fährt er ab?", "translation": {}, "isSelected": true, "images": [{ "id": "p2" }] },
                    ],
                }),
                edit_with_examples(json!([
                    { "de": "Wir fahren um eins ab.", "translation": { "hu": "Egykor indulunk." }, "isSelected": false, "pictures": [] },
                    { "de": "Fährt er ab?", "translation": {}, "isSelected": true, "pictures": [] },
                ])),
                Ok(json!({
                    "word": "abfahren",
                    "wordType": "VERB",
                    "forms": ["fährt ab"],
                    "translation": { "hu": "elindulni" },
                    "examples": [
                        { "de": "Wir fahren um eins ab.", "translation": { "hu": "Egykor indulunk." }, "isSelected": false, "images": [{ "id": "p1", "isFavorite": true }], "note": 1 },
                        { "de": "Fährt er ab?", "translation": {}, "isSelected": true, "images": [{ "id": "p2" }] },
                    ],
                })),
            ),
            (
                "moves the chosen example and keeps the card's other keys",
                json!({
                    "word": "abfahren",
                    "gender": "NEUTER",
                    "flaggedReason": "typo",
                    "examples": [
                        { "de": "A", "isSelected": true },
                        { "de": "B" },
                    ],
                }),
                edit(json!({
                    "type": "VOCABULARY",
                    "word": "abfahren",
                    "gender": "NEUTER",
                    "forms": [],
                    "translation": {},
                    "examples": [
                        { "de": "A", "translation": {}, "isSelected": false, "pictures": [] },
                        { "de": "B", "translation": {}, "isSelected": true, "pictures": [] },
                    ],
                })),
                Ok(json!({
                    "word": "abfahren",
                    "gender": "NEUTER",
                    "flaggedReason": "typo",
                    "forms": [],
                    "translation": {},
                    "examples": [
                        { "de": "A", "translation": {}, "isSelected": false },
                        { "de": "B", "translation": {}, "isSelected": true },
                    ],
                })),
            ),
            (
                "drops blank translations and a cleared word type",
                json!({
                    "word": "lernen",
                    "wordType": "VERB",
                    "translation": { "hu": "tanulni", "en": "to learn" },
                    "examples": [{ "de": "Ich lerne.", "translation": { "hu": "Tanulok." } }],
                }),
                edit(json!({
                    "type": "VOCABULARY",
                    "word": "lernen",
                    "forms": [],
                    "translation": { "hu": "tanulni", "en": "  ", "ch": "" },
                    "examples": [{ "de": "Ich lerne.", "translation": { "hu": "" }, "isSelected": false, "pictures": [] }],
                })),
                Ok(json!({
                    "word": "lernen",
                    "forms": [],
                    "translation": { "hu": "tanulni" },
                    "examples": [{ "de": "Ich lerne.", "translation": {}, "isSelected": false }],
                })),
            ),
            (
                "keeps the speaker genders of unchanged German sentences",
                json!({ "word": "Mutter", "examples": [
                    { "de": "Ich bin Mutter.", "speakerGender": "FEMALE", "isSelected": true },
                    { "de": "Ich bin Vater.", "speakerGender": "MALE" },
                ] }),
                edit_with_examples(json!([
                    { "de": "Ich bin Mutter.", "translation": { "hu": "Én anya vagyok." }, "isSelected": false, "pictures": [] },
                    { "de": "Ich bin Vater.", "translation": {}, "isSelected": true, "pictures": [] },
                ])),
                Ok(json!({
                    "word": "abfahren",
                    "wordType": "VERB",
                    "forms": ["fährt ab"],
                    "translation": { "hu": "elindulni" },
                    "examples": [
                        { "de": "Ich bin Mutter.", "translation": { "hu": "Én anya vagyok." }, "speakerGender": "FEMALE", "isSelected": false },
                        { "de": "Ich bin Vater.", "translation": {}, "speakerGender": "MALE", "isSelected": true },
                    ],
                })),
            ),
            (
                "drops only the speaker gender of a changed German sentence",
                json!({ "word": "Mutter", "examples": [
                    { "de": "Ich bin Mutter.", "speakerGender": "FEMALE", "isSelected": true },
                    { "de": "Ich bin Vater.", "speakerGender": "MALE" },
                ] }),
                edit_with_examples(json!([
                    { "de": "Ich gehe einkaufen.", "translation": {}, "isSelected": true, "pictures": [] },
                    { "de": "Ich bin Vater.", "translation": {}, "isSelected": false, "pictures": [] },
                ])),
                Ok(json!({
                    "word": "abfahren",
                    "wordType": "VERB",
                    "forms": ["fährt ab"],
                    "translation": { "hu": "elindulni" },
                    "examples": [
                        { "de": "Ich gehe einkaufen.", "translation": {}, "isSelected": true },
                        { "de": "Ich bin Vater.", "translation": {}, "speakerGender": "MALE", "isSelected": false },
                    ],
                })),
            ),
            (
                "refuses an edit with fewer examples than stored",
                json!({ "word": "lernen", "examples": [{ "de": "A" }, { "de": "B" }] }),
                edit_with_examples(
                    json!([{ "de": "A", "translation": {}, "isSelected": false, "pictures": [] }]),
                ),
                Err(EditError::ExampleCount {
                    stored: 2,
                    edited: 1,
                }),
            ),
            (
                "refuses content that is not an object",
                json!("lernen"),
                edit_with_examples(json!([])),
                Err(EditError::Unreadable),
            ),
        ];
        for (name, stored, edit, expected) in cases {
            assert_eq!(apply_edit("VOCABULARY", stored, &edit), expected, "{name}");
        }
    }

    #[test]
    fn merges_edited_pictures_into_the_stored_ones() {
        const GREEN: &str = "3d4e5f60-7182-4a93-8b4c-5d6e7f809102";
        const YELLOW: &str = "8a9b0c1d-2e3f-4a5b-8c6d-7e8f9a0b1c2d";
        const RED: &str = "2b3c4d5e-6f70-4a81-9b2c-3d4e5f607182";
        const BLUE: &str = "5c6d7e8f-9a0b-4c1d-8e2f-3a4b5c6d7e8f";
        let cases = [
            (
                "changes the marks, keeping the order and every other key",
                json!([
                    { "id": GREEN, "isFavorite": true, "model": "GPT Image 1", "note": 1 },
                    { "id": YELLOW },
                ]),
                json!([{ "id": YELLOW, "isFavorite": true }, { "id": GREEN, "isFavorite": false }]),
                json!([
                    { "id": GREEN, "isFavorite": false, "model": "GPT Image 1", "note": 1 },
                    { "id": YELLOW, "isFavorite": true },
                ]),
            ),
            (
                "leaves a picture stored without a mark as it is while it is not marked",
                json!([{ "id": GREEN }]),
                json!([{ "id": GREEN, "isFavorite": false }]),
                json!([{ "id": GREEN }]),
            ),
            (
                "keeps the stored model",
                json!([{ "id": GREEN, "isFavorite": false, "model": "GPT Image 1" }]),
                json!([{ "id": GREEN, "isFavorite": false, "model": "Gemini 3 Pro" }]),
                json!([{ "id": GREEN, "isFavorite": false, "model": "GPT Image 1" }]),
            ),
            (
                "keeps a picture the edit does not name and adds new ones at the end",
                json!([{ "id": GREEN, "isFavorite": true }]),
                json!([
                    { "id": YELLOW, "isFavorite": false, "model": "GPT Image 2.6 Flare" },
                    { "id": RED, "isFavorite": true },
                ]),
                json!([
                    { "id": GREEN, "isFavorite": true },
                    { "id": YELLOW, "isFavorite": false, "model": "GPT Image 2.6 Flare" },
                    { "id": RED, "isFavorite": true },
                ]),
            ),
            (
                "adds a new picture before the stored one the edit names after it",
                json!([{ "id": GREEN, "isFavorite": false }, { "id": YELLOW, "isFavorite": true }]),
                json!([
                    { "id": GREEN, "isFavorite": false },
                    { "id": RED, "isFavorite": false },
                    { "id": BLUE, "isFavorite": false },
                    { "id": YELLOW, "isFavorite": true },
                ]),
                json!([
                    { "id": GREEN, "isFavorite": false },
                    { "id": RED, "isFavorite": false },
                    { "id": BLUE, "isFavorite": false },
                    { "id": YELLOW, "isFavorite": true },
                ]),
            ),
            (
                "adds the first pictures",
                Value::Null,
                json!([{ "id": RED, "isFavorite": false }]),
                json!([{ "id": RED, "isFavorite": false }]),
            ),
        ];
        for (name, stored, pictures, expected) in cases {
            let mut example = json!({ "de": "Guten Abend!", "isSelected": true });
            if !stored.is_null() {
                example["images"] = stored;
            }
            let stored = json!({ "word": "Abend", "examples": [example] });
            let sentence = edit(json!({
                "type": "SPEECH", "de": "Guten Abend!", "translation": {}, "pictures": pictures,
            }));
            let vocabulary = edit_with_examples(json!([
                { "de": "Guten Abend!", "translation": {}, "isSelected": true, "pictures": pictures },
            ]));
            for (card_type, edit) in [("SPEECH", sentence), ("VOCABULARY", vocabulary)] {
                let saved = apply_edit(card_type, stored.clone(), &edit).expect("a saved card");
                assert_eq!(
                    saved["examples"][0]["images"], expected,
                    "{name} ({card_type})"
                );
            }
        }
    }

    #[test]
    fn shows_a_sentence_cards_sentence() {
        let sentence = |data: Value| {
            ContentDetails::new(CardType::Speech, data)
                .map(|content| {
                    serde_json::to_value(content).expect("serializable")["sentence"].clone()
                })
                .map_err(|error| error.to_string())
        };
        let cases = [
            (
                "the first chosen example, every picture, no Swiss German",
                json!({ "examples": [
                    { "de": "A", "translation": { "hu": "a" } },
                    { "de": "B", "translation": { "hu": "b", "en": "b", "ch": "b" }, "isSelected": true,
                      "images": [{ "id": "p1", "isFavorite": true, "model": "GPT Image 1" }, { "id": "p2" }] },
                    { "de": "C", "isSelected": true },
                ] }),
                Ok(
                    json!({ "de": "B", "translation": { "hu": "b", "en": "b" }, "pictures": [
                        { "id": "p1", "isFavorite": true, "model": "GPT Image 1" },
                        { "id": "p2", "isFavorite": false },
                    ] }),
                ),
            ),
            (
                "the first example when none is chosen",
                json!({ "examples": [{ "de": "A" }, { "de": "B" }] }),
                Ok(json!({ "de": "A", "translation": {}, "pictures": [] })),
            ),
            (
                "no example is unreadable",
                json!({ "examples": [] }),
                Err(ContentError::NoSentence.to_string()),
            ),
        ];
        for (name, data, expected) in cases {
            assert_eq!(sentence(data), expected, "{name}");
        }
    }

    #[test]
    fn shows_a_grammar_cards_sentence_and_hint() {
        let details = |data: Value| {
            ContentDetails::new(CardType::Grammar, data)
                .map(|content| serde_json::to_value(content).expect("serializable"))
                .map_err(|error| error.to_string())
        };
        let cases = [
            (
                "the first chosen sentence, only its Hungarian translation, and the hint",
                json!({
                    "grammarTopic": "Präsens",
                    "hint": "sein",
                    "examples": [
                        { "de": "Ich [bin] da.", "translation": { "hu": "Itt vagyok." } },
                        { "de": "Heute [bin] ich müde.", "translation": { "hu": "Ma fáradt vagyok.", "en": "I am tired.", "ch": "Hüt bin i müed." }, "isSelected": true },
                        { "de": "Du [bist] müde.", "isSelected": true },
                    ],
                }),
                Ok(json!({
                    "type": "GRAMMAR",
                    "sentence": { "de": "Heute [bin] ich müde.", "translation": { "hu": "Ma fáradt vagyok." } },
                    "hint": "sein",
                })),
            ),
            (
                "the first sentence when none is chosen, without a hint or translation",
                json!({ "examples": [{ "de": "Der Hund läuft durch den [Park]." }, { "de": "B" }] }),
                Ok(json!({
                    "type": "GRAMMAR",
                    "sentence": { "de": "Der Hund läuft durch den [Park].", "translation": {} },
                })),
            ),
            (
                "no sentence is unreadable",
                json!({ "examples": [], "hint": "sein" }),
                Err(ContentError::NoSentence.to_string()),
            ),
            (
                "no list of sentences is unreadable",
                json!({ "hint": "sein" }),
                Err(ContentError::NoSentence.to_string()),
            ),
        ];
        for (name, data, expected) in cases {
            assert_eq!(details(data), expected, "{name}");
        }
    }

    #[test]
    fn applies_sentence_edits_to_stored_content() {
        let sentence_edit = |de: &str, translation: Value| {
            edit(json!({ "type": "SPEECH", "de": de, "translation": translation, "pictures": [] }))
        };
        let cases = [
            (
                "replaces the translations, keeps pictures and unknown keys, drops Swiss German",
                json!({
                    "audio": "a1",
                    "examples": [{
                        "de": "Ich fahre mit dem Bus.",
                        "translation": { "hu": "Busszal megyek.", "en": "I take the bus.", "ch": "Ich fahr mit em Bus." },
                        "isSelected": true,
                        "images": [{ "id": "p1", "isFavorite": true }],
                        "note": 1,
                    }],
                }),
                sentence_edit(
                    "Ich fahre mit dem Bus.",
                    json!({ "hu": "Busszal utazom.", "en": "I ride the bus." }),
                ),
                Ok(json!({
                    "audio": "a1",
                    "examples": [{
                        "de": "Ich fahre mit dem Bus.",
                        "translation": { "hu": "Busszal utazom.", "en": "I ride the bus." },
                        "isSelected": true,
                        "images": [{ "id": "p1", "isFavorite": true }],
                        "note": 1,
                    }],
                })),
            ),
            (
                "makes an unchosen sentence the chosen one and leaves out blank translations",
                json!({ "examples": [{ "de": "Guten Abend!", "translation": { "hu": "Jó estét!" }, "isSelected": false }] }),
                sentence_edit("Guten Abend!", json!({ "hu": "Jó estét!", "en": " " })),
                Ok(
                    json!({ "examples": [{ "de": "Guten Abend!", "translation": { "hu": "Jó estét!" }, "isSelected": true }] }),
                ),
            ),
            (
                "edits the first chosen sentence and drops the others",
                json!({ "examples": [
                    { "de": "A", "translation": {} },
                    { "de": "B", "translation": {}, "isSelected": true, "images": [{ "id": "p2" }] },
                    { "de": "C", "translation": {}, "isSelected": true },
                ] }),
                sentence_edit("B", json!({ "hu": "b" })),
                Ok(json!({ "examples": [
                    { "de": "B", "translation": { "hu": "b" }, "isSelected": true, "images": [{ "id": "p2" }] },
                ] })),
            ),
            (
                "edits the first sentence when none is chosen",
                json!({ "examples": [{ "de": "A" }, { "de": "B" }] }),
                sentence_edit("A", json!({})),
                Ok(json!({ "examples": [{ "de": "A", "translation": {}, "isSelected": true }] })),
            ),
            (
                "keeps the speaker gender of an unchanged German sentence",
                json!({ "examples": [{ "de": "Ich fahre mit dem Bus.", "speakerGender": "FEMALE", "isSelected": true }] }),
                sentence_edit("Ich fahre mit dem Bus.", json!({ "hu": "Busszal utazom." })),
                Ok(json!({ "examples": [{
                    "de": "Ich fahre mit dem Bus.",
                    "translation": { "hu": "Busszal utazom." },
                    "speakerGender": "FEMALE",
                    "isSelected": true,
                }] })),
            ),
            (
                "drops the speaker gender of a changed German sentence",
                json!({ "examples": [{ "de": "Ich fahre mit dem Bus.", "speakerGender": "FEMALE", "isSelected": true }] }),
                sentence_edit(
                    "Ich fahre mit der Bahn.",
                    json!({ "hu": "Busszal megyek." }),
                ),
                Ok(json!({ "examples": [{
                    "de": "Ich fahre mit der Bahn.",
                    "translation": { "hu": "Busszal megyek." },
                    "isSelected": true,
                }] })),
            ),
            (
                "refuses a card without a sentence",
                json!({ "examples": [] }),
                sentence_edit("A", json!({})),
                Err(EditError::Unreadable),
            ),
        ];
        for (name, stored, edit, expected) in cases {
            assert_eq!(apply_edit("SPEECH", stored, &edit), expected, "{name}");
        }
    }

    #[test]
    fn applies_grammar_edits_to_stored_content() {
        let grammar_edit = |de: &str, hu: Option<&str>, hint: Option<&str>| {
            edit(json!({ "type": "GRAMMAR", "de": de, "translation": { "hu": hu }, "hint": hint }))
        };
        let cases = [
            (
                "saves the gaps and translation, keeps the topic and unknown keys",
                json!({
                    "grammarTopic": "Präsens",
                    "audio": "a1",
                    "examples": [{
                        "de": "Das Kind spielt im Garten.",
                        "translation": { "hu": "A gyerek a kertben játszik." },
                        "isSelected": true,
                        "note": 1,
                    }],
                }),
                grammar_edit(
                    "Das Kind [spielt] im Garten.",
                    Some("A gyerek éppen a kertben játszik."),
                    None,
                ),
                Ok(json!({
                    "grammarTopic": "Präsens",
                    "audio": "a1",
                    "examples": [{
                        "de": "Das Kind [spielt] im Garten.",
                        "translation": { "hu": "A gyerek éppen a kertben játszik." },
                        "isSelected": true,
                        "note": 1,
                    }],
                })),
            ),
            (
                "makes an unchosen sentence the chosen one",
                json!({ "examples": [{ "de": "Wir [lernen] Deutsch.", "translation": { "hu": "Németül tanulunk." }, "isSelected": false }] }),
                grammar_edit("Wir [lernen] Deutsch.", Some("Németül tanulunk."), None),
                Ok(
                    json!({ "examples": [{ "de": "Wir [lernen] Deutsch.", "translation": { "hu": "Németül tanulunk." }, "isSelected": true }] }),
                ),
            ),
            (
                "edits the first chosen sentence, dropping the others and other translations",
                json!({ "examples": [
                    { "de": "A", "translation": { "hu": "a" } },
                    { "de": "B", "translation": { "hu": "b", "en": "b", "ch": "b" }, "isSelected": true },
                    { "de": "C", "isSelected": true },
                ] }),
                grammar_edit("[B]", Some("b"), None),
                Ok(
                    json!({ "examples": [{ "de": "[B]", "translation": { "hu": "b" }, "isSelected": true }] }),
                ),
            ),
            (
                "leaves out a blank translation",
                json!({ "examples": [{ "de": "Ich [gehe].", "translation": { "hu": "Megyek." } }] }),
                grammar_edit("Ich [gehe].", Some("  "), None),
                Ok(
                    json!({ "examples": [{ "de": "Ich [gehe].", "translation": {}, "isSelected": true }] }),
                ),
            ),
            (
                "sets a trimmed hint",
                json!({ "hint": "sein", "examples": [{ "de": "Heute [bin] ich müde.", "isSelected": true }] }),
                grammar_edit("Heute [bin] ich müde.", None, Some("  sein / haben  ")),
                Ok(json!({
                    "hint": "sein / haben",
                    "examples": [{ "de": "Heute [bin] ich müde.", "translation": {}, "isSelected": true }],
                })),
            ),
            (
                "adds a hint to a card without one",
                json!({ "examples": [{ "de": "Der Hund läuft durch den [Park].", "isSelected": true }] }),
                grammar_edit("Der Hund läuft durch den [Park].", None, Some("der Park")),
                Ok(json!({
                    "hint": "der Park",
                    "examples": [{ "de": "Der Hund läuft durch den [Park].", "translation": {}, "isSelected": true }],
                })),
            ),
            (
                "removes a blank hint",
                json!({ "hint": "sein", "examples": [{ "de": "Heute [bin] ich müde.", "isSelected": true }] }),
                grammar_edit("Heute [bin] ich müde.", None, Some("   ")),
                Ok(
                    json!({ "examples": [{ "de": "Heute [bin] ich müde.", "translation": {}, "isSelected": true }] }),
                ),
            ),
            (
                "keeps the speaker gender of an unchanged German sentence",
                json!({ "examples": [{ "de": "Heute [bin] ich müde.", "speakerGender": "MALE", "isSelected": true }] }),
                grammar_edit("Heute [bin] ich müde.", None, Some("sein / der")),
                Ok(json!({
                    "hint": "sein / der",
                    "examples": [{ "de": "Heute [bin] ich müde.", "translation": {}, "speakerGender": "MALE", "isSelected": true }],
                })),
            ),
            (
                "drops the speaker gender when a gap is added",
                json!({ "examples": [{ "de": "Heute [bin] ich müde.", "speakerGender": "MALE", "isSelected": true }] }),
                grammar_edit("Heute [bin] ich [müde].", None, None),
                Ok(
                    json!({ "examples": [{ "de": "Heute [bin] ich [müde].", "translation": {}, "isSelected": true }] }),
                ),
            ),
            (
                "refuses a card without a sentence",
                json!({ "examples": [], "hint": "sein" }),
                grammar_edit("A", None, None),
                Err(EditError::Unreadable),
            ),
            (
                "refuses content that is not an object",
                json!(["Ich [gehe]."]),
                grammar_edit("Ich [gehe].", None, None),
                Err(EditError::Unreadable),
            ),
        ];
        for (name, stored, edit, expected) in cases {
            assert_eq!(apply_edit("GRAMMAR", stored, &edit), expected, "{name}");
        }
    }

    #[test]
    fn applies_simple_edits_to_stored_content() {
        let simple_edit = |fields: Value| {
            let mut body =
                json!({ "type": "SIMPLE", "frontText": "What is a Pod?", "backText": "A unit." });
            body.as_object_mut()
                .expect("an object")
                .extend(fields.as_object().expect("an object").clone());
            edit(body)
        };
        let cases = [
            (
                "replaces front, back, topic and category and keeps unknown keys",
                json!({ "frontText": "Pod?", "backText": "Unit.", "topic": "Pods", "category": "Workloads", "audio": "a1" }),
                simple_edit(json!({
                    "frontText": "What is a **Pod**?",
                    "backText": " A Pod:\n\n- holds containers\n",
                    "topic": "Core Concepts",
                    "category": "Kubernetes Basics",
                })),
                Ok(json!({
                    "frontText": "What is a **Pod**?",
                    "backText": " A Pod:\n\n- holds containers\n",
                    "topic": "Core Concepts",
                    "category": "Kubernetes Basics",
                    "audio": "a1",
                })),
            ),
            (
                "trims the topic and removes a blank category",
                json!({ "frontText": "What is a Pod?", "backText": "A unit.", "topic": "Pods", "category": "Workloads" }),
                simple_edit(json!({ "topic": "  Core Concepts  ", "category": "   " })),
                Ok(
                    json!({ "frontText": "What is a Pod?", "backText": "A unit.", "topic": "Core Concepts" }),
                ),
            ),
            (
                "removes a topic and category left out",
                json!({ "frontText": "What is a Pod?", "backText": "A unit.", "topic": "Pods", "category": "Workloads" }),
                simple_edit(json!({})),
                Ok(json!({ "frontText": "What is a Pod?", "backText": "A unit." })),
            ),
            (
                "refuses content that is not an object",
                json!(["What is a Pod?"]),
                simple_edit(json!({})),
                Err(EditError::Unreadable),
            ),
        ];
        for (name, stored, edit, expected) in cases {
            assert_eq!(apply_edit("SIMPLE", stored, &edit), expected, "{name}");
        }
    }

    #[test]
    fn refuses_an_edit_of_another_kind_of_card() {
        let sentence = edit(
            json!({ "type": "SPEECH", "de": "Guten Abend!", "translation": {}, "pictures": [] }),
        );
        let vocabulary = edit_with_examples(json!([]));
        let simple =
            edit(json!({ "type": "SIMPLE", "frontText": "What is a Pod?", "backText": "A unit." }));
        let grammar = edit(json!({ "type": "GRAMMAR", "de": "Guten [Abend]!", "translation": {} }));
        let cases = [
            (
                "a grammar edit of a sentence card",
                "SPEECH",
                &grammar,
                "GRAMMAR",
            ),
            (
                "a sentence edit of a vocabulary card",
                "VOCABULARY",
                &sentence,
                "SPEECH",
            ),
            (
                "a vocabulary edit of a sentence card",
                "SPEECH",
                &vocabulary,
                "VOCABULARY",
            ),
            (
                "a sentence edit of a grammar card",
                "GRAMMAR",
                &sentence,
                "SPEECH",
            ),
            (
                "a simple edit of a sentence card",
                "SPEECH",
                &simple,
                "SIMPLE",
            ),
        ];
        for (name, stored, edit, edited) in cases {
            assert_eq!(
                apply_edit(stored, json!({ "examples": [] }), edit),
                Err(EditError::OtherKind {
                    stored: stored.to_owned(),
                    edited,
                }),
                "{name}"
            );
        }
    }

    #[test]
    fn refuses_invalid_edits() {
        let cases = [
            (
                "a blank word",
                json!({ "type": "VOCABULARY", "word": " ", "forms": [], "translation": {}, "examples": [] }),
            ),
            (
                "two chosen examples",
                json!({
                    "type": "VOCABULARY",
                    "word": "lernen",
                    "forms": [],
                    "translation": {},
                    "examples": [
                        { "de": "A", "translation": {}, "isSelected": true, "pictures": [] },
                        { "de": "B", "translation": {}, "isSelected": true, "pictures": [] },
                    ],
                }),
            ),
            (
                "a card type that cannot be edited",
                json!({ "type": "PICTURE", "de": "Ich habe gelernt." }),
            ),
            (
                "a blank German grammar sentence",
                json!({ "type": "GRAMMAR", "de": " ", "translation": { "hu": "Tanultam." }, "hint": "haben" }),
            ),
            (
                "an English translation of a grammar sentence",
                json!({ "type": "GRAMMAR", "de": "Ich [habe] gelernt.", "translation": { "en": "I learned." } }),
            ),
            (
                "a grammar card's topic",
                json!({ "type": "GRAMMAR", "de": "Ich [habe] gelernt.", "translation": {}, "grammarTopic": "Perfekt" }),
            ),
            (
                "a blank German sentence",
                json!({ "type": "SPEECH", "de": "  ", "translation": { "hu": "Tanultam." }, "pictures": [] }),
            ),
            (
                "a Swiss German translation of a sentence",
                json!({ "type": "SPEECH", "de": "Guten Abend!", "translation": { "ch": "Guete Abig!" }, "pictures": [] }),
            ),
            (
                "a sentence without its pictures",
                json!({ "type": "SPEECH", "de": "Guten Abend!", "translation": {} }),
            ),
            (
                "an example without its pictures",
                json!({
                    "type": "VOCABULARY",
                    "word": "lernen",
                    "forms": [],
                    "translation": {},
                    "examples": [{ "de": "Ich lerne.", "translation": {}, "isSelected": true }],
                }),
            ),
            (
                "a picture whose id is no UUID",
                json!({ "type": "SPEECH", "de": "Guten Abend!", "translation": {}, "pictures": [{ "id": "p1", "isFavorite": true }] }),
            ),
            (
                "a blank front",
                json!({ "type": "SIMPLE", "frontText": " ", "backText": "A unit." }),
            ),
            (
                "a blank back",
                json!({ "type": "SIMPLE", "frontText": "What is a Pod?", "backText": "" }),
            ),
            (
                "a simple card's preview",
                json!({ "type": "SIMPLE", "frontText": "What is a Pod?", "backText": "A unit.", "preview": "" }),
            ),
            (
                "an unknown field",
                json!({ "type": "VOCABULARY", "word": "lernen", "forms": [], "translation": {}, "examples": [], "pictures": [] }),
            ),
        ];
        for (name, body) in cases {
            assert!(
                serde_json::from_value::<CardEdit>(body).is_err(),
                "{name} is refused"
            );
        }
    }
}
