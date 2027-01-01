//! The areas of the PDFs' pages that cards were created from.

use diesel::{ExpressionMethods, QueryDsl, Queryable, Selectable, SelectableHelper};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::extraction_regions;

/// Where an area is on its page: its left top corner and its size, in points from
/// the page's top left corner.
#[derive(Queryable, Selectable)]
#[diesel(table_name = extraction_regions)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct RememberedArea {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

/// The areas remembered on the page `page` of the document `document_id`, in the
/// order they were remembered.
pub async fn areas_on(
    conn: &mut AsyncPgConnection,
    document_id: i32,
    page: i32,
) -> diesel::QueryResult<Vec<RememberedArea>> {
    extraction_regions::table
        .filter(extraction_regions::document_id.eq(document_id))
        .filter(extraction_regions::page_number.eq(page))
        .order(extraction_regions::id)
        .select(RememberedArea::as_select())
        .load(conn)
        .await
}
