//! Sheets as a PDF file: A4 pages in landscape, each with its sheet's title,
//! its person's name and a part of its table, tagged so that assistive technology
//! can read them.

use krilla::Document;
use krilla::color::luma;
use krilla::error::KrillaError;
use krilla::geom::{PathBuilder, Point, Rect};
use krilla::page::PageSettings;
use krilla::paint::{Fill, Stroke};
use krilla::surface::Surface;
use krilla::tagging::{
    Artifact, ArtifactType, ContentTag, Identifier, SpanTag, TableHeaderScope, Tag, TagGroup,
    TagKind, TagTree,
};
use krilla::text::{Font, TextDirection};

use super::struggled_cards::{Column, Sheet};

/// DejaVu Sans Condensed: the server's image has no fonts of its own.
static FONT: &[u8] = include_bytes!("../../fonts/DejaVuSansCondensed.ttf");

// Lengths are in points, 72 to the inch, from a page's top left corner.

/// A4 in landscape.
const PAGE_WIDTH: f32 = 841.89;
const PAGE_HEIGHT: f32 = 595.28;
const MARGIN: f32 = 36.0;

const TITLE_SIZE: f32 = 16.0;
const TITLE_BASELINE: f32 = MARGIN + TITLE_SIZE;

/// The person's name is above the title's line, so however long both are, they
/// never meet.
const NAME_SIZE: f32 = 12.0;
const NAME_BASELINE: f32 = MARGIN - 4.0;

const TABLE_TOP: f32 = TITLE_BASELINE + 18.0;
const TABLE_WIDTH: f32 = PAGE_WIDTH - 2.0 * MARGIN;
const TEXT_SIZE: f32 = 10.0;
const LINE_HEIGHT: f32 = 13.0;
const CELL_PADDING: f32 = 5.0;
const MAX_LINES: usize = 2;
/// Every row has room for the most lines a cell can have, so none is ever split
/// between pages.
const ROW_HEIGHT: f32 = MAX_LINES as f32 * LINE_HEIGHT + 2.0 * CELL_PADDING;
/// The rows below the headings that fit on a page.
const ROWS_PER_PAGE: usize = ((PAGE_HEIGHT - MARGIN - TABLE_TOP) / ROW_HEIGHT) as usize - 1;

/// The PDF file of `sheets`, each on pages of its own.
pub fn render(sheets: &[Sheet]) -> Result<Vec<u8>, KrillaError> {
    let typeface = Typeface::built_in();
    let mut document = Document::new();
    let mut tags = TagTree::new();
    for sheet in sheets {
        for rows in sheet.rows.chunks(ROWS_PER_PAGE) {
            let settings =
                PageSettings::from_wh(PAGE_WIDTH, PAGE_HEIGHT).expect("A4 is a valid page size");
            let mut page = document.start_page_with(settings);
            let mut surface = page.surface();
            tags.push(draw_title(&mut surface, &typeface, &sheet.title));
            if let Some(person) = &sheet.person {
                tags.push(draw_name(&mut surface, &typeface, person));
            }
            tags.push(draw_table(&mut surface, &typeface, sheet.columns, rows));
        }
    }
    document.set_tag_tree(tags);
    document.finish()
}

/// The built-in font, to draw text and to measure it.
struct Typeface {
    font: Font,
    face: ttf_parser::Face<'static>,
}

impl Typeface {
    fn built_in() -> Self {
        Self {
            font: Font::new(FONT.into(), 0).expect("the built-in font is readable"),
            face: ttf_parser::Face::parse(FONT, 0).expect("the built-in font is readable"),
        }
    }

    /// How wide `character` is in text of the size `text_size`.
    fn width(&self, character: char, text_size: f32) -> f32 {
        // A character the font lacks is drawn as its first glyph, an empty box.
        let glyph = self.face.glyph_index(character).unwrap_or_default();
        let advance = self.face.glyph_hor_advance(glyph).unwrap_or_default();
        f32::from(advance) * text_size / f32::from(self.face.units_per_em())
    }
}

/// Draws `title` centred at the top of the page.
fn draw_title(surface: &mut Surface, typeface: &Typeface, title: &str) -> TagGroup {
    let left = |width| (PAGE_WIDTH - width) / 2.0;
    draw_paragraph(surface, typeface, TITLE_BASELINE, TITLE_SIZE, title, left)
}

/// Draws the person's `name` at the top right of the page.
fn draw_name(surface: &mut Surface, typeface: &Typeface, name: &str) -> TagGroup {
    let left = |width| PAGE_WIDTH - MARGIN - width;
    draw_paragraph(surface, typeface, NAME_BASELINE, NAME_SIZE, name, left)
}

