//! The German words the learner already knows.

use std::collections::HashSet;

use axum::http::StatusCode;
use axum::routing::{delete, get, post};
use axum::{Json, Router};
use diesel::{Insertable, Queryable, Selectable};
use diesel_async::AsyncPgConnection;
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::CreateDeck;
use crate::db::DbConn;
use crate::error::AppError;
use crate::extract;
use crate::schema::learn_language::known_words;

pub(crate) mod store;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/known-words", get(list).post(import).delete(clear))
        .route("/known-words/word", post(add_word))
        .route("/known-words/{id}", delete(remove))
}

/// A known word, as the Known Words page shows it.
#[derive(Queryable, Selectable, Serialize)]
#[diesel(table_name = known_words)]
#[diesel(check_for_backend(diesel::pg::Pg))]
#[serde(rename_all = "camelCase")]
struct KnownWord {
    id: i32,
    word: String,
    hungarian_translation: Option<String>,
}

/// Every known word in alphabetical order. Sorted here by code point, so ß and
/// umlauts come after z whatever collation the database has.
async fn list(_: CreateDeck, DbConn(mut conn): DbConn) -> Result<Json<Vec<KnownWord>>, AppError> {
    let mut words = store::list(&mut conn).await?;
    words.sort_unstable_by(|a, b| a.word.cmp(&b.word));
    Ok(Json(words))
}

/// The text the learner pasted, one word per line.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct ImportInput {
    text: String,
}

#[derive(Serialize)]
struct ImportResult {
    /// How many words were not known before.
    imported: usize,
}

/// Adds the words of a pasted text, skipping those already known.
async fn import(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(input): extract::Json<ImportInput>,
) -> Result<Json<ImportResult>, AppError> {
    let words = read_words(&input.text)?;
    let imported = store::add(&mut conn, &words).await?;
    Ok(Json(ImportResult { imported }))
}

/// One word or sentence. Its commas belong to it, unlike in a pasted text.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct WordInput {
    word: String,
}

async fn add_word(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(input): extract::Json<WordInput>,
) -> Result<StatusCode, AppError> {
    add_word_alone(&mut conn, &input.word).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Adds one word without a translation. A word that is already known is what
/// the learner asked for, not an error, and stays as it is. Returns whether the word is new.
pub(crate) async fn add_word_alone(
    conn: &mut AsyncPgConnection,
    word: &str,
) -> Result<bool, AppError> {
    let word = NewWord::new(word, "")?;
    Ok(store::add(conn, &[word]).await? > 0)
}

/// Deletes a word, read as `add_word_alone` reads it. One that is already gone is no error.
pub(crate) async fn remove_word(conn: &mut AsyncPgConnection, word: &str) -> Result<(), AppError> {
    let NewWord { word, .. } = NewWord::new(word, "")?;
    store::delete_word(conn, &word).await?;
    Ok(())
}

/// Deletes a word for good. A word that is already gone is what the learner
/// asked for, not an error.
async fn remove(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Path(id): extract::Path<i32>,
) -> Result<StatusCode, AppError> {
    store::delete(&mut conn, id).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Deletes every known word for good.
async fn clear(_: CreateDeck, DbConn(mut conn): DbConn) -> Result<StatusCode, AppError> {
    store::clear(&mut conn).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Longest word or translation, in characters, as the database stores them.
const MAX_LEN: usize = 255;

/// A word to add: in lowercase, never empty, and like its translation at most
/// `MAX_LEN` characters.
#[derive(Insertable)]
#[diesel(table_name = known_words)]
struct NewWord {
    word: String,
    hungarian_translation: Option<String>,
}

impl NewWord {
    /// Both without the whitespace around them. A blank translation is none.
    fn new(word: &str, translation: &str) -> Result<Self, AppError> {
        let word = word.trim().to_lowercase();
        let translation = translation.trim();
        if word.is_empty() {
            return Err(AppError::Invalid("A known word needs some text".into()));
        }
        if word.chars().count() > MAX_LEN || translation.chars().count() > MAX_LEN {
            return Err(AppError::Invalid(
                "A known word and its translation can each have at most 255 characters".into(),
            ));
        }
        Ok(Self {
            word,
            hungarian_translation: (!translation.is_empty()).then(|| translation.to_owned()),
        })
    }
}

/// The words of a pasted text, each once: of lines with the same word, the
/// first counts. One line that is too long refuses the whole text.
fn read_words(text: &str) -> Result<Vec<NewWord>, AppError> {
    if text.trim().is_empty() {
        return Err(AppError::Invalid(
            "An import needs at least one line of text".into(),
        ));
    }
    let words = text
        .lines()
        .filter_map(read_line)
        .collect::<Result<Vec<_>, _>>()?;
    let mut seen = HashSet::new();
    Ok(words
        .into_iter()
        .filter(|new| seen.insert(new.word.clone()))
        .collect())
}

/// The word before the line's first comma and the translation after it, or
/// `None` for a line without a word.
fn read_line(line: &str) -> Option<Result<NewWord, AppError>> {
    let (word, translation) = line.split_once(',').unwrap_or((line, ""));
    (!word.trim().is_empty()).then(|| NewWord::new(word, translation))
}
