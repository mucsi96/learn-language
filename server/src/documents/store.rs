use diesel::dsl::exists;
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
