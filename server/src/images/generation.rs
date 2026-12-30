//! Makes pictures for a sentence. A picture can take minutes, so a request
//! only starts the work, one job per picture, and the app asks for the jobs'
//! state until they are finished. The work goes on when nobody asks any more.

use axum::Json;
use axum::extract::State;
use axum::http::StatusCode;
use chrono::{NaiveDateTime, TimeDelta, Utc};
use serde::{Deserialize, Serialize};
use tokio::task::JoinSet;
use uuid::Uuid;

use super::illustration::{self, NewPicture};
use super::scenes::Subject;
use super::store;
use crate::ai::{self, AiClient};
use crate::auth::CreateDeck;
use crate::chat_answers::Failure;
use crate::chat_model_settings::{self, ChatModel, ChatTask};
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::extract;
use crate::image_model_settings::ImageModel;
use crate::provider_billing::BillingProvider;

/// What the learner is told when there is no picture, unless a provider refused
/// it for billing reasons.
const DESCRIPTION_FAILED: &str = "Image description failed";
const GENERATION_FAILED: &str = "Image generation failed";

/// The most characters a context can have.
const MAX_CONTEXT_LEN: usize = 500;

/// Longer than describing the scenes and drawing can take together: an older
/// job that is still pending lost its task when the server stopped.
const LONGEST_JOB: TimeDelta = TimeDelta::minutes(16);

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PicturesRequest {
    sentence: Sentence,
    #[serde(default)]
    context: Context,
}

impl PicturesRequest {
    /// What the pictures show: the context if there is one, else the sentence.
    fn into_subject(self) -> Subject {
        match self.context.0 {
            Some(context) => Subject::Context(context),
            None => Subject::Sentence(self.sentence.0),
        }
    }
}

/// A German sentence to illustrate, not blank.
#[derive(Deserialize)]
#[serde(try_from = "String")]
struct Sentence(String);

impl TryFrom<String> for Sentence {
    type Error = &'static str;

    fn try_from(sentence: String) -> Result<Self, Self::Error> {
        if sentence.trim().is_empty() {
            Err("there is no sentence to illustrate")
        } else {
            Ok(Self(sentence))
        }
    }
}

/// What the learner wants the pictures to show, without surrounding spaces.
/// A blank one is none.
#[derive(Default, Deserialize)]
#[serde(try_from = "String")]
struct Context(Option<String>);

impl TryFrom<String> for Context {
    type Error = &'static str;

    fn try_from(context: String) -> Result<Self, Self::Error> {
        let context = context.trim();
        if context.chars().count() > MAX_CONTEXT_LEN {
            Err("the context is too long")
        } else {
            Ok(Self((!context.is_empty()).then(|| context.to_owned())))
        }
    }
}

/// A picture to come. It will have the job's identifier.
#[derive(Clone, Copy)]
struct Job {
    id: Uuid,
    model: &'static ImageModel,
}

#[derive(Serialize)]
pub struct StartedJob {
    id: Uuid,
    /// The image model's name as the learner sees it.
    model: &'static str,
}

/// Starts making pictures with every enabled image model, as many as its
/// image count says. Answers one job per picture, in the pictures' order.
pub async fn start(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    State(pool): State<DbPool>,
    State(ai): State<AiClient>,
    extract::Json(request): extract::Json<PicturesRequest>,
) -> Result<(StatusCode, Json<Vec<StartedJob>>), AppError> {
    let jobs: Vec<Job> = illustration::pictures_to_make(&mut conn)
        .await?
        .into_iter()
        .map(|model| Job {
            id: Uuid::new_v4(),
            model,
        })
        .collect();
    if !jobs.is_empty() {
        let chat_model = chat_model_settings::primary_model(&mut conn, ChatTask::ImageDescription)
            .await?
            .ok_or(AppError::Conflict(
                "No primary chat model configured for Image Description".into(),
            ))?;
        store::add_jobs(
            &mut conn,
            jobs.iter().map(|job| (job.id, job.model.name)),
            Utc::now().naive_utc(),
        )
        .await?;
        tokio::spawn(make_pictures(
            ai,
            pool,
            chat_model,
            request.into_subject(),
            jobs.clone(),
        ));
    }
    let started = jobs
        .iter()
        .map(|job| StartedJob {
            id: job.id,
            model: job.model.label,
        })
        .collect();
    Ok((StatusCode::CREATED, Json(started)))
}

