//! The storage the stories are kept in: a container of Azure Blob Storage, which is only
//! read. What its requests and answers look like stays in here.

use std::collections::BTreeMap;
use std::sync::Arc;
use std::time::Duration;

use azure_core::credentials::TokenCredential;
use azure_storage_blob::BlobContainerClient;
use azure_storage_blob::models::BlobContainerClientListBlobsOptions;
use futures_util::{StreamExt, TryStreamExt, stream};
use tokio::time::error::Elapsed;
use tokio::time::timeout;
use url::Url;

use crate::sources::{CollectionPath, is_slug};

/// How long reading the storage may take in all, also when it is tried again.
pub const TIMEOUT: Duration = Duration::from_secs(30);

/// How many texts are read at the same time.
const CONCURRENT_TEXTS: usize = 16;

const RECORDING: &str = "audio.mp3";
const TEXT: &str = "text.txt";

/// Where the story storage is, and how it is read.
pub struct StorageSettings {
    /// The container's address. The browser never learns of it.
    pub container: Url,
    /// What gives access to it; none for the test pod's.
    pub credential: Option<Arc<dyn TokenCredential>>,
    /// How long reading it may take in all.
    pub timeout: Duration,
}

/// Reads the stories of audio collections.
#[derive(Clone)]
pub struct StoryStorage {
    container: Arc<BlobContainerClient>,
    timeout: Duration,
}

/// A story as it is in the storage.
#[derive(Debug, PartialEq)]
pub(super) struct Story {
    /// The name of its own folder, such as "209-brezel".
    pub(super) folder: String,
    /// The number its folder's name begins with.
    pub(super) number: u16,
    pub(super) title: String,
}

