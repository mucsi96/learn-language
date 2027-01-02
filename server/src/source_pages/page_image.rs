//! Cuts areas out of a page image, as the learner sees it.

use std::io::Cursor;

use image::codecs::jpeg::JpegEncoder;
use image::{DynamicImage, ImageFormat, RgbImage};

use super::area::{Area, PlacedArea};
use crate::ai::Picture;
use crate::picture_file::{self, Unusable};

/// The largest PNG that is sent, in bytes. Providers refuse pictures beyond a few
/// megabytes, and a photo is much smaller as a JPEG.
const MAX_PNG_LEN: usize = 5 * 1024 * 1024;
const JPEG_QUALITY: u8 = 90;

/// Why areas cannot be cut out of a page image.
pub enum Uncuttable {
    File(Unusable),
    /// An area reaches beyond the picture.
    OutsidePicture,
}

impl From<Unusable> for Uncuttable {
    fn from(reason: Unusable) -> Self {
        Self::File(reason)
    }
}

/// Checks that each of the `areas` is on the picture in `file`. Only the start of the
/// file is read, so damage further on is not noticed.
pub fn check(file: &[u8], areas: &[PlacedArea]) -> Result<(), Uncuttable> {
    check_within(areas)?;
    picture_file::check(file)?;
    Ok(())
}

/// Cuts each of the `areas` out of the picture in `file`, in their order, as sharp as
/// the picture itself.
pub fn pictures(file: &[u8], areas: &[PlacedArea]) -> Result<Vec<Picture>, Uncuttable> {
    check_within(areas)?;
    let shown = picture_file::decode(file)?;
    areas
        .iter()
        .map(|placed| encode(cut(&shown, placed.area)))
        .collect()
}

fn check_within(areas: &[PlacedArea]) -> Result<(), Uncuttable> {
    if areas.iter().all(|placed| placed.area.is_within(1.0, 1.0)) {
        Ok(())
    } else {
        Err(Uncuttable::OutsidePicture)
    }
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
    picture_file::on_white(picture.crop_imm(left, top, right - left, bottom - top)).into_rgb8()
}

/// A PNG, which keeps print exact, or a JPEG when that would be too large to send.
fn encode(part: RgbImage) -> Result<Picture, Uncuttable> {
    let mut png = Vec::new();
    part.write_to(&mut Cursor::new(&mut png), ImageFormat::Png)
        .map_err(Unusable::from)?;
    if png.len() <= MAX_PNG_LEN {
        return Ok(Picture {
            content_type: "image/png".to_owned(),
            data: png,
        });
    }
    let mut jpeg = Vec::new();
    part.write_with_encoder(JpegEncoder::new_with_quality(&mut jpeg, JPEG_QUALITY))
        // A JPEG cannot have sides of more than 65535 pixels.
        .map_err(|_| Unusable::TooLarge)?;
    Ok(Picture {
        content_type: "image/jpeg".to_owned(),
        data: jpeg,
    })
}
