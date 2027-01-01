//! Cuts areas out of a page image, as the learner sees it. The only module that
//! knows the picture library.

use std::io::Cursor;

use image::codecs::jpeg::JpegEncoder;
use image::metadata::Orientation;
use image::{
    DynamicImage, ImageDecoder, ImageError, ImageFormat, ImageReader, RgbImage, Rgba, RgbaImage,
    imageops,
};

use super::area::Area;
use crate::ai::Picture;

/// The most memory a decoded picture may take, in bytes: about 50 megapixels. Turning
/// it takes as much again, which the server's memory limit has room for.
const MAX_DECODED_LEN: u64 = 150 * 1024 * 1024;
/// The largest PNG that is sent, in bytes. Providers refuse pictures beyond a few
/// megabytes, and a photo is much smaller as a JPEG.
const MAX_PNG_LEN: usize = 5 * 1024 * 1024;
const JPEG_QUALITY: u8 = 90;

/// Why areas cannot be cut out of a page image.
pub enum Uncuttable {
    /// The file is no picture of an accepted kind, or it is damaged.
    Unreadable,
    TooLarge,
    /// An area reaches beyond the picture.
    OutsidePicture,
}

impl From<ImageError> for Uncuttable {
    fn from(error: ImageError) -> Self {
        match error {
            ImageError::Limits(_) => Self::TooLarge,
            _ => Self::Unreadable,
        }
    }
}

/// Cuts each of the `areas` out of the picture in `file`, in their order, as sharp as
/// the picture itself.
pub fn pictures(file: &[u8], areas: &[Area]) -> Result<Vec<Picture>, Uncuttable> {
    if !areas.iter().all(|area| area.is_within(1.0, 1.0)) {
        return Err(Uncuttable::OutsidePicture);
    }
    let shown = decode(file)?;
    areas
        .iter()
        .map(|area| encode(cut(&shown, *area)))
        .collect()
}

/// The picture in `file` as browsers show it: its kind is told by the content, and a
/// photo taken sideways is upright. Of an animated picture it is the first one.
fn decode(file: &[u8]) -> Result<DynamicImage, Uncuttable> {
    let reader = ImageReader::new(Cursor::new(file))
        .with_guessed_format()
        .map_err(|_| Uncuttable::Unreadable)?;
    let format = reader.format();
    let mut decoder = reader.into_decoder()?;
    if decoder.total_bytes() > MAX_DECODED_LEN {
        return Err(Uncuttable::TooLarge);
    }
    let orientation = match format {
        // Browsers ignore the note in a WEBP.
        Some(ImageFormat::WebP) => Orientation::NoTransforms,
        _ => decoder.orientation()?,
    };
    let mut picture = DynamicImage::from_decoder(decoder)?;
    picture.apply_orientation(orientation);
    Ok(picture)
}

/// The part of the picture in the `area`, rounded outwards to whole pixels, so it has
/// at least one.
fn cut(picture: &DynamicImage, area: Area) -> RgbImage {
    let edges = area.edges();
    let (width, height) = (f64::from(picture.width()), f64::from(picture.height()));
    let left = (f64::from(edges.left) * width).floor() as u32;
    let top = (f64::from(edges.top) * height).floor() as u32;
    let right = (f64::from(edges.right) * width).ceil() as u32;
    let bottom = (f64::from(edges.bottom) * height).ceil() as u32;
    on_white(picture.crop_imm(left, top, right - left, bottom - top))
}

/// The picture on white paper, which shows through where it is transparent.
fn on_white(picture: DynamicImage) -> RgbImage {
    if !picture.has_alpha() {
        return picture.into_rgb8();
    }
    let white = Rgba([u8::MAX; 4]);
    let mut paper = RgbaImage::from_pixel(picture.width(), picture.height(), white);
    imageops::overlay(&mut paper, &picture.into_rgba8(), 0, 0);
    DynamicImage::from(paper).into_rgb8()
}

/// A PNG, which keeps print exact, or a JPEG when that would be too large to send.
fn encode(part: RgbImage) -> Result<Picture, Uncuttable> {
    let mut png = Vec::new();
    part.write_to(&mut Cursor::new(&mut png), ImageFormat::Png)?;
    if png.len() <= MAX_PNG_LEN {
        return Ok(Picture {
            content_type: "image/png".to_owned(),
            data: png,
        });
    }
    let mut jpeg = Vec::new();
    part.write_with_encoder(JpegEncoder::new_with_quality(&mut jpeg, JPEG_QUALITY))
        // A JPEG cannot have sides of more than 65535 pixels.
        .map_err(|_| Uncuttable::TooLarge)?;
    Ok(Picture {
        content_type: "image/jpeg".to_owned(),
        data: jpeg,
    })
}
