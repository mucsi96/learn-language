//! Joins the glyphs of a page to the pieces of text a reader sees: the words of
//! a line up to a wide gap, such as the one between two columns.

use std::f64::consts::PI;

use serde::Serialize;

/// Glyphs whose baselines are at most this far apart are on one line. This and
/// the lengths below are in font sizes.
const LINE_TOLERANCE: f64 = 0.3;
/// A wider gap between two glyphs starts a new piece.
const PIECE_GAP: f64 = 1.0;
/// A wider gap between two glyphs is a space, even without a blank glyph.
const WORD_GAP: f64 = 0.2;
/// The same glyph again within this distance only makes the first one bolder.
/// It is less than half the width of the narrowest letters.
const REPRINT_DISTANCE: f64 = 0.1;

/// Directions are told apart in tenths of a degree.
const DIRECTIONS_PER_DEGREE: f64 = 10.0;
const FULL_TURN: i32 = 3600;

/// A printed character, or several printed as one, such as a ligature. Lengths
/// are in points, from the page's top left corner.
#[derive(Clone, Debug)]
pub struct Glyph {
    pub text: String,
    /// The start of its baseline.
    pub x: f64,
    pub y: f64,
    /// How far it moves the text on.
    pub advance: f64,
    /// The font size.
    pub size: f64,
    /// The direction of its baseline in degrees, clockwise; 0 is to the right.
    pub angle: f64,
}

/// A piece of text on one line. Lengths are in points, from the page's top left
/// corner.
#[derive(Debug, PartialEq, Serialize)]
pub struct Piece {
    text: String,
    /// The start of its baseline.
    x: f64,
    y: f64,
    width: f64,
    /// The font size of its first glyph.
    size: f64,
    /// The direction of its baseline in degrees, clockwise; 0 is to the right.
    angle: f64,
}

/// The pieces of text that `glyphs` form on a page of the given size, line by
/// line from top to bottom and each line from its start. Blank pieces and glyphs
/// outside the page are left out.
pub fn join(glyphs: Vec<Glyph>, page_width: f64, page_height: f64) -> Vec<Piece> {
    let on_page = glyphs.into_iter().filter(|glyph| {
        (0.0..=page_width).contains(&glyph.x) && (0.0..=page_height).contains(&glyph.y)
    });
    let mut lines: Vec<Vec<Piece>> = lines(on_page.map(LineGlyph::from).collect())
        .into_iter()
        .map(pieces)
        .filter(|pieces| !pieces.is_empty())
        .collect();
    lines.sort_by(|a, b| {
        let (a, b) = (&a[0], &b[0]);
        a.y.total_cmp(&b.y).then(a.x.total_cmp(&b.x))
    });
    lines.into_iter().flatten().collect()
}

/// A glyph with its place relative to its own direction, which glyphs of one line
/// share.
struct LineGlyph {
    glyph: Glyph,
    /// Its direction, from 0 to `FULL_TURN`.
    direction: i32,
    /// How far along the direction it starts.
    start: f64,
    /// How far its baseline is from the page's corner, across the direction.
    baseline: f64,
}

impl From<Glyph> for LineGlyph {
    fn from(glyph: Glyph) -> Self {
        let direction =
            ((glyph.angle * DIRECTIONS_PER_DEGREE).round() as i32).rem_euclid(FULL_TURN);
        let (sin, cos) = (f64::from(direction) * 2.0 * PI / f64::from(FULL_TURN)).sin_cos();
        Self {
            direction,
            start: glyph.x * cos + glyph.y * sin,
            baseline: glyph.y * cos - glyph.x * sin,
            glyph,
        }
    }
}

impl LineGlyph {
    fn end(&self) -> f64 {
        self.start + self.glyph.advance
    }

    fn is_blank(&self) -> bool {
        self.glyph.text.trim().is_empty()
    }

    fn is_on_line_of(&self, other: &Self) -> bool {
        let size = self.glyph.size.min(other.glyph.size);
        self.direction == other.direction
            && (self.baseline - other.baseline).abs() <= LINE_TOLERANCE * size
    }

    fn is_reprint_of(&self, previous: &Self) -> bool {
        self.glyph.text == previous.glyph.text
            && self.start - previous.start <= REPRINT_DISTANCE * previous.glyph.size
    }