/// Has the scenes described and then draws all pictures at the same time, the
/// n-th job's from the n-th scene.
async fn make_pictures(
    ai: AiClient,
    pool: DbPool,
    chat_model: &'static ChatModel,
    subject: Subject,
    jobs: Vec<Job>,
) {
    let scenes =
        match illustration::describe_scenes(&ai, &pool, chat_model, &subject, jobs.len()).await {
            Ok(scenes) => scenes,
            Err(error) => {
                tracing::error!(?error, model = chat_model.name, "describing scenes failed");
                let ids: Vec<Uuid> = jobs.iter().map(|job| job.id).collect();
                return fail_jobs(&pool, &ids, &reason(&error, DESCRIPTION_FAILED)).await;
            }
        };
    let mut drawings: JoinSet<()> = jobs
        .into_iter()
        .zip(scenes)
        .map(|(job, scene)| make_picture(ai.clone(), pool.clone(), job, scene))
        .collect();
    while drawings.join_next().await.is_some() {}
}

/// Draws the job's picture from `scene` and finishes the job either way.
async fn make_picture(ai: AiClient, pool: DbPool, job: Job, scene: String) {
    if let Err(error) = draw_and_store(&ai, &pool, job, &scene).await {
        tracing::error!(?error, model = job.model.name, "making a picture failed");
        fail_jobs(&pool, &[job.id], &reason(&error, GENERATION_FAILED)).await;
    }
}

/// Draws the job's picture and stores it under the job's identifier.
async fn draw_and_store(
    ai: &AiClient,
    pool: &DbPool,
    Job { id, model }: Job,
    scene: &str,
) -> Result<(), Failure> {
    let picture = illustration::draw(ai, pool, model, scene).await?;
    let picture = NewPicture { id, model, picture };
    let mut conn = pool.get().await?;
    store::complete_job(&mut conn, &picture, Utc::now().naive_utc()).await?;
    Ok(())
}

/// What the learner is told about `failure`: the provider's reason if it refused
/// for billing reasons, else `otherwise`.
fn reason(failure: &Failure, otherwise: &str) -> String {
    ai::billing_refusal(failure.as_ref())
        .map_or_else(|| otherwise.to_owned(), BillingProvider::reason)
}

/// Ends the jobs with the `reason` shown to the learner. When even that fails,
/// they end once they are older than `LONGEST_JOB`.
async fn fail_jobs(pool: &DbPool, ids: &[Uuid], reason: &str) {
    let failed: Result<(), Failure> = async {
        let mut conn = pool.get().await?;
        store::fail_jobs(&mut conn, ids, reason).await?;
        Ok(())
    }
    .await;
    if let Err(error) = failed {
        tracing::error!(?error, "remembering failed pictures failed");
    }
}

#[derive(Deserialize)]
pub struct JobsQuery {
    #[serde(default)]
    id: Vec<Uuid>,
}

#[derive(Serialize)]
pub struct JobProgress {
    id: Uuid,
    #[serde(flatten)]
    state: JobState,
}

#[derive(Serialize)]
#[serde(tag = "status", rename_all = "UPPERCASE")]
enum JobState {
    Pending,
    Completed,
    Failed {
        error: String,
        /// Whether a provider refused the picture or its scene for billing reasons.
        billing: bool,
    },
}

/// How far the jobs with the given identifiers are, in no particular order.
/// Unknown ones are left out.
pub async fn progress(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(JobsQuery { id: ids }): extract::Query<JobsQuery>,
) -> Result<Json<Vec<JobProgress>>, AppError> {
    let now = Utc::now().naive_utc();
    let jobs = store::jobs(&mut conn, &ids)
        .await?
        .into_iter()
        .map(|job| JobProgress {
            id: job.id,
            state: state(job, now),
        })
        .collect();
    Ok(Json(jobs))
}

fn state(job: store::StoredJob, now: NaiveDateTime) -> JobState {
    match job.status.as_str() {
        store::COMPLETED => JobState::Completed,
        store::PENDING if now - job.created_at <= LONGEST_JOB => JobState::Pending,
        _ => {
            let error = job.error.unwrap_or_else(|| GENERATION_FAILED.to_owned());
            JobState::Failed {
                billing: BillingProvider::is_reason(&error),
                error,
            }
        }
    }
}
