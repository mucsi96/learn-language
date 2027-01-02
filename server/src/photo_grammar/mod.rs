//! Photos of grammar lessons, which wait for the learner who captured them to have
//! grammar cards made from them.

use std::time::Duration;

use axum::extract::{DefaultBodyLimit, State};
use axum::http::{StatusCode, header};
use axum::response::IntoResponse;
use axum::routing::{get, post};
use axum::{Json, Router};
use chrono::Utc;
use diesel::result::{DatabaseErrorKind, Error as DieselError};
use diesel_async::AsyncPgConnection;
use serde::{Deserialize, Serialize};
use tokio::task::spawn_blocking;
use uuid::Uuid;

use crate::AppState;
use crate::ai::{AiClient, Picture};
use crate::auth::{CreateDeck, ReadDecks};
use crate::cards;
use crate::chat_answers::{self, Failure, Question};
use crate::chat_model_settings::{self, ChatModel, ChatTask};
use crate::db::{DbConn, DbPool};
use crate::documents;
use crate::error::AppError;
use crate::extract;
use crate::sources::{self, CardType};

mod lesson_pictures;
mod question;
mod store;

use lesson_pictures::Unreadable;
use question::Exercise;

/// How long after expired photos were deleted it is done again.
const CLEANUP_PAUSE: Duration = Duration::from_secs(30 * 60);

pub fn routes() -> Router<AppState> {
    Router::new()
        .route(
            "/pending-photo",
            get(find)
                .put(capture)
                .delete(discard)
                .layer(DefaultBodyLimit::max(documents::MAX_FILE_LEN)),
        )
        .route("/pending-photo/{id}", get(picture))
        .route("/pending-photo/sentences", post(create_sentences))
}

