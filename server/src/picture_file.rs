//! Opens the pictures that learners add, as browsers show them.

use std::io::Cursor;

use image::metadata::Orientation;
use image::{
    DynamicImage, ImageDecoder, ImageError, ImageFormat, ImageReader, Rgba, RgbaImage, imageops,
};

/// The most memory a decoded picture may take, in bytes: about 50 megapixels. Turning
/// it takes as much again, which the server's memory limit has room for.
const MAX_DECODED_LEN: u64 = 150 * 1024 * 1024;

/// Why a file cannot be used as a picture.
#[derive(Debug)]
pub enum Unusable {
    /// It is no picture of an accepted kind, or it is damaged.
    Unreadable,
    TooLarge,
}

impl From<ImageError> for Unusable {
    fn from(error: ImageError) -> Self {
        match error {
            ImageError::Limits(_) => Self::TooLarge,
            _ => Self::Unreadable,
        }
    }
}

/// Checks that `file` is a picture that can be decoded. Only its start is read, so
/// damage further on is not noticed.
pub fn check(file: &[u8]) -> Result<(), Unusable> {
    open(file)?;
    Ok(())
}

/// The picture in `file` as browsers show it: a photo taken sideways is upright. Of an
/// animated picture it is the first one.
pub fn decode(file: &[u8]) -> Result<DynamicImage, Unusable> {
    let (format, mut decoder) = open(file)?;
    let orientation = match format {
        // Browsers ignore the note in a WEBP.
        Some(ImageFormat::WebP) => Orientation::NoTransforms,
        _ => decoder.orientation()?,
    };
    let mut picture = DynamicImage::from_decoder(decoder)?;
    picture.apply_orientation(orientation);
    Ok(picture)
}

/// The picture on white paper, which shows through where it is transparent.
pub fn on_white(picture: DynamicImage) -> DynamicImage {
    if !picture.has_alpha() {
        return picture;
    }
    let white = Rgba([u8::MAX; 4]);
    let mut paper = RgbaImage::from_pixel(picture.width(), picture.height(), white);
    imageops::overlay(&mut paper, &picture.into_rgba8(), 0, 0);
    paper.into()
}

/// The picture in `file` before it is decoded, with its kind, which is told by the
/// content. One that would take too much memory is refused.
fn open(file: &[u8]) -> Result<(Option<ImageFormat>, impl ImageDecoder), Unusable> {
    let reader = ImageReader::new(Cursor::new(file))
        .with_guessed_format()
        .map_err(|_| Unusable::Unreadable)?;
    let format = reader.format();
    let decoder = reader.into_decoder()?;
    if decoder.total_bytes() > MAX_DECODED_LEN {
        return Err(Unusable::TooLarge);
    }
    Ok((format, decoder))
}
