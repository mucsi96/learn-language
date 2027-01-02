//! What a model gets of a photo of a lesson: its print in black on white, so shadows and
//! coloured paper do not disturb, and no larger than it needs to be read.

use std::io::Cursor;

use image::imageops::FilterType;
use image::{DynamicImage, GrayImage, ImageFormat};

use crate::ai::Picture;
use crate::picture_file::{self, Unusable};

/// The most pixels on the longer side of a picture.
const MAX_SIDE: u32 = 1024;

/// The photo cannot be used as a picture, whatever the reason.
#[derive(Debug)]
pub struct Unreadable;

impl From<Unusable> for Unreadable {
    fn from(_: Unusable) -> Self {
        Self
    }
}

/// The pictures to send of the photo in `file`.
pub fn of(file: &[u8]) -> Result<Vec<Picture>, Unreadable> {
    let photo = picture_file::on_white(picture_file::decode(file)?);
    // Made smaller first, as that blends the shades of neighbouring pixels.
    let page = black_and_white(fitted(photo.into_luma8()));
    Ok(vec![encode(&page)?])
}

/// The page made smaller in its proportions until it fits, never larger.
fn fitted(page: GrayImage) -> GrayImage {
    if page.width().max(page.height()) <= MAX_SIDE {
        return page;
    }
    DynamicImage::from(page)
        .resize(MAX_SIDE, MAX_SIDE, FilterType::Triangle)
        .into_luma8()
}

/// The page with each pixel either black or white, by the page's own shades.
fn black_and_white(mut page: GrayImage) -> GrayImage {
    let darkest_white = darkest_white(&page);
    for shade in page.iter_mut() {
        *shade = if *shade < darkest_white { 0 } else { u8::MAX };
    }
    page
}

/// The darkest shade that counts as white, by Otsu's method: it parts the page's shades
/// into a dark and a light group whose means are as far apart as possible, weighted by
/// the sizes of both groups. On a page of a single shade everything is white.
fn darkest_white(page: &GrayImage) -> u8 {
    let mut pixels_by_shade = [0_u64; 256];
    for &shade in page.iter() {
        pixels_by_shade[usize::from(shade)] += 1;
    }
    let all_pixels: u64 = pixels_by_shade.iter().sum();
    let all_shades: u64 = (0..).zip(pixels_by_shade).map(|(shade, n)| shade * n).sum();

    let (mut dark_pixels, mut dark_shades) = (0, 0);
    let (mut best, mut widest_gap) = (0, 0.0);
    for (shade, pixels) in (0..=u8::MAX).zip(pixels_by_shade) {
        let light_pixels = all_pixels - dark_pixels;
        if dark_pixels > 0 && light_pixels > 0 {
            let dark_mean = dark_shades as f64 / dark_pixels as f64;
            let light_mean = (all_shades - dark_shades) as f64 / light_pixels as f64;
            let gap = dark_pixels as f64 * light_pixels as f64 * (light_mean - dark_mean).powi(2);
            if gap > widest_gap {
                (best, widest_gap) = (shade, gap);
            }
        }
        dark_pixels += pixels;
        dark_shades += u64::from(shade) * pixels;
    }
    best
}

fn encode(page: &GrayImage) -> Result<Picture, Unreadable> {
    let mut data = Vec::new();
    page.write_to(&mut Cursor::new(&mut data), ImageFormat::Png)
        .map_err(Unusable::from)?;
    Ok(Picture {
        content_type: "image/png".to_owned(),
        data,
    })
}

#[cfg(test)]
mod tests {
    use image::{Luma, RgbaImage};

    use super::*;

    fn png_of(picture: impl Into<DynamicImage>) -> Vec<u8> {
        let mut file = Vec::new();
        picture
            .into()
            .write_to(&mut Cursor::new(&mut file), ImageFormat::Png)
            .unwrap();
        file
    }

    /// The only picture that is sent of the photo in `file`.
    fn sent(file: &[u8]) -> GrayImage {
        let pictures = of(file).unwrap();
        let [picture] = pictures.as_slice() else {
            panic!("{} pictures", pictures.len());
        };
        assert_eq!(picture.content_type, "image/png");
        match image::load_from_memory(&picture.data).unwrap() {
            DynamicImage::ImageLuma8(page) => page,
            other => panic!("not grey: {:?}", other.color()),
        }
    }

    #[test]
    fn a_page_is_parted_by_its_own_shades() {
        // The shades of the pixels in a row, and what becomes of them.
        let cases: [(&[u8], &[u8]); 9] = [
            (&[0, 255], &[0, 255]),
            // Both halves of the shades can be dark or light.
            (&[10, 60], &[0, 255]),
            (&[200, 250], &[0, 255]),
            (&[100, 101], &[0, 255]),
            // Print and paper are seldom of one shade.
            (&[40, 60, 50, 170, 200, 190], &[0, 0, 0, 255, 255, 255]),
            // Little print on much paper.
            (
                &[90, 200, 205, 210, 200, 205, 210, 200],
                &[0, 255, 255, 255, 255, 255, 255, 255],
            ),
            // A page of a single shade is paper.
            (&[0, 0], &[255, 255]),
            (&[128, 128], &[255, 255]),
            (&[255, 255], &[255, 255]),
        ];
        for (shades, expected) in cases {
            let page = GrayImage::from_raw(shades.len() as u32, 1, shades.to_vec()).unwrap();
            assert_eq!(sent(&png_of(page)).into_raw(), expected, "{shades:?}");
        }
    }

    #[test]
    fn a_large_page_fits_in_its_proportions() {
        let cases = [
            ((3000, 4000), (768, 1024)),
            ((4000, 3000), (1024, 768)),
            ((1025, 1025), (1024, 1024)),
            ((1024, 600), (1024, 600)),
            ((600, 900), (600, 900)),
            ((1, 1), (1, 1)),
            // The shorter side keeps at least one pixel.
            ((5000, 1), (1024, 1)),
        ];
        for ((width, height), expected) in cases {
            let page = GrayImage::new(width, height);
            assert_eq!(
                sent(&png_of(page)).dimensions(),
                expected,
                "{width}x{height}"
            );
        }
    }

    #[test]
    fn a_page_made_smaller_is_pure_black_and_white() {
        // Lines so thin that they blend with the paper between them.
        let page = GrayImage::from_fn(1500, 1500, |x, y| {
            Luma([if x % 7 < 2 || y > 1000 { 60 } else { 190 }])
        });

        let sent = sent(&png_of(page));

        assert!(sent.iter().all(|shade| [0, 255].contains(shade)));
        assert!(sent.contains(&0));
        assert!(sent.contains(&255));
    }

    #[test]
    fn transparent_parts_are_paper() {
        let page = RgbaImage::from_raw(2, 1, [[0, 0, 0, 255], [0, 0, 0, 0]].concat()).unwrap();

        assert_eq!(sent(&png_of(page)).into_raw(), [0, 255]);
    }

    #[test]
    fn a_file_that_is_no_picture_is_unreadable() {
        assert!(of(b"no picture").is_err());
        assert!(of(&[]).is_err());
    }
}