/// Deletes the photos that have waited too long, at once and then regularly until the
/// server stops. They count no longer anyway, so a failure waits for the next time.
pub async fn delete_expired_photos(pool: DbPool) {
    loop {
        match delete_expired(&pool).await {
            Ok(0) => {}
            Ok(deleted) => tracing::info!(deleted, "deleted expired photos"),
            Err(error) => tracing::error!(%error, "cannot delete expired photos"),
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
struct PhotoQuery {
    /// The identifier of the source the photo waits at.
    source_id: String,
}

#[derive(Serialize)]
struct WaitingPhoto {
    id: Uuid,
}

/// The learner's photo that waits at the source. A new one has another identifier.
async fn find(
    learner: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Query(PhotoQuery { source_id }): extract::Query<PhotoQuery>,
) -> Result<Json<WaitingPhoto>, AppError> {
    require_grammar_collection(&mut conn, &source_id).await?;
    let now = Utc::now().naive_utc();
    let id = store::waiting_at(&mut conn, &learner.user_id, &source_id, now)
        .await?
        .ok_or(AppError::NotFound)?;
    Ok(Json(WaitingPhoto { id }))
}

/// The learner's waiting photo `id` as it was captured.
async fn picture(
    learner: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Path(id): extract::Path<Uuid>,
) -> Result<impl IntoResponse, AppError> {
    let now = Utc::now().naive_utc();
    let photo = store::picture(&mut conn, &learner.user_id, id, now)
        .await?
        .ok_or(AppError::NotFound)?;
    Ok(([(header::CONTENT_TYPE, photo.content_type)], photo.data))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CaptureQuery {
    /// The identifier of the source the photo is for.
    source_id: String,
    file_name: String,
}

/// Keeps the photo that is the request's body, in place of the learner's earlier one at
/// the source. Whether it can be read shows when cards are made from it.
async fn capture(
    learner: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(CaptureQuery {
        source_id,
        file_name,
    }): extract::Query<CaptureQuery>,
    body: Result<extract::Bytes, AppError>,
) -> Result<StatusCode, AppError> {
    let extract::Bytes(data) = body.map_err(|error| match error {
        AppError::PayloadTooLarge(_) => AppError::PayloadTooLarge("Photo must be under 10 MB"),
        error => error,
    })?;
    let content_type =
        documents::image_content_type(&file_name).ok_or_else(documents::not_an_image)?;
    require_grammar_collection(&mut conn, &source_id).await?;
    let photo = Picture {
        content_type: content_type.to_owned(),
        data: data.into(),
    };
    let now = Utc::now().naive_utc();
    store::keep(&mut conn, &learner.user_id, &source_id, &photo, now)
        .await
        .map_err(|error| match error {
            // The source has just been deleted.
            DieselError::DatabaseError(DatabaseErrorKind::ForeignKeyViolation, _) => {
                AppError::NotFound
            }
            error => error.into(),
        })?;
    Ok(StatusCode::NO_CONTENT)
}

/// Deletes the learner's photo at the source for good, if there is one.
async fn discard(
    learner: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(PhotoQuery { source_id }): extract::Query<PhotoQuery>,
) -> Result<StatusCode, AppError> {
    require_grammar_collection(&mut conn, &source_id).await?;
    store::discard(&mut conn, &learner.user_id, &source_id).await?;
    Ok(StatusCode::NO_CONTENT)
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct SentencesRequest {
    /// The identifier of the source the photo waits at.
    source_id: String,
    count: SentenceCount,
}

/// How many sentences are asked for at once: 1 to 50.
#[derive(Clone, Copy, Deserialize)]
#[serde(try_from = "u8")]
struct SentenceCount(u8);

impl TryFrom<u8> for SentenceCount {
    type Error = &'static str;

    fn try_from(count: u8) -> Result<Self, Self::Error> {
        if (1..=50).contains(&count) {
            Ok(Self(count))
        } else {
            Err("only 1 to 50 sentences can be asked for")
        }
    }
}

/// The sentences written, as the learner's page gets them.
#[derive(Serialize)]
struct SentencesAnswer {
    sentences: Vec<WrittenSentence>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct WrittenSentence {
    /// In German, with each gap in square brackets.
    sentence: String,
    /// In German, when its gaps are ambiguous without the lesson.
    #[serde(skip_serializing_if = "Option::is_none")]
    hint: Option<String>,
    /// The identifier that the sentence's card has, if there is one.
    card_id: String,
    /// The name of the model that wrote it.
    extraction_model: &'static str,
}

/// Has the lesson on the learner's waiting photo described and then new sentences
/// written for it, each by the primary model of its task. Everything that makes this
/// pointless is refused before a model is asked. The photo is deleted once its sentences
/// are there, and waits on after a failure.
async fn create_sentences(
    learner: CreateDeck,
    DbConn(mut conn): DbConn,
    State(pool): State<DbPool>,
    State(ai): State<AiClient>,
    extract::Json(SentencesRequest { source_id, count }): extract::Json<SentencesRequest>,
) -> Result<Json<SentencesAnswer>, AppError> {
    require_grammar_collection(&mut conn, &source_id).await?;
    let level = sources::language_level(&mut conn, &source_id)
        .await?
        .ok_or(AppError::Invalid("The source has no language level".into()))?;
    let now = Utc::now().naive_utc();
    let photo_id = store::waiting_at(&mut conn, &learner.user_id, &source_id, now)
        .await?
        .ok_or(AppError::NotFound)?;
    let photo = store::picture(&mut conn, &learner.user_id, photo_id, now)
        .await?
        .ok_or(AppError::NotFound)?;
    let describer = chat_model_settings::primary_model(&mut conn, ChatTask::LessonDescription)
        .await?
        .ok_or(AppError::Conflict(
            "No primary chat model configured for Lesson Description".into(),
        ))?;
    let writer = chat_model_settings::primary_model(&mut conn, ChatTask::CardGeneration)
        .await?
        .ok_or(AppError::Conflict(
            "No primary chat model configured for Card Generation".into(),
        ))?;
    // Returned to the pool: a connection is not kept while the photo is prepared and
    // the models think.
    drop(conn);
    let pictures = spawn_blocking(move || lesson_pictures::of(&photo.data))
        .await?
        .map_err(|Unreadable| AppError::Invalid("The photo cannot be read".into()))?;
    let lesson = answer_in_own_task(
        &ai,
        &pool,
        describer,
        ChatTask::LessonDescription,
        question::lesson_question(pictures, level),
        question::read_lesson,
    )
    .await
    .map_err(|source| {
        AppError::failed_ai_work("The lesson on the photo could not be described", source)
    })?;
    let exercises = answer_in_own_task(
        &ai,
        &pool,
        writer,
        ChatTask::CardGeneration,
        question::exercises_question(&lesson, count, level),
        question::read_exercises,
    )
    .await
    .map_err(|source| AppError::failed_ai_work("The sentences could not be written", source))?;
    store::delete(&mut *pool.get().await?, photo_id).await?;
    let sentences = exercises
        .into_iter()
        .map(|Exercise { sentence, hint }| WrittenSentence {
            card_id: cards::sentence_id(&sentence),
            sentence,
            hint,
            extraction_model: writer.name,
        })
        .collect();
    Ok(Json(SentencesAnswer { sentences }))
}

/// Asks `model` in a task of its own: when the learner leaves, the handler is dropped,
/// but a call under way is paid for all the same and has to be logged.
async fn answer_in_own_task<T: Send + 'static>(
    ai: &AiClient,
    pool: &DbPool,
    model: &'static ChatModel,
    task: ChatTask,
    question: Question,
    read: impl FnOnce(&str) -> Option<T> + Send + 'static,
) -> Result<T, Failure> {
    let (ai, pool) = (ai.clone(), pool.clone());
    tokio::spawn(async move {
        chat_answers::logged_answer(&ai, &pool, model, task, &question, read).await
    })
    .await
    .map_err(Failure::from)
    .flatten()
}

/// Refuses a source that does not exist, is no image collection or holds no grammar cards.
async fn require_grammar_collection(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> Result<(), AppError> {
    let has_images = sources::is_image_collection(conn, source_id).await?;
    let holds_grammar = sources::holds_card_type(conn, source_id, CardType::Grammar).await?;
    match has_images.zip(holds_grammar) {
        None => Err(AppError::NotFound),
        Some((true, true)) => Ok(()),
        Some(_) => Err(AppError::Invalid(
            "Only an image collection with grammar cards can have a photo".into(),
        )),
    }
}
