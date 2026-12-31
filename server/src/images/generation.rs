//! Makes pictures for a sentence. A picture can take minutes, so a request
//! only starts the work, one job per picture, and the app asks for the jobs'
//! state until they are finished. A picture that is being drawn is finished also
//! when nobody asks any more, but one that waits for its turn is given up.

use std::collections::{HashMap, HashSet};
use std::sync::{Arc, Mutex, PoisonError};
use std::time::Duration;

use axum::Json;
use axum::extract::State;
use axum::http::StatusCode;
use chrono::Utc;
use serde::{Deserialize, Serialize};
use tokio::sync::Notify;
use tokio::task::JoinSet;
use tokio::time::timeout;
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
use crate::usage_limits::{self, ImageTurns, Kind, Next, Turn};

/// What the learner is told when there is no picture, unless a provider refused
/// it for billing reasons or the daily limit is reached.
const DESCRIPTION_FAILED: &str = "Image description failed";
const GENERATION_FAILED: &str = "Image generation failed";

/// The most characters a context can have.
const MAX_CONTEXT_LEN: usize = 500;

/// How long a waiting picture is kept without anyone asking for its progress. A
/// phone that slept for hours can still come back to its page.
const LONGEST_ABSENCE: Duration = Duration::from_hours(24);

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

/// The jobs that a task still works on. Clones share them. They are kept in
/// memory only, so a pending job that is not among them lost its task, for
/// example when the server stopped.
#[derive(Clone, Default)]
pub struct RunningJobs(Arc<Mutex<HashMap<Uuid, Arc<Notify>>>>);

impl RunningJobs {
    /// Adds the jobs of one click, until the returned `Click` is dropped.
    fn add(&self, jobs: Vec<Job>) -> Click {
        let asked = Arc::new(Notify::new());
        self.update(|running| {
            running.extend(jobs.iter().map(|job| (job.id, Arc::clone(&asked))));
        });
        Click {
            jobs,
            asked,
            running: self.clone(),
        }
    }

    /// Tells the tasks of the jobs with these identifiers that the learner still
    /// waits for them. Returns the identifiers of those that have a task.
    fn ask(&self, ids: &[Uuid]) -> HashSet<Uuid> {
        self.update(|running| {
            let mut with_task = HashSet::new();
            for id in ids {
                if let Some(asked) = running.get(id) {
                    asked.notify_waiters();
                    with_task.insert(*id);
                }
            }
            with_task
        })
    }

    fn update<T>(&self, change: impl FnOnce(&mut HashMap<Uuid, Arc<Notify>>) -> T) -> T {
        // No change can panic halfway, so the map is sound even when poisoned.
        change(&mut self.0.lock().unwrap_or_else(PoisonError::into_inner))
    }
}

/// The jobs of one click, in the pictures' order. They are running until this is
/// dropped, however their task ends.
struct Click {
    jobs: Vec<Job>,
    /// Notified whenever the page asks for the jobs' progress.
    asked: Arc<Notify>,
    running: RunningJobs,
}

