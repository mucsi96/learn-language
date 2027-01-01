//! Where an area is on its page, whatever the page is made of.

use serde::{Deserialize, Serialize};

use crate::documents::RememberedArea;

/// A part of a page that is not empty.
#[derive(Clone, Copy, Deserialize, Serialize)]
#[serde(try_from = "Edges")]
pub struct Area(Edges);

/// The edges of an area, from the top left corner of its page as it is shown. On a
/// page of a PDF they are in points, in the precision of the page's own size. On a
/// page image they are shares of the picture's width and height, from 0 to 1.
#[derive(Clone, Copy, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct Edges {
    pub left: f32,
    pub top: f32,
    pub right: f32,
    pub bottom: f32,
}

impl Area {
    pub fn edges(self) -> Edges {
        self.0
    }

    /// Whether it does not reach beyond a page of this size.
    pub fn is_within(self, width: f32, height: f32) -> bool {
        let Self(edges) = self;
        edges.left >= 0.0 && edges.top >= 0.0 && edges.right <= width && edges.bottom <= height
    }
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
#[derive(Clone, Copy)]
pub struct PlacedArea {
    /// The number of its page, from 1.
    pub page: i32,
    pub area: Area,
}
