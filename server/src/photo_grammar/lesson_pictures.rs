//! What a model gets of a photo of a lesson: its print in black on white, so shadows and
//! coloured paper do not disturb, and no larger than it needs to be read.

use std::io::Cursor;

use image::imageops::FilterType;
use image::{DynamicImage, GrayImage, ImageFormat, Luma, imageops};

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

/// The pictures to send of the photo in `file`: two for an open book, the left page
/// first, and otherwise one.
pub fn of(file: &[u8]) -> Result<Vec<Picture>, Unreadable> {
    let photo = picture_file::on_white(picture_file::decode(file)?);
    pages(photo.into_luma8())
        .into_iter()
        // Made smaller first, as that blends the shades of neighbouring pixels.
        .map(|page| encode(&black_and_white(fitted(page))))
        .collect()
}

/// The pages on the photo, from left to right.
fn pages(photo: GrayImage) -> Vec<GrayImage> {
    let Some(fold) = fold(&photo) else {
        return vec![photo];
    };
    let (width, height) = photo.dimensions();
    [(0, fold), (fold, width - fold)]
        .map(|(left, width)| imageops::crop_imm(&photo, left, 0, width, height).to_image())
        .into()
}

/// The column at which an open book is cut into its two pages: the middle of the dark
/// columns around the darkest one near the middle of the photo. `None` when the photo is
/// not wide enough for two pages or none of these columns is clearly dark.
fn fold(photo: &GrayImage) -> Option<u32> {
    let (width, height) = photo.dimensions();
    // At least 1.2 times as wide as high.
    if u64::from(width) * 5 < u64::from(height) * 6 {
        return None;
    }
    let mut columns = vec![0_u64; width as usize];
    for (x, _, &Luma([shade])) in photo.enumerate_pixels() {
        columns[x as usize] += u64::from(shade);
    }
    let all_shades: u64 = columns.iter().sum();
    // Less than 80 percent as bright as the photo on average.
    let is_dark = |&x: &usize| columns[x] * u64::from(width) * 5 < all_shades * 4;
    // Between 35 and 65 percent of the width.
    let middle = (columns.len() * 35).div_ceil(100)..columns.len() * 65 / 100;
    let darkest = middle.clone().min_by_key(|&x| columns[x]).filter(is_dark)?;
    let dark_before = (middle.start..darkest).rev().take_while(is_dark).count();
    let dark_after = (darkest + 1..middle.end).take_while(is_dark).count();
    let (start, end) = (darkest - dark_before, darkest + 1 + dark_after);
    u32::try_from(start.midpoint(end)).ok()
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
    use std::ops::Range;

    use image::RgbaImage;

    use super::*;

    fn png_of(picture: impl Into<DynamicImage>) -> Vec<u8> {
        let mut file = Vec::new();
        picture
            .into()
            .write_to(&mut Cursor::new(&mut file), ImageFormat::Png)
            .unwrap();
        file
    }

    /// The pictures that are sent of the photo in `file`.
    fn all_sent(file: &[u8]) -> Vec<GrayImage> {
        let decoded = |picture: Picture| {
            assert_eq!(picture.content_type, "image/png");
            match image::load_from_memory(&picture.data).unwrap() {
                DynamicImage::ImageLuma8(page) => page,
                other => panic!("not grey: {:?}", other.color()),
            }
        };
        of(file).unwrap().into_iter().map(decoded).collect()
    }

    /// The pictures that are sent of the photo in `file`, which have to be `N`.
    fn pages_sent<const N: usize>(file: &[u8]) -> [GrayImage; N] {
        all_sent(file)
            .try_into()
            .map_err(|pages: Vec<_>| pages.len())
            .unwrap()
    }

    /// The only picture that is sent of the photo in `file`.
    fn sent(file: &[u8]) -> GrayImage {
        let [page] = pages_sent(file);
        page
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
    fn a_wide_photo_is_cut_at_a_dark_line_near_its_middle() {
        type Line = (Range<u32>, u8);
        // The size of a photo of shade 200, its line with its shade, and the widths of
        // the pictures.
        let cases: [((u32, u32), Line, &[u32]); 13] = [
            ((200, 100), (98..102, 0), &[100, 100]),
            // At least 1.2 times as wide as high.
            ((120, 100), (59..61, 0), &[60, 60]),
            ((119, 100), (59..61, 0), &[119]),
            ((100, 200), (49..51, 0), &[100]),
            // Between 35 and 65 percent of the width.
            ((200, 100), (68..70, 0), &[200]),
            ((200, 100), (70..72, 0), &[71, 129]),
            ((200, 100), (128..130, 0), &[129, 71]),
            ((200, 100), (130..132, 0), &[200]),
            // Less than 80 percent as bright as the average, which is just below 200.
            ((200, 100), (100..101, 159), &[100, 100]),
            ((200, 100), (100..101, 160), &[200]),
            // Without a line.
            ((200, 100), (0..0, 0), &[200]),
            // No picture is empty, however few pixels there are.
            ((2, 1), (0..1, 0), &[2]),
            ((5, 1), (2..3, 0), &[2, 3]),
        ];
        for ((width, height), (line, shade), expected) in cases {
            let photo = GrayImage::from_fn(width, height, |x, _| {
                Luma([if line.contains(&x) { shade } else { 200 }])
            });
            let widths: Vec<_> = all_sent(&png_of(photo))
                .iter()
                .map(GrayImage::width)
                .collect();
            assert_eq!(widths, expected, "{width}x{height}, {line:?} of {shade}");
        }
    }

    #[test]
    fn the_cut_is_in_the_middle_of_the_shadow_around_the_fold() {
        let photo = GrayImage::from_fn(200, 100, |x, _| {
            Luma([match x {
                92 => 20,
                90..110 => 120,
                _ => 200,
            }])
        });

        let [left, right] = pages_sent(&png_of(photo));

        assert_eq!((left.width(), right.width()), (100, 100));
    }

    #[test]
    fn each_facing_page_is_made_smaller_on_its_own() {
        let photo = GrayImage::from_fn(2400, 1200, |x, _| {
            Luma([if (1190..1210).contains(&x) { 0 } else { 255 }])
        });

        let [left, right] = pages_sent(&png_of(photo));

        assert_eq!(left.dimensions(), (1024, 1024));
        assert_eq!(right.dimensions(), (1024, 1024));
    }

    #[test]
    fn each_facing_page_is_parted_by_its_own_shades() {
        // The print on the right page is lighter than the paper of the left one.
        let photo = GrayImage::from_fn(200, 100, |x, _| {
            Luma([match x {
                0..60 => 100,
                60..99 => 170,
                99..101 => 0,
                101..140 => 250,
                _ => 180,
            }])
        });

        let [left, right] = pages_sent(&png_of(photo));

        let shades = |page: &GrayImage, columns: [u32; 2]| columns.map(|x| page[(x, 50)].0[0]);
        assert_eq!(shades(&left, [10, 80]), [0, 255]);
        assert_eq!(shades(&right, [20, 90]), [255, 0]);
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
