use diesel::{ExpressionMethods, JoinOnDsl, OptionalExtension, QueryDsl};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::schema::learn_language::{document_files, documents};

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
