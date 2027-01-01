//! The areas of PDF pages and page images that cards were created from.

use diesel::{
    ExpressionMethods, Insertable, NullableExpressionMethods, QueryDsl, Queryable, Selectable,
    SelectableHelper,
};
use diesel_async::{AsyncConnection, AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::{documents, extraction_regions, sources};

/// Where an area is on its page: its left top corner and its size, from the page's top
/// left corner. They are in points on a page of a PDF, and shares of the picture's
/// width and height on a page image.
#[derive(Clone, Copy, Insertable, PartialEq, Queryable, Selectable)]
#[diesel(table_name = extraction_regions)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct RememberedArea {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

/// An area and the page it is on.
#[derive(Clone, Copy, Insertable, PartialEq, Queryable)]
#[diesel(table_name = extraction_regions)]
pub struct AreaOnPage {
    pub document_id: i32,
    pub page_number: i32,
    #[diesel(embed)]
    pub area: RememberedArea,
}

/// Remembers the `areas` of the source `source_id`, each once, also when it is
/// given twice or was remembered before. Without such a source, nothing is found.
pub async fn remember_areas(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    areas: &[AreaOnPage],
) -> diesel::QueryResult<()> {
    conn.transaction(async |conn| {
        // Locked, so no other request can remember the same areas at the same time.
        sources::table
            .find(source_id)
            .select(sources::id)
            .for_update()
            .first::<String>(conn)
            .await?;
        let mut remembered: Vec<AreaOnPage> = extraction_regions::table
            .filter(extraction_regions::source_id.eq(source_id))
            .filter(extraction_regions::document_id.is_not_null())
            .select((
                extraction_regions::document_id.assume_not_null(),
                extraction_regions::page_number,
                RememberedArea::as_select(),
            ))
            .load(conn)
            .await?;
        let first_new = remembered.len();
        for area in areas {
            if !remembered.contains(area) {
                remembered.push(*area);
            }
        }
        let new: Vec<_> = remembered[first_new..]
            .iter()
            .map(|area| (extraction_regions::source_id.eq(source_id), area))
            .collect();
        diesel::insert_into(extraction_regions::table)
            .values(new)
            .execute(conn)
            .await?;
        Ok(())
    })
    .await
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

/// Forgets the areas on every page of the file `file_name`, in all sources that
/// have it.
pub async fn forget_areas(
    conn: &mut AsyncPgConnection,
    file_name: &str,
) -> diesel::QueryResult<()> {
    let its_documents = documents::table
        .filter(documents::file_name.eq(file_name))
        .select(documents::id.nullable());
    diesel::delete(
        extraction_regions::table.filter(extraction_regions::document_id.eq_any(its_documents)),
    )
    .execute(conn)
    .await?;
    Ok(())
}

/// Forgets the areas on the documents with the identifiers `document_ids`.
pub async fn forget_areas_of(
    conn: &mut AsyncPgConnection,
    document_ids: &[i32],
) -> diesel::QueryResult<()> {
    diesel::delete(
        extraction_regions::table.filter(extraction_regions::document_id.eq_any(document_ids)),
    )
    .execute(conn)
    .await?;
    Ok(())
}