/// Draws `text` on `baseline`, cut to one line, which starts where `left` puts a
/// line of its width.
fn draw_paragraph(
    surface: &mut Surface,
    typeface: &Typeface,
    baseline: f32,
    text_size: f32,
    text: &str,
    left: impl Fn(f32) -> f32,
) -> TagGroup {
    let measure = |character| typeface.width(character, text_size);
    let mut paragraph = TagGroup::new(Tag::P);
    for line in fit_lines(text, TABLE_WIDTH, 1, measure) {
        let start = Point::from_xy(left(line.chars().map(measure).sum()), baseline);
        paragraph.push(draw_line(surface, typeface, start, text_size, &line));
    }
    paragraph
}

/// Draws the page's part of a table: the headings of `columns` and `rows`.
fn draw_table(
    surface: &mut Surface,
    typeface: &Typeface,
    columns: &[Column],
    rows: &[Vec<String>],
) -> TagGroup {
    draw_grid(surface, columns, rows.len() + 1);

    let headings = columns.iter().map(|column| column.heading);
    let mut table = TagGroup::new(Tag::Table);
    table.push(draw_row(surface, typeface, columns, 0, headings, || {
        Tag::TH(TableHeaderScope::Column).into()
    }));
    for (row, cells) in (1..).zip(rows) {
        let cells = cells.iter().map(String::as_str);
        table.push(draw_row(surface, typeface, columns, row, cells, || {
            Tag::TD.into()
        }));
    }
    table
}

/// Draws the lines of a table of `rows` rows, and the background that tells the
/// headings' row apart. They are decoration, which the tags leave out.
fn draw_grid(surface: &mut Surface, columns: &[Column], rows: usize) {
    surface.start_tagged(ContentTag::Artifact(Artifact::with_kind(
        ArtifactType::Layout,
    )));

    let mut background = PathBuilder::new();
    if let Some(headings) = Rect::from_xywh(MARGIN, TABLE_TOP, TABLE_WIDTH, ROW_HEIGHT) {
        background.push_rect(headings);
    }
    surface.set_stroke(None);
    surface.set_fill(Some(Fill {
        paint: luma::Color::new(225).into(),
        ..Fill::default()
    }));
    if let Some(background) = background.finish() {
        surface.draw_path(&background);
    }

    let mut lines = PathBuilder::new();
    for row in 0..=rows {
        lines.move_to(MARGIN, row_top(row));
        lines.line_to(MARGIN + TABLE_WIDTH, row_top(row));
    }
    for column in 0..=columns.len() {
        lines.move_to(column_left(columns, column), row_top(0));
        lines.line_to(column_left(columns, column), row_top(rows));
    }
    surface.set_fill(None);
    surface.set_stroke(Some(Stroke {
        width: 0.5,
        ..Stroke::default()
    }));
    if let Some(lines) = lines.finish() {
        surface.draw_path(&lines);
    }

    surface.end_tagged();
}

/// Where the row `row` of a table starts; the headings are its row 0.
fn row_top(row: usize) -> f32 {
    TABLE_TOP + row as f32 * ROW_HEIGHT
}

/// Where the column `column` of a table starts.
fn column_left(columns: &[Column], column: usize) -> f32 {
    let before: f32 = columns[..column].iter().map(|it| it.share).sum();
    MARGIN + before * TABLE_WIDTH
}

/// Draws the text of each of the `cells` of the row `row`, tagged with
/// `cell_tag`.
fn draw_row<'a>(
    surface: &mut Surface,
    typeface: &Typeface,
    columns: &[Column],
    row: usize,
    cells: impl Iterator<Item = &'a str>,
    cell_tag: impl Fn() -> TagKind,
) -> TagGroup {
    let measure = |character| typeface.width(character, TEXT_SIZE);
    let mut table_row = TagGroup::new(Tag::TR);
    for (index, (column, text)) in columns.iter().zip(cells).enumerate() {
        let left = column_left(columns, index) + CELL_PADDING;
        let width = column.share * TABLE_WIDTH - 2.0 * CELL_PADDING;
        let mut lines = fit_lines(text, width, MAX_LINES, measure);
        if lines.is_empty() {
            // A cell without any content would be missing from the structure.
            lines.push(String::new());
        }
        let mut cell = TagGroup::new(cell_tag());
        for (number, line) in lines.iter().enumerate() {
            let baseline = row_top(row) + CELL_PADDING + TEXT_SIZE + number as f32 * LINE_HEIGHT;
            let start = Point::from_xy(left, baseline);
            cell.push(draw_line(surface, typeface, start, TEXT_SIZE, line));
        }
        table_row.push(cell);
    }
    table_row
}

