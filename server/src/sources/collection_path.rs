//! The folder in the story storage an audio collection's stories are in.

use serde::Deserialize;

/// One or more folder names, each followed by "/", such as
/// "stories/teil-2/". A name has only lower-case letters a-z and digits, in
/// parts joined by single hyphens, so it can't lead out of the storage.
#[derive(Clone, Deserialize)]
#[serde(try_from = "String")]
pub(crate) struct CollectionPath(String);

impl CollectionPath {
    pub(crate) fn as_str(&self) -> &str {
        &self.0
    }
}

impl TryFrom<String> for CollectionPath {
    type Error = &'static str;

    fn try_from(path: String) -> Result<Self, Self::Error> {
        let is_valid = path
            .strip_suffix('/')
            .is_some_and(|folders| folders.split('/').all(is_slug));
        if is_valid {
            Ok(Self(path))
        } else {
            Err("a collection folder is made of lower-case slugs, each followed by \"/\"")
        }
    }
}

/// Whether `name` has only lower-case letters a-z and digits, in parts joined by single
/// hyphens.
pub(crate) fn is_slug(name: &str) -> bool {
    name.split('-').all(|part| {
        !part.is_empty()
            && part
                .bytes()
                .all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit())
    })
}

#[cfg(test)]
mod tests {
    use super::CollectionPath;

    fn is_valid(path: &str) -> bool {
        CollectionPath::try_from(path.to_owned()).is_ok()
    }

    #[test]
    fn takes_slug_folders_that_each_end_with_a_slash() {
        for path in [
            "a/",
            "2/",
            "other-stories/",
            "stories/teil-2/",
            "a/b/c-d-e/",
        ] {
            assert!(is_valid(path), "{path:?}");
        }
    }

    #[test]
    fn refuses_anything_else() {
        for path in [
            "",
            "/",
            "folder",
            "folder//",
            "a//b/",
            "/absolute/",
            "stories/teil-2",
            "../secret/",
            "./",
            "-a/",
            "a-/",
            "a--b/",
            "Stories/",
            "hören/",
            "a_b/",
            "a b/",
            " a/",
            "a/\n",
            "a%2fb/",
            "https://example.com/",
        ] {
            assert!(!is_valid(path), "{path:?}");
        }
    }
}