/// Why stories could not be read.
#[derive(Debug, thiserror::Error)]
pub(super) enum StorageError {
    #[error("The story folder {0} needs {RECORDING} and a {TEXT} that begins with a title")]
    Incomplete(String),
    #[error("the story storage refused or failed: {0}")]
    Failed(#[from] azure_core::Error),
    #[error("the story storage did not answer in time")]
    TimedOut(#[from] Elapsed),
}

impl StorageError {
    /// Why, as the learner reads it: what the storage gave as its reason, if it refused. It
    /// never has the storage's address.
    pub(super) fn reason(&self) -> String {
        match self {
            Self::Incomplete(_) => self.to_string(),
            Self::Failed(error) => refusal_message(error).unwrap_or_else(|| UNANSWERED.into()),
            Self::TimedOut(_) => UNANSWERED.into(),
        }
    }
}

const UNANSWERED: &str = "The story storage did not answer in time";

/// What the storage said when it refused a request, if that is what `error` is. The lines
/// after the first only identify the request.
fn refusal_message(error: &azure_core::Error) -> Option<String> {
    let refusal = azure_core::Error::from(error.kind().clone());
    let message = azure_storage_blob::StorageError::try_from(refusal)
        .ok()?
        .message?;
    let reason = message.lines().next()?.trim();
    (!reason.is_empty()).then(|| reason.to_owned())
}

impl StoryStorage {
    pub fn new(settings: StorageSettings) -> azure_core::Result<Self> {
        let container = BlobContainerClient::new(settings.container, settings.credential, None)?;
        Ok(Self {
            container: Arc::new(container),
            timeout: settings.timeout,
        })
    }

    /// Every story of the collection in the folder `collection`, ordered by folder. Fails
    /// when any of them is incomplete.
    pub(super) async fn stories(
        &self,
        collection: &CollectionPath,
    ) -> Result<Vec<Story>, StorageError> {
        timeout(self.timeout, self.read_stories(collection)).await?
    }

    async fn read_stories(&self, collection: &CollectionPath) -> Result<Vec<Story>, StorageError> {
        let files = self.files(collection).await?;
        let folders =
            story_folders(&files).map_err(|folder| StorageError::Incomplete(folder.into()))?;
        let stories: Vec<_> = folders
            .into_iter()
            .map(|(folder, number)| self.story(collection, folder, number))
            .collect();
        stream::iter(stories)
            .buffered(CONCURRENT_TEXTS)
            .try_collect()
            .await
    }

    async fn story(
        &self,
        collection: &CollectionPath,
        folder: &str,
        number: u16,
    ) -> Result<Story, StorageError> {
        let text = self.read_text(collection, folder).await?;
        let title = title(&text).ok_or_else(|| StorageError::Incomplete(folder.to_owned()))?;
        Ok(Story {
            folder: folder.to_owned(),
            number,
            title: title.to_owned(),
        })
    }

    /// The text of the story in `folder` of the collection, with its title.
    pub(super) async fn text(
        &self,
        collection: &CollectionPath,
        folder: &str,
    ) -> Result<String, StorageError> {
        Ok(timeout(self.timeout, self.read_text(collection, folder)).await??)
    }

    /// The names of all files below the folder `collection`, without that folder's.
    async fn files(&self, collection: &CollectionPath) -> azure_core::Result<Vec<String>> {
        let options = BlobContainerClientListBlobsOptions {
            prefix: Some(collection.as_str().to_owned()),
            ..Default::default()
        };
        let names: Vec<Option<String>> = self
            .container
            .list_blobs(Some(options))?
            .map_ok(|file| file.name)
            .try_collect()
            .await?;
        Ok(names
            .iter()
            .flatten()
            .filter_map(|name| name.strip_prefix(collection.as_str()))
            .map(str::to_owned)
            .collect())
    }

    async fn read_text(
        &self,
        collection: &CollectionPath,
        folder: &str,
    ) -> azure_core::Result<String> {
        let name = format!("{}{folder}/{TEXT}", collection.as_str());
        let file = self.container.blob_client(&name).download(None).await?;
        file.body.collect_string().await
    }
}

/// The story folders among the `files` of a collection, such as "209-brezel/text.txt", in
/// order and each with its number. Or the first one that lacks one of its two files.
/// Everything else in a collection is ignored.
fn story_folders(files: &[String]) -> Result<Vec<(&str, u16)>, &str> {
    let mut found: BTreeMap<&str, (u16, bool, bool)> = BTreeMap::new();
    for (folder, file) in files.iter().filter_map(|file| file.split_once('/')) {
        if !matches!(file, RECORDING | TEXT) {
            continue;
        }
        let Some(number) = story_number(folder) else {
            continue;
        };
        let (_, has_recording, has_text) = found.entry(folder).or_insert((number, false, false));
        *has_recording |= file == RECORDING;
        *has_text |= file == TEXT;
    }
    found
        .into_iter()
        .map(|(folder, files)| match files {
            (number, true, true) => Ok((folder, number)),
            _ => Err(folder),
        })
        .collect()
}

/// The number of the story in `folder`, which is named with three digits, "-" and a slug.
/// None for any other folder.
fn story_number(folder: &str) -> Option<u16> {
    let (number, name) = folder.split_once('-')?;
    let is_story =
        number.len() == 3 && number.bytes().all(|byte| byte.is_ascii_digit()) && is_slug(name);
    is_story.then(|| number.parse().ok()).flatten()
}

/// The title a story's `text` begins with, unless its first line is blank.
fn title(text: &str) -> Option<&str> {
    let title = text.lines().next()?.trim();
    (!title.is_empty()).then_some(title)
}

/// Why there is no story in a text.
#[derive(Debug, PartialEq, thiserror::Error)]
pub(super) enum UnusableText {
    #[error("Story text must start with its title")]
    NoTitle,
    #[error("Story transcript is empty")]
    NoTranscript,
}

/// What a story's `text` tells after the line with its `title`, without surrounding blank
/// space.
pub(super) fn transcript<'a>(text: &'a str, title: &str) -> Result<&'a str, UnusableText> {
    let (_, story) = text
        .split_once('\n')
        .filter(|(first, _)| first.trim() == title)
        .ok_or(UnusableText::NoTitle)?;
    let story = story.trim();
    if story.is_empty() {
        return Err(UnusableText::NoTranscript);
    }
    Ok(story)
}

