//! Finds the glyphs of one page of a PDF. The only module that knows the PDF
//! library.

use hayro_interpret::font::GlyphRun;
use hayro_interpret::hayro_cmap::BfString;
use hayro_interpret::hayro_syntax::Pdf;
use hayro_interpret::kurbo::{Affine, BezPath, Rect};
use hayro_interpret::{
    BlendMode, ClipPath, Context, Device, DrawMode, DrawProps, Image, ImageDrawProps,
    InterpreterCache, InterpreterSettings, SoftMask, TransformExt, font, interpret_page,
};

use super::pieces::Glyph;

/// The file cannot be parsed, needs a password or has no pages.
#[derive(Debug)]
pub struct Unreadable;

/// A page and its text. Lengths are in points, from the page's top left corner.
pub struct PdfPage {
    /// From 1 to `count`.
    pub number: i32,
    /// How many pages the PDF has.
    pub count: i32,
    pub width: f64,
    pub height: f64,
    /// In the order they are printed.
    pub glyphs: Vec<Glyph>,
}

/// Reads the page `requested` of `pdf`, or its first or last page when it has no
/// page with that number.
pub fn read(pdf: Vec<u8>, requested: i64) -> Result<PdfPage, Unreadable> {
    let pdf = Pdf::new(pdf).map_err(|_| Unreadable)?;
    let pages = pdf.pages();
    let last = pages.len().checked_sub(1).ok_or(Unreadable)?;
    // A number too large for the index is beyond the last page, too.
    let index = usize::try_from(requested.max(1) - 1).map_or(last, |index| index.min(last));
    let page = &pages[index];

    let (width, height) = page.render_dimensions();
    let (width, height) = (f64::from(width), f64::from(height));
    let mut context = Context::new(
        page.initial_transform(true).to_kurbo(),
        Rect::new(0.0, 0.0, width, height),
        &InterpreterCache::new(),
        pdf.xref(),
        InterpreterSettings::default(),
    );
    let mut collector = GlyphCollector::default();
    interpret_page(page, &mut context, &mut collector);

    Ok(PdfPage {
        number: page_number(index)?,
        count: page_number(last)?,
        width,
        height,
        glyphs: collector.glyphs,
    })
}

fn page_number(index: usize) -> Result<i32, Unreadable> {
    i32::try_from(index + 1).map_err(|_| Unreadable)
}

/// Keeps the glyphs of a page, also invisible ones: they are the text of a
/// scanned page. Everything else that is drawn is ignored.
#[derive(Default)]
struct GlyphCollector {
    glyphs: Vec<Glyph>,
}

impl Device<'_> for GlyphCollector {
    fn draw_glyph_run(&mut self, run: &GlyphRun<'_, '_>, props: DrawProps<'_>, _: &DrawMode) {
        self.glyphs.extend(run.glyphs().iter().filter_map(|glyph| {
            let text = known_text(glyph.as_unicode()?)?;
            placed_glyph(text, advance(glyph), props.transform * glyph.transform())
        }));
    }

    fn draw_path(&mut self, _: &BezPath, _: DrawProps<'_>, _: &DrawMode) {}
    fn draw_image(&mut self, _: Image<'_, '_>, _: ImageDrawProps<'_>) {}
    fn push_clip_path(&mut self, _: &ClipPath) {}
    fn pop_clip(&mut self) {}
    fn push_transparency_group(
        &mut self,
        _: f32,
        _: Option<SoftMask<'_>>,
        _: BlendMode,
        _: bool,
        _: bool,
    ) {
    }
    fn pop_transparency_group(&mut self) {}
}

/// The text a font gives for a glyph, unless it only stands for an unknown one.
fn known_text(text: BfString) -> Option<String> {
    let text = match text {
        BfString::Char(character) => character.to_string(),
        BfString::String(text) => text,
    };
    let is_known = |character: char| {
        character.is_whitespace() || !(character.is_control() || character == '\u{fffd}')
    };
    (!text.is_empty() && text.chars().all(is_known)).then_some(text)
}

/// How far the glyph moves the text on, in thousandths of the font size.
fn advance(glyph: &font::Glyph<'_>) -> f64 {
    let advance = match glyph {
        font::Glyph::Outline(glyph) => glyph.advance_width(),
        font::Glyph::Type3(glyph) => glyph.advance_width(),
    };
    advance.map_or(0.0, f64::from)
}

/// The glyph `text` where `transform` places it on the page. `transform` and
/// `advance` count in thousandths of the font size. None when it has no size.
fn placed_glyph(text: String, advance: f64, transform: Affine) -> Option<Glyph> {
    let [along_x, along_y, _, _, x, y] = transform.as_coeffs();
    let along = along_x.hypot(along_y);
    // The height across the text's direction, so slanted letters are not larger.
    let size = 1000.0 * transform.determinant().abs() / along;
    (size.is_finite() && size > 0.0).then(|| Glyph {
        text,
        x,
        y,
        advance: advance * along,
        size,
        angle: along_y.atan2(along_x).to_degrees(),
    })
}