impl Drop for Click {
    fn drop(&mut self) {
        self.running.update(|running| {
            for job in &self.jobs {
                running.remove(&job.id);
            }
        });
    }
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
    State(turns): State<ImageTurns>,
    State(running): State<RunningJobs>,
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
        let today = usage_limits::today(&mut conn, Kind::Images).await?;
        if today.is_reached() {
            return Err(AppError::Conflict(today.reason().into()));
        }
        let chat_model = chat_model_settings::primary_model(&mut conn, ChatTask::ImageDescription)
            .await?
            .ok_or(AppError::Conflict(
                "No primary chat model configured for Image Description".into(),
            ))?;
        // Before they are stored: a stored job without a task has failed.
        let click = running.add(jobs.clone());
        store::add_jobs(
            &mut conn,
            jobs.iter().map(|job| (job.id, job.model.name)),
            Utc::now().naive_utc(),
        )
        .await?;
        tokio::spawn(make_pictures(
            ai,
            pool,
            turns,
            chat_model,
            request.into_subject(),
            click,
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

/// Has the scenes described and then draws the pictures, the n-th job's from the
/// n-th scene, all at the same time as far as `turns` allows. They take their
/// turns in order.
async fn make_pictures(
    ai: AiClient,
    pool: DbPool,
    turns: ImageTurns,
    chat_model: &'static ChatModel,
    subject: Subject,
    click: Click,
) {
    let jobs = &click.jobs;
    let scenes =
        match illustration::describe_scenes(&ai, &pool, chat_model, &subject, jobs.len()).await {
            Ok(scenes) => scenes,
            Err(error) => {
                tracing::error!(?error, model = chat_model.name, "describing scenes failed");
                return fail_jobs(&pool, jobs, &reason(&error, DESCRIPTION_FAILED)).await;
            }
        };
    let mut drawings = JoinSet::new();
    for (index, scene) in scenes.into_iter().enumerate() {
        match turn_while_asked(&turns, &pool, &click.asked).await {
            Ok(turn) => {
                let (ai, pool) = (ai.clone(), pool.clone());
                drawings.spawn(make_picture(ai, pool, jobs[index], scene, turn));
            }
            Err(reason) => {
                fail_jobs(&pool, &jobs[index..], &reason).await;
                break;
            }
        }
    }
    while drawings.join_next().await.is_some() {}
}

/// The turn of the next picture. It is tried for at once, and while there is no
/// room again whenever the page asks, so that pictures of a page that was left
/// are never made. Fails with the reason shown to the learner when the daily limit
/// is reached or nobody has asked for `LONGEST_ABSENCE`.
async fn turn_while_asked(
    turns: &ImageTurns,
    pool: &DbPool,
    asked: &Notify,
) -> Result<Turn, String> {
    loop {
        match illustration::next_turn(turns, pool).await {
            Next::Granted(turn) => return Ok(turn),
            Next::Refused(reason) => return Err(reason),
            Next::Wait => timeout(LONGEST_ABSENCE, asked.notified())
                .await
                .map_err(|_| GENERATION_FAILED.to_owned())?,
        }
    }
}

/// Draws the job's picture from `scene` and finishes the job either way.
async fn make_picture(ai: AiClient, pool: DbPool, job: Job, scene: String, turn: Turn) {
    if let Err(error) = draw_and_store(&ai, &pool, job, &scene, turn).await {
        tracing::error!(?error, model = job.model.name, "making a picture failed");
        fail_jobs(&pool, &[job], &reason(&error, GENERATION_FAILED)).await;
    }
}

/// Draws the job's picture and stores it under the job's identifier.
async fn draw_and_store(
    ai: &AiClient,
    pool: &DbPool,
    Job { id, model }: Job,
    scene: &str,
    turn: Turn,
) -> Result<(), Failure> {
    let picture = illustration::draw(ai, pool, model, scene, turn).await?;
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
/// they end with their task.
async fn fail_jobs(pool: &DbPool, jobs: &[Job], reason: &str) {
    let ids: Vec<Uuid> = jobs.iter().map(|job| job.id).collect();
    let failed: Result<(), Failure> = async {
        let mut conn = pool.get().await?;
        store::fail_jobs(&mut conn, &ids, reason).await?;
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
/// Unknown ones are left out. Asking keeps the waiting ones going.
pub async fn progress(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    State(running): State<RunningJobs>,
    extract::Query(JobsQuery { id: ids }): extract::Query<JobsQuery>,
) -> Result<Json<Vec<JobProgress>>, AppError> {
    // Before reading them, so that a job which ends in between is read as finished.
    let running = running.ask(&ids);
    let jobs = store::jobs(&mut conn, &ids)
        .await?
        .into_iter()
        .map(|job| JobProgress {
            id: job.id,
            state: state(job, &running),
        })
        .collect();
    Ok(Json(jobs))
}

/// The state of `job`, given the jobs that have a task.
fn state(job: store::StoredJob, running: &HashSet<Uuid>) -> JobState {
    match job.status.as_str() {
        store::COMPLETED => JobState::Completed,
        store::PENDING if running.contains(&job.id) => JobState::Pending,
        _ => {
            let error = job.error.unwrap_or_else(|| GENERATION_FAILED.to_owned());
            JobState::Failed {
                billing: BillingProvider::is_reason(&error),
                error,
            }
        }
    }
}