    /// The piece this glyph starts.
    fn piece(&self) -> Piece {
        Piece {
            text: self.glyph.text.clone(),
            x: self.glyph.x,
            y: self.glyph.y,
            width: self.glyph.advance,
            size: self.glyph.size,
            angle: f64::from(self.direction) / DIRECTIONS_PER_DEGREE,
        }
    }
}

/// The glyphs of each line, sorted along it.
fn lines(mut glyphs: Vec<LineGlyph>) -> Vec<Vec<LineGlyph>> {
    glyphs.sort_by(|a, b| {
        let by_direction = a.direction.cmp(&b.direction);
        by_direction.then(a.baseline.total_cmp(&b.baseline))
    });
    let mut lines: Vec<Vec<LineGlyph>> = Vec::new();
    for glyph in glyphs {
        match lines.last_mut() {
            Some(line) if glyph.is_on_line_of(&line[0]) => line.push(glyph),
            _ => lines.push(vec![glyph]),
        }
    }
    for line in &mut lines {
        line.sort_by(|a, b| a.start.total_cmp(&b.start));
    }
    lines
}

/// The pieces of a line, whose glyphs are sorted along it.
fn pieces(line: Vec<LineGlyph>) -> Vec<Piece> {
    let mut pieces: Vec<Piece> = Vec::new();
    let mut previous: Option<LineGlyph> = None;
    // Blank glyphs only leave this mark. The gap is measured between the glyphs
    // around them, so columns set apart with many spaces are split, too.
    let mut after_blank = false;
    for glyph in line {
        if glyph.is_blank() {
            after_blank = true;
            continue;
        }
        match (&previous, pieces.last_mut()) {
            (Some(previous), _) if glyph.is_reprint_of(previous) => continue,
            (Some(previous), Some(piece))
                if glyph.start - previous.end() <= PIECE_GAP * previous.glyph.size =>
            {
                let gap = glyph.start - previous.end();
                if after_blank || gap > WORD_GAP * previous.glyph.size {
                    piece.text.push(' ');
                }
                piece.text.push_str(&glyph.glyph.text);
                piece.width += glyph.end() - previous.end();
            }
            _ => pieces.push(glyph.piece()),
        }
        previous = Some(glyph);
        after_blank = false;
    }
    pieces
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A4 in portrait.
    const PAGE: (f64, f64) = (595.0, 842.0);
    const SIZE: f64 = 10.0;
    /// Every glyph moves the text on by half its size.
    const ADVANCE: f64 = 5.0;

    /// The glyphs of `text`, printed from (`x`, `y`) in the direction `angle`.
    fn printed(text: &str, x: f64, y: f64, angle: f64) -> Vec<Glyph> {
        let (sin, cos) = angle.to_radians().sin_cos();
        text.chars()
            .enumerate()
            .map(|(index, character)| Glyph {
                text: character.to_string(),
                x: x + index as f64 * ADVANCE * cos,
                y: y + index as f64 * ADVANCE * sin,
                advance: ADVANCE,
                size: SIZE,
                angle,
            })
            .collect()
    }

    fn across(text: &str, x: f64, y: f64) -> Vec<Glyph> {
        printed(text, x, y, 0.0)
    }

    fn join_on_page(glyphs: Vec<Glyph>) -> Vec<Piece> {
        join(glyphs, PAGE.0, PAGE.1)
    }

    fn texts(glyphs: Vec<Glyph>) -> Vec<String> {
        join_on_page(glyphs)
            .into_iter()
            .map(|piece| piece.text)
            .collect()
    }

    #[test]
    fn a_piece_has_the_place_and_width_of_its_text() {
        let pieces = join_on_page(across("die Abfahrt", 60.0, 142.0));

        assert_eq!(
            pieces,
            [Piece {
                text: "die Abfahrt".into(),
                x: 60.0,
                y: 142.0,
                width: 55.0,
                size: 10.0,
                angle: 0.0,
            }]
        );
    }

    #[test]
    fn joins_the_glyphs_of_a_line_up_to_a_wide_gap() {
        // "ab" ends at 70, so the gap to a text is its start less 70.
        let cases: [(&str, Vec<Glyph>, &[&str]); 11] = [
            ("columns", across("cd", 80.1, 100.0), &["ab", "cd"]),
            ("just no column", across("cd", 80.0, 100.0), &["ab cd"]),
            ("a word gap", across("cd", 72.1, 100.0), &["ab cd"]),
            ("just no word gap", across("cd", 72.0, 100.0), &["abcd"]),
            ("kerned", across("cd", 69.0, 100.0), &["abcd"]),
            ("a blank glyph", across(" cd", 70.0, 100.0), &["ab cd"]),
            ("two blank glyphs", across("  cd", 70.0, 100.0), &["ab cd"]),
            (
                "columns set with spaces",
                across("   cd", 70.0, 100.0),
                &["ab", "cd"],
            ),
            ("blank at the end", across("   ", 70.0, 100.0), &["ab"]),
            ("slightly lower", across("cd", 70.0, 103.0), &["abcd"]),
            ("the next line", across("cd", 70.0, 103.1), &["ab", "cd"]),
        ];

        for (case, more, expected) in cases {
            let glyphs = [across("ab", 60.0, 100.0), more].concat();
            assert_eq!(texts(glyphs), expected, "{case}");
        }
    }

    #[test]
    fn text_printed_twice_is_read_once() {
        let cases: [(&str, f64, f64, &str); 4] = [
            ("at the same place", 60.0, 100.0, "Hallo"),
            ("a little further", 60.5, 100.0, "Hallo"),
            ("a little further and lower", 60.5, 100.5, "Hallo"),
            ("as another word", 85.0, 100.0, "HalloHallo"),
        ];

        for (case, x, y, expected) in cases {
            let glyphs = [across("Hallo", 60.0, 100.0), across("Hallo", x, y)].concat();
            assert_eq!(texts(glyphs), [expected], "{case}");
        }
    }

    #[test]
    fn text_at_an_angle_is_a_piece_of_its_own() {
        for angle in [90.0, 180.0, 270.0, 45.0, 0.5] {
            let glyphs = [
                printed("die Abfahrt", 300.0, 400.0, angle),
                across("Zug", 300.0, 500.0),
            ]
            .concat();

            let pieces = join_on_page(glyphs);

            assert_eq!(pieces.len(), 2, "{angle}");
            let Piece {
                text,
                x,
                y,
                width,
                angle: direction,
                ..
            } = &pieces[0];
            assert_eq!(text, "die Abfahrt", "{angle}");
            assert_eq!((*x, *y, *direction), (300.0, 400.0, angle));
            assert!((width - 55.0).abs() < 1e-9, "{angle}: {width}");
        }
    }

    #[test]
    fn a_direction_is_never_negative() {
        for (angle, expected) in [(-90.0, 270.0), (-180.0, 180.0), (-0.01, 0.0)] {
            let pieces = join_on_page(printed("Zug", 300.0, 400.0, angle));

            assert_eq!(pieces.len(), 1, "{angle}");
            assert_eq!(pieces[0].angle, expected);
        }
    }

    #[test]
    fn blank_and_outside_glyphs_are_left_out() {
        let cases = [
            ("blank", across(" \u{a0} ", 60.0, 100.0)),
            ("left of the page", across("a", -0.1, 100.0)),
            ("right of the page", across("a", 595.1, 100.0)),
            ("above the page", across("a", 60.0, -0.1)),
            ("below the page", across("a", 60.0, 842.1)),
            ("nowhere", across("a", f64::NAN, 100.0)),
        ];

        for (case, glyphs) in cases {
            assert!(join_on_page(glyphs).is_empty(), "{case}");
        }
    }

    #[test]
    fn pieces_are_ordered_from_top_to_bottom_then_from_left_to_right() {
        let glyphs = [
            across("Seite 9", 280.0, 800.0),
            // Printed slightly higher than the word it belongs to.
            across("Vor der Abfahrt", 220.0, 141.0),
            across("die Abfahrt", 60.0, 142.0),
            across("A", 500.0, 40.0),
        ]
        .concat();

        assert_eq!(
            texts(glyphs),
            ["A", "die Abfahrt", "Vor der Abfahrt", "Seite 9"]
        );
    }
}