#[cfg(test)]
mod tests {
    use super::{UnusableText, story_folders, title, transcript};

    fn files(names: &[&str]) -> Vec<String> {
        names.iter().map(|name| (*name).to_owned()).collect()
    }

    #[test]
    fn finds_complete_stories_in_order() {
        let files = files(&[
            "209-zug/text.txt",
            "209-brezel/audio.mp3",
            "209-brezel/cover.jpg",
            "209-brezel/text.txt",
            "209-zug/audio.mp3",
            "007-neue-geschichte/audio.mp3",
            "007-neue-geschichte/text.txt",
            "000-2/audio.mp3",
            "000-2/text.txt",
        ]);
        assert_eq!(
            story_folders(&files),
            Ok(vec![
                ("000-2", 0),
                ("007-neue-geschichte", 7),
                ("209-brezel", 209),
                ("209-zug", 209),
            ])
        );
    }

    #[test]
    fn ignores_what_is_no_story() {
        for name in [
            "12-kurz",
            "1234-lang",
            "entwurf",
            "209",
            "209-",
            "209--brezel",
            "209-Brezel",
            "209-bär",
            "+12-brezel",
            "20a-brezel",
            "209_brezel",
            "alt/209-brezel",
            "",
        ] {
            let files = files(&[&format!("{name}/audio.mp3"), &format!("{name}/text.txt")]);
            assert_eq!(story_folders(&files), Ok(vec![]), "{name:?}");
        }
        for file in [
            "readme.txt",
            "209-brezel",
            "209-brezel/",
            "209-brezel/cover.jpg",
            "209-brezel/Audio.mp3",
            "209-brezel/alt/text.txt",
        ] {
            assert_eq!(story_folders(&files(&[file])), Ok(vec![]), "{file:?}");
        }
        assert_eq!(story_folders(&[]), Ok(vec![]));
    }

    #[test]
    fn names_the_first_incomplete_story() {
        let files = files(&[
            "294-zwillinge/audio.mp3",
            "209-brezel/text.txt",
            "209-brezel/alt/audio.mp3",
            "007-neue-geschichte/audio.mp3",
            "007-neue-geschichte/text.txt",
        ]);
        assert_eq!(story_folders(&files), Err("209-brezel"));
        assert_eq!(story_folders(&files[..1]), Err("294-zwillinge"));
    }

    #[test]
    fn a_title_is_the_first_line_without_surrounding_spaces() {
        for (text, expected) in [
            ("Brezel\n\nWir sehen ein Haus.", Some("Brezel")),
            (" Ein gutes Haus \t\r\nWir", Some("Ein gutes Haus")),
            ("Brezel", Some("Brezel")),
            ("", None),
            ("\n\nWir sehen ein Haus.", None),
            (" \t\r\nBrezel", None),
        ] {
            assert_eq!(title(text), expected, "{text:?}");
        }
    }

    #[test]
    fn a_transcript_is_all_after_the_line_with_the_title() {
        for (text, expected) in [
            ("Brezel\n\nWir sehen ein Haus.", Ok("Wir sehen ein Haus.")),
            (
                " Brezel \r\n\r\n Wir sehen.\r\n\r\nEin Haus. \r\n",
                Ok("Wir sehen.\r\n\r\nEin Haus."),
            ),
            ("Brezel\nWir sehen ein Haus.", Ok("Wir sehen ein Haus.")),
            ("Brezel\n", Err(UnusableText::NoTranscript)),
            ("Brezel\r\n \t\n", Err(UnusableText::NoTranscript)),
            ("Brezel", Err(UnusableText::NoTitle)),
            ("", Err(UnusableText::NoTitle)),
            ("\nBrezel\nWir sehen ein Haus.", Err(UnusableText::NoTitle)),
            ("brezel\nWir sehen ein Haus.", Err(UnusableText::NoTitle)),
            ("Brezel backen\nWir sehen.", Err(UnusableText::NoTitle)),
            ("Frische Brezel\n", Err(UnusableText::NoTitle)),
        ] {
            assert_eq!(transcript(text, "Brezel"), expected, "{text:?}");
        }
    }
}
