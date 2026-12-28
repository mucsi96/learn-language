//! Which cards are incomplete although they are in use.

use serde_json::Value;

use super::Readiness;
use crate::sources::CardType;

/// Whether the card is ready, reviewed or known although its content `data`
/// misses information its type needs. Drafts and cards waiting in review are
/// still being prepared, so gaps in them are expected.
pub(super) fn is_unhealthy(readiness: Readiness, card_type: CardType, data: &Value) -> bool {
    match readiness {
        Readiness::Draft | Readiness::InReview => false,
        Readiness::Ready | Readiness::Reviewed | Readiness::Known => needed_texts(card_type, data)
            .iter()
            .any(|pointer| is_missing(data, pointer)),
    }
}

/// The texts a card of the type needs, as JSON pointers into its content. The
/// content is read as it is stored, since a card with gaps is what is looked
/// for here. Of several sentences the first one decides, whichever is chosen.
fn needed_texts(card_type: CardType, data: &Value) -> &'static [&'static str] {
    match card_type {
        CardType::Vocabulary if data["wordType"] == "NOUN" => &[
            "/translation/hu",
            "/translation/en",
            "/translation/ch",
            "/wordType",
            "/gender",
        ],
        CardType::Vocabulary => &[
            "/translation/hu",
            "/translation/en",
            "/translation/ch",
            "/wordType",
        ],
        CardType::Speech => &[
            "/examples/0/de",
            "/examples/0/translation/hu",
            "/examples/0/translation/en",
        ],
        CardType::Grammar => &["/examples/0/translation/hu"],
        // Not checked for missing information.
        CardType::Simple => &[],
    }
}

/// Whether the content has no text there, or only white space.
fn is_missing(data: &Value, pointer: &str) -> bool {
    data.pointer(pointer)
        .and_then(Value::as_str)
        .is_none_or(|text| text.trim().is_empty())
}
