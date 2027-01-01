use diesel::dsl::exists;
use diesel::upsert::excluded;
use diesel::{
    ExpressionMethods, OptionalExtension, QueryDsl, Queryable, Selectable, SelectableHelper,
};
use diesel_async::{AsyncConnection, AsyncPgConnection, RunQueryDsl};

use super::areas::forget_areas;
use crate::schema::learn_language::{document_files, documents};

/// Stores a file under its name. A file that has the name already gets the new
/// content, for every source it belongs to. The areas remembered on its pages are
/// then forgotten, as they were places of the earlier content.
pub async fn save_file(
    conn: &mut AsyncPgConnection,
    file_name: &str,
    data: &[u8],
) -> diesel::QueryResult<()> {
    // Imported here only, as the queries below filter with `QueryDsl`.
    use diesel::query_dsl::methods::FilterDsl;

    conn.transaction(async |conn| {
        // Storing the content a file already has changes no row.
        let changed = diesel::insert_into(document_files::table)
            .values((
                document_files::file_name.eq(file_name),
                document_files::data.eq(data),
            ))
            .on_conflict(document_files::file_name)
            .do_update()
            .set(document_files::data.eq(excluded(document_files::data)))
            .filter(document_files::data.ne(excluded(document_files::data)))
            .execute(conn)
            .await?;
        if changed > 0 {
            forget_areas(conn, file_name).await?;
        }
        Ok(())
    })
    .await
}

/// Whether a file has been stored under the name `file_name`.
pub async fn file_exists(
    conn: &mut AsyncPgConnection,
    file_name: &str,
) -> diesel::QueryResult<bool> {
    diesel::select(exists(document_files::table.find(file_name)))
        .get_result(conn)
        .await
}

/// Gives the source `source_id` the file `file_name`, after those it already
/// has, unless it is one of them. The caller holds a lock on the source.
pub async fn attach(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    file_name: &str,
) -> diesel::QueryResult<()> {
    let attached: bool = diesel::select(exists(
        documents::table
            .filter(documents::source_id.eq(source_id))
            .filter(documents::file_name.eq(file_name)),
    ))
    .get_result(conn)
    .await?;
    if !attached {
        diesel::insert_into(documents::table)
            .values((
                documents::source_id.eq(source_id),
                documents::file_name.eq(file_name),
            ))
            .execute(conn)
            .await?;
    }
    Ok(())
}

/// A PDF of a source.
#[derive(Clone, Queryable, Selectable)]
#[diesel(table_name = documents)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct Document {
    pub id: i32,
    pub file_name: String,
}

/// The PDFs of the source `source_id`, in the order they were added. Only its page
/// images have a page number: it keeps them when it becomes a PDF source.
pub async fn of_source(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> diesel::QueryResult<Vec<Document>> {
    documents::table
        .filter(documents::source_id.eq(source_id))
        .filter(documents::page_number.is_null())
        .order(documents::id)
        .select(Document::as_select())
        .load(conn)
        .await
}

/// The content of the file `file_name`, if one has been stored under that name.
pub async fn content(
    conn: &mut AsyncPgConnection,
    file_name: &str,
) -> diesel::QueryResult<Option<Vec<u8>>> {
    document_files::table
        .find(file_name)
        .select(document_files::data)
        .first(conn)
        .await
        .optional()
}
