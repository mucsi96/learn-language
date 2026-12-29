//! What an AI call costs, by the providers' prices. A number of tokens times a
//! price in cents per million tokens is an amount in hundredths of a millionth
//! of a dollar, so integers keep every cost exact until it is rounded.

use bigdecimal::BigDecimal;

use crate::ai::{ImageTokens, Tokens};
use crate::chat_model_settings::TokenPrice;
use crate::voices::VoiceModel;

/// What every offered image model costs, in US cents per million tokens.
const PICTURE_TEXT_INPUT: u64 = 500;
const PICTURE_IMAGE_INPUT: u64 = 800;
const PICTURE_OUTPUT: u64 = 3_000;

/// The cost of a chat call in US dollars. Input and output are rounded each on
/// their own.
pub fn of_chat(price: &TokenPrice, tokens: Tokens) -> BigDecimal {
    dollars(
        millionths(u64::from(tokens.input) * price.input)
            + millionths(u64::from(tokens.output) * price.output),
    )
}

/// The cost of a picture in US dollars, rounded once as a whole.
pub fn of_picture(tokens: ImageTokens) -> BigDecimal {
    dollars(millionths(
        u64::from(tokens.text_input) * PICTURE_TEXT_INPUT
            + u64::from(tokens.image_input) * PICTURE_IMAGE_INPUT
            + u64::from(tokens.output) * PICTURE_OUTPUT,
    ))
}

/// The cost of a text read aloud in US dollars. Dollars per million characters
/// are millionths of a dollar per character, so nothing is rounded.
pub fn of_audio(model: &VoiceModel, characters: u32) -> BigDecimal {
    dollars(u64::from(characters) * model.price)
}

/// Hundredths of a millionth as whole millionths, half rounded up.
fn millionths(hundredths: u64) -> u64 {
    (hundredths + 50) / 100
}

fn dollars(millionths: u64) -> BigDecimal {
    BigDecimal::new(millionths.into(), 6)
}