/// Draws one line of black text from `start` on its baseline, to be put into
/// the tag it belongs to.
fn draw_line(
    surface: &mut Surface,
    typeface: &Typeface,
    start: Point,
    text_size: f32,
    line: &str,
) -> Identifier {
    let content = surface.start_tagged(ContentTag::Span(SpanTag::empty()));
    if !line.is_empty() {
        surface.set_stroke(None);
        surface.set_fill(Some(Fill::default()));
        let font = typeface.font.clone();
        surface.draw_text(start, font, text_size, line, false, TextDirection::Auto);
    }
    surface.end_tagged();
    content
}

/// `text` in at most `max_lines` lines no wider than `width`, when each
/// character is as wide as `measure` says. Lines break between words, and only
/// inside a word that is wider than a line on its own. A text that needs more
/// lines is cut after the last character that leaves room for "...". White
/// space of any length counts as one space.
fn fit_lines(
    text: &str,
    width: f32,
    max_lines: usize,
    measure: impl Fn(char) -> f32,
) -> Vec<String> {
    const ELLIPSIS: &str = "...";
    let ellipsis_width: f32 = ELLIPSIS.chars().map(&measure).sum();

    let text = text.split_whitespace().collect::<Vec<_>>().join(" ");
    let mut rest = text.as_str();
    let mut lines = Vec::new();
    while !rest.is_empty() {
        let fitting = fitting_prefix(rest, width, &measure);
        if fitting == rest {
            lines.push(rest.to_owned());
            break;
        }
        if lines.len() + 1 == max_lines {
            let kept = fitting_prefix(rest, width - ellipsis_width, &measure);
            lines.push(format!("{}{ELLIPSIS}", kept.trim_end()));
            break;
        }
        let line = if rest[fitting.len()..].starts_with(' ') {
            fitting
        } else if let Some((whole_words, _)) = fitting.rsplit_once(' ') {
            whole_words
        } else if fitting.is_empty() {
            // Not even one character fits; without it there would be no end.
            &rest[..rest.chars().next().map_or(0, char::len_utf8)]
        } else {
            fitting
        };
        lines.push(line.to_owned());
        rest = rest[line.len()..].trim_start();
    }
    lines
}

/// As much of the start of `text` as is no wider than `width`.
fn fitting_prefix(text: &str, width: f32, measure: impl Fn(char) -> f32) -> &str {
    let mut used = 0.0;
    let end = text.char_indices().find(|(_, character)| {
        used += measure(*character);
        used > width
    });
    end.map_or(text, |(index, _)| &text[..index])
}

#[cfg(test)]
mod tests {
    use super::fit_lines;

    #[test]
    fn fits_text_into_lines() {
        // Every character is one wide, except the wide "W" and the narrow "i".
        let measure = |character| match character {
            'W' => 2.0,
            'i' => 0.5,
            _ => 1.0,
        };
        let cases: [(&str, &str, usize, &[&str]); 15] = [
            ("no text", "", 2, &[]),
            ("only white space", " \n ", 2, &[]),
            ("a text as wide as a line", "das Haus a", 2, &["das Haus a"]),
            (
                "a break between words",
                "das Haus am See",
                2,
                &["das Haus", "am See"],
            ),
            (
                "a word that ends with the line",
                "das Hausam See",
                2,
                &["das Hausam", "See"],
            ),
            ("white space in a text", "das\n  Haus", 2, &["das Haus"]),
            ("wide characters", "WWWW WW", 2, &["WWWW", "WW"]),
            (
                "narrow characters",
                "iiiiiiii iiiiii",
                2,
                &["iiiiiiii iiiiii"],
            ),
            (
                "a word wider than a line",
                "Donaudampfschiff",
                2,
                &["Donaudampf", "schiff"],
            ),
            (
                "a word wider than a line after another",
                "am Donaudampfer",
                2,
                &["am", "Donauda..."],
            ),
            (
                "two full lines",
                "das Haus a das Haus b",
                2,
                &["das Haus a", "das Haus b"],
            ),
            (
                "a cut inside a word",
                "das Haus am Ende der Straße",
                2,
                &["das Haus", "am Ende..."],
            ),
            (
                "a cut between words",
                "das Haus am See der Straße",
                2,
                &["das Haus", "am See..."],
            ),
            (
                "a cut of the only line",
                "das Haus am See",
                1,
                &["das Hau..."],
            ),
            (
                "letters of several bytes",
                "őűőűőűőűőűőű",
                1,
                &["őűőűőűő..."],
            ),
        ];
        for (name, text, max_lines, expected) in cases {
            assert_eq!(
                fit_lines(text, 10.0, max_lines, measure),
                expected,
                "{name}"
            );
        }
    }

    #[test]
    fn breaks_lines_narrower_than_a_character() {
        assert_eq!(fit_lines("abc", 0.5, 3, |_| 1.0), ["a", "b", "..."]);
    }
}
