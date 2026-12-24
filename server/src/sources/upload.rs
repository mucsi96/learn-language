//! Uploading a source's PDF (legacy `POST /api/source/upload` and
//! `FileStorageService.saveFile`).

use std::path::{Component, Path, PathBuf};

use axum::Json;
use axum::extract::State;
use serde::Serialize;

use crate::StorageDirectory;
use crate::auth::CreateDeck;
use crate::error::AppError;
use crate::extract::Multipart;

/// Legacy `spring.servlet.multipart.max-request-size: 10MB`.
pub const MAX_UPLOAD_BYTES: usize = 10 * 1024 * 1024;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Uploaded {
    file_name: String,
    detail: &'static str,
}

/// A stored file name that resolves outside the storage directory, which
/// legacy fails with a `RuntimeException` (500).
#[derive(Debug, thiserror::Error)]
#[error("file path {0:?} leaves the storage directory")]
struct OutsideStorage(String);

pub async fn upload(
    _: CreateDeck,
    State(storage): State<StorageDirectory>,
    Multipart(mut multipart): Multipart,
) -> Result<Json<Uploaded>, AppError> {
    while let Some(field) = multipart.next_field().await? {
        if field.name() != Some("file") {
            continue;
        }
        // A part without a file name is not a file for legacy either.
        let file_name = field.file_name().ok_or(AppError::BadRequest)?.to_owned();
        if !file_name.to_lowercase().ends_with(".pdf") {
            return Err(AppError::Invalid("Only PDF files are allowed"));
        }
        let bytes = field.bytes().await?;
        let relative = format!("sources/{file_name}");
        let path = storage_path(&storage.0, &relative)
            .ok_or_else(|| AppError::internal(OutsideStorage(relative)))?;
        if let Some(parent) = path.parent() {
            tokio::fs::create_dir_all(parent)
                .await
                .map_err(AppError::internal)?;
        }
        tokio::fs::write(&path, bytes)
            .await
            .map_err(AppError::internal)?;
        return Ok(Json(Uploaded {
            file_name,
            detail: "File uploaded successfully",
        }));
    }
    Err(AppError::BadRequest)
}

/// Legacy `resolveFilePath`: the storage directory made absolute and
/// normalized, `relative` resolved against it and normalized, and `None`
/// unless the result still starts with the directory. Lexical, as Java's
/// `Path.normalize()`: no symbolic link is followed.
pub fn storage_path(root: &Path, relative: &str) -> Option<PathBuf> {
    let root = normalize(&std::path::absolute(root).ok()?);
    let path = normalize(&root.join(relative));
    path.starts_with(&root).then_some(path)
}

/// Drops `.` and resolves `..` against the preceding component; `..` at the
/// file system root stays at the root, as in Java.
fn normalize(path: &Path) -> PathBuf {
    let mut normalized = PathBuf::new();
    for component in path.components() {
        match component {
            Component::CurDir => {}
            Component::ParentDir => {
                if !normalized.pop() {
                    normalized.push(component);
                }
            }
            other => normalized.push(other),
        }
    }
    normalized
}

#[cfg(test)]
mod tests {
    use super::*;

    const ROOT: &str = "/storage";

    fn resolved(relative: &str) -> Option<PathBuf> {
        storage_path(Path::new(ROOT), relative)
    }

    #[test]
    fn a_plain_name_lands_in_sources() {
        assert_eq!(
            resolved("sources/a.pdf"),
            Some(PathBuf::from("/storage/sources/a.pdf"))
        );
    }

    #[test]
    fn one_level_up_stays_inside_at_the_root() {
        assert_eq!(
            resolved("sources/../up.pdf"),
            Some(PathBuf::from("/storage/up.pdf"))
        );
    }

    #[test]
    fn two_levels_up_leave_the_storage_directory() {
        assert_eq!(resolved("sources/../../x.pdf"), None);
        assert_eq!(resolved("sources/../../../../../../x.pdf"), None);
    }

    #[test]
    fn coming_back_into_the_storage_directory_is_inside() {
        assert_eq!(
            resolved("sources/../../storage/x.pdf"),
            Some(PathBuf::from("/storage/x.pdf"))
        );
        assert_eq!(resolved("sources/../../storage-other/x.pdf"), None);
    }

    #[test]
    fn an_absolute_name_stays_below_sources() {
        assert_eq!(
            resolved("sources//etc/x.pdf"),
            Some(PathBuf::from("/storage/sources/etc/x.pdf"))
        );
    }

    #[test]
    fn an_absolute_path_leaves_the_storage_directory() {
        assert_eq!(resolved("/etc/x.pdf"), None);
    }

    #[test]
    fn dots_are_dropped() {
        assert_eq!(
            resolved("sources/./a/../b.pdf"),
            Some(PathBuf::from("/storage/sources/b.pdf"))
        );
    }

    #[test]
    fn a_relative_or_unnormalized_root_is_resolved_first() {
        let current = std::env::current_dir().unwrap();
        assert_eq!(
            storage_path(Path::new("storage"), "sources/a.pdf"),
            Some(current.join("storage/sources/a.pdf"))
        );
        assert_eq!(
            storage_path(Path::new("/data/./storage/"), "sources/../up.pdf"),
            Some(PathBuf::from("/data/storage/up.pdf"))
        );
        assert_eq!(
            storage_path(Path::new("/data/x/../storage"), "sources/a.pdf"),
            Some(PathBuf::from("/data/storage/sources/a.pdf"))
        );
    }
}
