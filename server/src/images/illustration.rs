//! Makes pictures of what a sentence means: a chat model describes the scenes,
//! then image models draw them.

use std::time::Duration;

use diesel_async::AsyncPgConnection;
use tokio::sync::watch;
use tokio::time::sleep;
use uuid::Uuid;

use super::scenes::{self, Subject};
use crate::ai::{AiClient, Picture};
use crate::chat_answers::{self, Failure};
use crate::chat_model_settings::{ChatModel, ChatTask};
use crate::db::DbPool;
use crate::image_limits::{ImageTurns, Next, Turn};
use crate::image_model_settings::{self, ImageModel};
use crate::model_usage;

/// How soon a waiting picture of a draft tries again to get its turn.
const RETRY_INTERVAL: Duration = Duration::from_secs(1);

/// A picture that was made, with the identifier to store it under.
pub struct NewPicture {
    pub id: Uuid,
    pub model: &'static ImageModel,
    pub picture: Picture,
}

/// The model of each picture to make for a sentence: every enabled image model
/// as often as its image count says, in the order of the Image Models page.
pub async fn pictures_to_make(
    conn: &mut AsyncPgConnection,
) -> diesel::QueryResult<Vec<&'static ImageModel>> {
    let enabled = image_model_settings::enabled_models(conn).await?;
    Ok(enabled
        .into_iter()
        .flat_map(|(model, count)| std::iter::repeat_n(model, count))
        .collect())
}

/// How many pictures with a known scene are not finished yet.
#[derive(Clone, Copy, Default)]
pub struct ImageCalls {
    /// Those being drawn.
    pub active: usize,
    /// Those whose image model is not asked yet, because the limits leave no room.
    pub waiting: usize,
}

/// A picture being drawn, counted as active from its creation until it is
/// dropped, so it counts no longer however the drawing ends.
struct ActiveDrawing(watch::Sender<ImageCalls>);

impl ActiveDrawing {
    /// Begins to draw one of the waiting pictures.
    fn begin(calls: &watch::Sender<ImageCalls>) -> Self {
        calls.send_modify(|calls| {
            calls.waiting -= 1;
            calls.active += 1;
        });
        Self(calls.clone())
    }
}

impl Drop for ActiveDrawing {
    fn drop(&mut self) {
        self.0.send_modify(|calls| calls.active -= 1);
    }
}

/// Makes the pictures of `sentence`, one by each of `models`, in their order.
/// Each is drawn from the scene in its place among those `chat_model` describes,
/// all at the same time as far as `turns` allows; the others wait. A picture
/// that fails or is beyond the daily limit is left out, and without usable scenes
/// there is none; the reasons are in the server's log. When the caller gives up
/// waiting, calls already made are still logged, because they are paid for, but no
/// further one is made. `calls` counts the pictures of all sentences that share it.
pub async fn illustrate(
    ai: &AiClient,
    pool: &DbPool,
    turns: &ImageTurns,
    chat_model: &'static ChatModel,
    models: &[&'static ImageModel],
    sentence: &str,
    calls: &watch::Sender<ImageCalls>,
) -> Vec<NewPicture> {
    // Tasks of their own go on when this future is dropped.
    let description = tokio::spawn({
        let (ai, pool) = (ai.clone(), pool.clone());
        let subject = Subject::Sentence(sentence.to_owned());
        let count = models.len();
        async move {
            describe_scenes(&ai, &pool, chat_model, &subject, count)
                .await
                .inspect_err(|error| {
                    tracing::error!(?error, model = chat_model.name, "describing scenes failed");
                })
                .ok()
        }
    });
    // A task that panicked has failed, too.
    let scenes = description.await.ok().flatten().unwrap_or_default();
    // One for each of `models`, or none at all.
    calls.send_modify(|calls| calls.waiting += scenes.len());
    let mut drawings = Vec::new();
    for (index, (&model, scene)) in models.iter().zip(scenes).enumerate() {
        let turn = match wait_for_turn(turns, pool).await {
            Ok(turn) => turn,
            Err(reason) => {
                let left_out = models.len() - index;
                tracing::warn!(reason, left_out, "pictures are left out");
                calls.send_modify(|calls| calls.waiting -= left_out);
                break;
            }
        };
        let (ai, pool) = (ai.clone(), pool.clone());
        let drawing = ActiveDrawing::begin(calls);
        drawings.push(tokio::spawn(async move {
            let _drawing = drawing;
            draw(&ai, &pool, model, &scene, turn)
                .await
                .map(|picture| NewPicture {
                    id: Uuid::new_v4(),
                    model,
                    picture,
                })
                .inspect_err(|error| {
                    tracing::error!(?error, model = model.name, "making a picture failed");
                })
                .ok()
        }));
    }
    let mut pictures = Vec::new();
    for drawing in drawings {
        pictures.extend(drawing.await.ok().flatten());
    }
    pictures
}

/// Waits until the limits have room for one more picture. Fails with the reason
/// when the daily limit is reached.
async fn wait_for_turn(turns: &ImageTurns, pool: &DbPool) -> Result<Turn, String> {
    loop {
        match next_turn(turns, pool).await {
            Next::Granted(turn) => return Ok(turn),
            Next::Refused(reason) => return Err(reason),
            Next::Wait => sleep(RETRY_INTERVAL).await,
        }
    }
}

/// What the next picture has to do. It waits, too, when that cannot be told now,
/// because waiting never makes a picture fail.
pub async fn next_turn(turns: &ImageTurns, pool: &DbPool) -> Next {
    turns.try_next(pool).await.unwrap_or_else(|error| {
        tracing::error!(%error, "checking the image limits failed");
        Next::Wait
    })
}

/// Asks for `count` scenes about `subject` and logs the call, whether or not they
/// can be used.
pub async fn describe_scenes(
    ai: &AiClient,
    pool: &DbPool,
    model: &ChatModel,
    subject: &Subject,
    count: usize,
) -> Result<Vec<String>, Failure> {
    let scenes = chat_answers::logged_answer(
        ai,
        pool,
        model,
        ChatTask::ImageDescription,
        &scenes::question(subject, count),
        scenes::read_scenes,
    )
    .await?;
    Ok(scenes::check_scenes(scenes, count)?)
}

/// Has `model` draw `scene` and logs the call, whether or not it brought a
/// picture. The `turn` ends after that.
pub async fn draw(
    ai: &AiClient,
    pool: &DbPool,
    model: &ImageModel,
    scene: &str,
    _turn: Turn,
) -> Result<Picture, Failure> {
    let prompt = format!(
        "A photorealistic image without any text, letters, numbers or signs in it.\n\nScene: {scene}"
    );
    let (drawing, time) = model_usage::timed(ai.draw(model, &prompt)).await;
    let drawing = drawing?;
    // Only now: a connection is not kept while the model draws.
    let mut conn = pool.get().await?;
    model_usage::log_image(&mut conn, model, drawing.tokens, time).await?;
    Ok(drawing.picture.ok_or("the answer has no picture")?)
}
