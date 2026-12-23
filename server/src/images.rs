//! The stored example images (legacy `ImageController`).

use axum::Router;
use axum::extract::State;
use axum::http::header;
use axum::response::IntoResponse;
use axum::routing::get;

use crate::auth::ReadDecks;
use crate::error::AppError;
use crate::extract::Path;
use crate::{AppState, StorageDirectory};

pub fn routes() -> Router<AppState> {
    Router::new().route("/image/{id}", get(image))
}

/// Legacy fails every request whose file would land outside the storage
/// directory with a `RuntimeException` (500).
#[derive(Debug, thiserror::Error)]
#[error("image id {0:?} is not a plain file name")]
struct UnsafeImageId(String);

async fn image(
    _: ReadDecks,
    State(storage): State<StorageDirectory>,
    Path(id): Path<String>,
) -> Result<impl IntoResponse, AppError> {
    // The path segment arrives percent-decoded, so `..%2Fx` is `../x` here.
    if !is_plain_file_name(&id) {
        return Err(AppError::internal(UnsafeImageId(id)));
    }
    let path = storage.0.join("images").join(format!("{id}.webp"));
    let bytes = tokio::fs::read(&path).await.map_err(AppError::internal)?;
    Ok((
        [
            (header::CONTENT_TYPE, "image/webp"),
            (header::CACHE_CONTROL, "public, max-age=31536000, immutable"),
        ],
        bytes,
    ))
}

/// No separator and no NUL: `<id>.webp` is then a single file name that is
/// never `.` or `..`, so it stays inside the images directory.
fn is_plain_file_name(id: &str) -> bool {
    !id.contains(['/', '\\', '\0'])
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_a_uuid() {
        assert!(is_plain_file_name("0b6a4c1e-7d9f-4a53-9a4e-2f1c3b5d6e7f"));
    }

    #[test]
    fn accepts_dots_without_separators() {
        assert!(is_plain_file_name(".."));
    }

    #[test]
    fn rejects_separators_and_nul() {
        for id in ["../secret", "..\\secret", "a/b", "secret\0"] {
            assert!(!is_plain_file_name(id), "{id:?}");
        }
    }
}
