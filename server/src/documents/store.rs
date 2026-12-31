use diesel::upsert::excluded;
use diesel::{ExpressionMethods, JoinOnDsl, OptionalExtension, QueryDsl};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::{document_files, documents};

/// Stores a file under its name. A file that has the name already gets the new
/// content, for every source it belongs to.
pub async fn save_file(
    conn: &mut AsyncPgConnection,
    file_name: &str,
    data: &[u8],
) -> diesel::QueryResult<()> {
    diesel::insert_into(document_files::table)
        .values((
            document_files::file_name.eq(file_name),
            document_files::data.eq(data),
        ))
        .on_conflict(document_files::file_name)
        .do_update()
        .set(document_files::data.eq(excluded(document_files::data)))
        .execute(conn)
        .await?;
    Ok(())
}

/// The content of the first PDF of the source `source_id`, or none when there is
/// no such source or it has no PDF.
pub async fn first_of_source(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> diesel::QueryResult<Option<Vec<u8>>> {
    documents::table
        .inner_join(document_files::table.on(document_files::file_name.eq(documents::file_name)))
        .filter(documents::source_id.eq(source_id))
        .order(documents::id)
        .select(document_files::data)
        .first(conn)
        .await
        .optional()
}
