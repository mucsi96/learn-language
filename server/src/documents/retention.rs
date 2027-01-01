//! Which uploaded files are kept when the service starts.

use diesel::dsl::exists;
use diesel::{ExpressionMethods, QueryDsl};
use diesel_async::RunQueryDsl;

use crate::db::DbPool;
use crate::error::AppError;
use crate::schema::learn_language::{document_files, documents};

/// Removes every uploaded file that no source has for good.
/// While no source has any document, neither a PDF nor a page image, it removes
/// none, so that a start with missing sources does not destroy the uploads. Page
/// images need no such care: they are deleted together with their source.
pub async fn remove_unused_documents(pool: &DbPool) -> Result<(), AppError> {
    let mut conn = pool.get().await?;
    let removed = diesel::delete(
        document_files::table
            .filter(exists(documents::table.select(documents::id)))
            .filter(
                document_files::file_name.ne_all(documents::table.select(documents::file_name)),
            ),
    )
    .execute(&mut conn)
    .await?;
    if removed > 0 {
        tracing::info!(removed, "removed unused documents");
    }
    Ok(())
}
