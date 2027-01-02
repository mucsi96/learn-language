//! The words of uploaded word lists, which wait at a word triage source for the learner
//! to decide on them.

use std::time::Duration;

use axum::extract::DefaultBodyLimit;
use axum::routing::get;
use axum::{Json, Router};
use chrono::{NaiveDateTime, Utc};
use diesel_async::{AsyncConnection, AsyncPgConnection};
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::CreateDeck;
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::extract;
use crate::{cards, documents, known_words, sources};

mod sorting;
mod store;

use sorting::{SortedWords, sort_out};

/// How long after expired words were deleted it is done again.
const CLEANUP_PAUSE: Duration = Duration::from_secs(30 * 60);

pub fn routes() -> Router<AppState> {
    Router::new().route(
        "/word-triage",
        get(find_queue)
            .post(upload)
            .layer(DefaultBodyLimit::max(documents::MAX_FILE_LEN)),
    )
}

/// Deletes the words that have waited too long, at once and then regularly until the
/// server stops. They count no longer anyway, so a failure waits for the next time.
pub async fn delete_expired_words(pool: DbPool) {
    loop {
        match delete_expired(&pool).await {
            Ok(0) => {}
            Ok(deleted) => tracing::info!(deleted, "deleted expired words"),
            Err(error) => tracing::error!(%error, "cannot delete expired words"),
        }
        tokio::time::sleep(CLEANUP_PAUSE).await;
    }
}

async fn delete_expired(pool: &DbPool) -> Result<usize, AppError> {
    let mut conn = pool.get().await?;
    Ok(store::delete_expired(&mut conn, Utc::now().naive_utc()).await?)
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct WordsQuery {
    /// The identifier of the source the words wait at.
    source_id: String,
}

/// The words that wait at a source, as far as the learner sees them.
#[derive(Serialize)]
struct WordQueue {
    remaining: i64,
    /// None when no words wait.
    next: Option<NextWord>,
}

#[derive(Serialize)]
struct NextWord {
    lemma: String,
    /// The first of its example sentences, if it has any.
    sentence: Option<String>,
}

async fn find_queue(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(WordsQuery { source_id }): extract::Query<WordsQuery>,
) -> Result<Json<WordQueue>, AppError> {
    require_word_triage(sources::is_word_triage(&mut conn, &source_id).await?)?;
    let queue = queue(&mut conn, &source_id, Utc::now().naive_utc()).await?;
    Ok(Json(queue))
}

/// The words that wait at the source `source_id` at the time `now`.
async fn queue(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    now: NaiveDateTime,
) -> diesel::QueryResult<WordQueue> {
    let next = store::next_waiting(conn, source_id, now).await?;
    Ok(match next {
        None => WordQueue {
            remaining: 0,
            next: None,
        },
        Some(word) => WordQueue {
            remaining: word.waiting,
            next: Some(NextWord {
                sentence: word.examples[0].as_str().map(String::from),
                lemma: word.lemma,
            }),
        },
    })
}

/// Refuses a source that does not exist or is of another type, by what `sources` says
/// about it.
fn require_word_triage(is_word_triage: Option<bool>) -> Result<(), AppError> {
    match is_word_triage {
        None => Err(AppError::NotFound),
        Some(true) => Ok(()),
        Some(false) => Err(AppError::Invalid(
            "Only a word triage source can import words".into(),
        )),
    }
}

/// Longest word, word type or article, in characters, as the database stores them.
const MAX_LEN: usize = 255;

/// How many example sentences of a word are kept.
const MAX_SENTENCES: usize = 5;

/// A word of an uploaded list, as the app sends it.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct WordInput {
    lemma: String,
    /// How often the text has the word. The analyzer may write any number.
    count: f64,
    sentences: Vec<String>,
    word_type: Option<String>,
    article: Option<String>,
}

/// A word as it is remembered: no text is blank or has spaces around it, and all but
/// the sentences have at most `MAX_LEN` characters.
#[derive(Debug, PartialEq)]
struct Word {
    lemma: String,
    word_type: Option<String>,
    /// In lower case.
    article: Option<String>,
    count: i32,
    /// At most `MAX_SENTENCES`.
    sentences: Vec<String>,
}

