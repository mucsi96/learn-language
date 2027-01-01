//! Finds the glyphs of one page of a PDF, and draws areas of pages. The only module
//! that knows the PDF library.

use hayro::hayro_interpret::font::GlyphRun;
use hayro::hayro_interpret::hayro_cmap::BfString;
use hayro::hayro_interpret::hayro_syntax::Pdf;
use hayro::hayro_interpret::hayro_syntax::page::Page;
use hayro::hayro_interpret::kurbo::{Affine, BezPath, Rect};
use hayro::hayro_interpret::{
    BlendMode, ClipPath, Context, Device, DrawMode, DrawProps, Image, ImageDrawProps,
    InterpreterCache, InterpreterSettings, SoftMask, TransformExt, font, interpret_page,
};
use hayro::vello_cpu::color::palette::css::WHITE;
use hayro::vello_cpu::{Pixmap, RasterizerSettings, RenderContext, Resources, TargetInit};
use hayro::{RenderCache, RenderSettings, render_into};
use serde::{Deserialize, Serialize};

use super::pieces::Glyph;
use crate::ai::Picture;
use crate::documents::RememberedArea;

/// How large areas are drawn: print stays sharp, and a chat model can read it.
const PIXELS_PER_POINT: f32 = 4.0;
/// The longest side of a picture. Chat models scale larger ones down.
const MAX_PICTURE_SIDE: f32 = 2048.0;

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

/// A part of a page that is not empty. Its edges are in points, from the page's
/// top left corner, in the precision of the page's own size.
#[derive(Clone, Copy, Deserialize, Serialize)]
#[serde(try_from = "Edges")]
pub struct Area(Edges);

#[derive(Clone, Copy, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
struct Edges {
    left: f32,
    top: f32,
    right: f32,
    bottom: f32,
}

impl TryFrom<Edges> for Area {
    type Error = &'static str;

    fn try_from(edges: Edges) -> Result<Self, Self::Error> {
        if edges.left < edges.right && edges.top < edges.bottom {
            Ok(Self(edges))
        } else {
            Err("the area is empty")
        }
    }
}

impl From<RememberedArea> for Area {
    /// Areas are not empty when they are remembered, so neither is this one.
    fn from(area: RememberedArea) -> Self {
        Self(Edges {
            left: area.x as f32,
            top: area.y as f32,
            right: (area.x + area.width) as f32,
            bottom: (area.y + area.height) as f32,
        })
    }
}

impl From<Area> for RememberedArea {
    fn from(Area(edges): Area) -> Self {
        let [left, top, right, bottom] =
            [edges.left, edges.top, edges.right, edges.bottom].map(f64::from);
        Self {
            x: left,
            y: top,
            width: right - left,
            height: bottom - top,
        }
    }
}

/// An area and the page it is on.
pub struct PlacedArea {
    /// The position of its PDF among those given with the areas.
    pub pdf: usize,
    /// The number of its page, from 1.
    pub page: i32,
    pub edges: Area,
}

/// Why areas of pages cannot be drawn.
pub enum Undrawable {
    /// A file cannot be parsed or needs a password.
    Unreadable,
    NoSuchPage,
    /// An area reaches beyond its page.
    OutsidePage,
}

/// Draws each of the `areas` of pages of the `pdfs` as it is printed, and nothing
/// of what is around it, in the order of the areas. None is drawn unless all can
/// be.
pub fn pictures(pdfs: Vec<Vec<u8>>, areas: &[PlacedArea]) -> Result<Vec<Picture>, Undrawable> {
    let pdfs = parse(pdfs)?;
    let pages = pages_around(&pdfs, areas)?;
    // What is kept of one PDF, such as its fonts, means nothing in another.
    let caches: Vec<_> = pdfs.iter().map(|_| RenderCache::new()).collect();
    Ok(areas
        .iter()
        .zip(pages)
        .map(|(area, page)| draw(page, &caches[area.pdf], &area.edges))
        .collect())
}

/// Checks that each of the `areas` of pages of the `pdfs` could be drawn, without
/// drawing any.
pub fn check(pdfs: Vec<Vec<u8>>, areas: &[PlacedArea]) -> Result<(), Undrawable> {
    pages_around(&parse(pdfs)?, areas).map(|_| ())
}

fn parse(pdfs: Vec<Vec<u8>>) -> Result<Vec<Pdf>, Undrawable> {
    pdfs.into_iter()
        .map(|pdf| Pdf::new(pdf).map_err(|_| Undrawable::Unreadable))
        .collect()
}

/// The page that each of the `areas` is on, when all are on a page of their PDF.
fn pages_around<'a>(
    pdfs: &'a [Pdf],
    areas: &[PlacedArea],
) -> Result<Vec<&'a Page<'a>>, Undrawable> {
    areas
        .iter()
        .map(|area| page_around(&pdfs[area.pdf], area))
        .collect()
}

/// The page of `pdf` that the area is on, when it has that page and the area does
/// not reach beyond it.
fn page_around<'a>(pdf: &'a Pdf, area: &PlacedArea) -> Result<&'a Page<'a>, Undrawable> {
    let page = area
        .page
        .checked_sub(1)
        .and_then(|index| usize::try_from(index).ok())
        .and_then(|index| pdf.pages().get(index))
        .ok_or(Undrawable::NoSuchPage)?;
    let (width, height) = page.render_dimensions();
    let Area(edges) = area.edges;
    let is_on_page =
        edges.left >= 0.0 && edges.top >= 0.0 && edges.right <= width && edges.bottom <= height;
    is_on_page.then_some(page).ok_or(Undrawable::OutsidePage)
}

/// Draws the `area` on a white canvas of its size, with its corner at the origin.
fn draw<'a>(page: &'a Page<'a>, cache: &RenderCache<'a>, Area(edges): &Area) -> Picture {
    let (width, height) = (edges.right - edges.left, edges.bottom - edges.top);
    let scale = PIXELS_PER_POINT.min(MAX_PICTURE_SIDE / width.max(height));
    let pixels = |length: f32| (length * scale).round().max(1.0) as u16;
    let mut canvas = RenderContext::new(pixels(width), pixels(height));
    let to_corner = Affine::translate((-f64::from(edges.left), -f64::from(edges.top)));
    render_into(
        page,
        cache,
        &InterpreterSettings::default(),
        &RenderSettings::default(),
        &mut canvas,
        Affine::scale(scale.into()) * to_corner * page.initial_transform(true).to_kurbo(),
    );
    canvas.flush();
    let mut pixmap = Pixmap::new(canvas.width(), canvas.height());
    let on_white = RasterizerSettings {
        target_init: TargetInit::Clear(WHITE),
        ..RasterizerSettings::default()
    };
    canvas.render_with(&mut pixmap, &mut Resources::default(), on_white);
    Picture {
        content_type: "image/png".to_owned(),
        data: pixmap.into_png().expect("a PNG is written to memory"),
    }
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