impl TryFrom<WordInput> for Word {
    type Error = AppError;

    fn try_from(input: WordInput) -> Result<Self, AppError> {
        let lemma =
            trimmed(&input.lemma).ok_or(AppError::Invalid("A word cannot be blank".into()))?;
        let word_type = input.word_type.as_deref().and_then(trimmed);
        let article = input
            .article
            .as_deref()
            .and_then(trimmed)
            .map(|article| article.to_lowercase());
        if [Some(&lemma), word_type.as_ref(), article.as_ref()]
            .into_iter()
            .flatten()
            .any(|text| text.chars().count() > MAX_LEN)
        {
            return Err(AppError::Invalid(
                "A word, its type and its article can have at most 255 characters each".into(),
            ));
        }
        Ok(Self {
            lemma,
            word_type,
            article,
            // Drops a fraction, and limits a number that is too large or too small.
            count: input.count as i32,
            sentences: input
                .sentences
                .iter()
                .filter_map(|sentence| trimmed(sentence))
                .take(MAX_SENTENCES)
                .collect(),
        })
    }
}

/// The `text` without the whitespace around it, or none when it is blank.
fn trimmed(text: &str) -> Option<String> {
    let text = text.trim();
    (!text.is_empty()).then(|| text.to_owned())
}

/// What became of an uploaded word list, and the words that wait now.
#[derive(Serialize)]
struct Uploaded {
    summary: Summary,
    queue: WordQueue,
}

/// How many words a list has, and how many of them were sorted out for which reason.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Summary {
    in_file: usize,
    to_triage: usize,
    known: usize,
    with_cards: usize,
    duplicates: usize,
}

/// Takes a word list: those of its words that the learner still has to decide on wait
/// at the source from now on. One bad word refuses the whole list.
async fn upload(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(WordsQuery { source_id }): extract::Query<WordsQuery>,
    // Not read as JSON at once, so that a list that is too long gets this server's answer.
    extract::Bytes(body): extract::Bytes,
) -> Result<Json<Uploaded>, AppError> {
    let Json(words) = Json::<Vec<WordInput>>::from_bytes(&body)?;
    if words.is_empty() {
        return Err(AppError::Invalid(
            "A word list needs at least one word".into(),
        ));
    }
    let words = words
        .into_iter()
        .map(Word::try_from)
        .collect::<Result<Vec<_>, _>>()?;
    let uploaded = conn
        .transaction(async |conn| add_words(conn, &source_id, words).await)
        .await?;
    Ok(Json(uploaded))
}

/// Sorts out the `words` and has the rest wait at the source `source_id`; call it inside
/// a transaction. Uploads to one source run one after another, so that each sees the
/// words of those before it.
async fn add_words(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    words: Vec<Word>,
) -> Result<Uploaded, AppError> {
    require_word_triage(sources::lock_word_triage(conn, source_id).await?)?;
    // Only now: the lock may have been waited for.
    let now = Utc::now().naive_utc();
    store::delete_expired_at(conn, source_id, now).await?;
    let waiting = store::waiting_lemmas(conn, source_id).await?;
    let known = known_words::store::words(conn).await?;
    let group_id = sources::group_id(conn, source_id).await?.flatten();
    let card_ids: Vec<String> =
        cards::store::in_source_or_group(conn, source_id, group_id.as_deref())
            .await?
            .into_iter()
            .map(|(id, _)| id)
            .collect();
    let in_file = words.len();
    let SortedWords {
        to_triage,
        known,
        with_cards,
        duplicates,
    } = sort_out(words, &known, &waiting, &card_ids);
    store::add(conn, source_id, &to_triage, now).await?;
    Ok(Uploaded {
        summary: Summary {
            in_file,
            to_triage: to_triage.len(),
            known,
            with_cards,
            duplicates,
        },
        queue: queue(conn, source_id, now).await?,
    })
}
