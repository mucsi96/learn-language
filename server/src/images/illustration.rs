//! Makes pictures of what a sentence means: a chat model describes the scenes,
//! then image models draw them.

use diesel_async::AsyncPgConnection;
use tokio::sync::watch;
use uuid::Uuid;

use super::scenes::{self, Subject};
use crate::ai::{AiClient, Picture};
use crate::chat_answers::{self, Failure};
use crate::chat_model_settings::{ChatModel, ChatTask};
use crate::db::DbPool;
use crate::image_model_settings::{self, ImageModel};
use crate::model_usage;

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

/// A picture being drawn, counted from its creation until it is dropped, so it
/// counts no longer however the drawing ends.
struct ActiveDrawing(watch::Sender<usize>);

impl ActiveDrawing {
    fn begin(active: &watch::Sender<usize>) -> Self {
        active.send_modify(|count| *count += 1);
        Self(active.clone())
    }
}

impl Drop for ActiveDrawing {
    fn drop(&mut self) {
        self.0.send_modify(|count| *count -= 1);
    }
}

/// Makes the pictures of `sentence`, one by each of `models`, in their order.
/// All are drawn at the same time, the n-th from the n-th scene `chat_model`
/// describes. A picture that fails is left out, and without usable scenes there
/// is none; the reasons are in the server's log. When the caller gives up
/// waiting, calls already made are still logged, because they are paid for, but
/// no further one is made. `active` holds how many pictures are being drawn.
pub async fn illustrate(
    ai: &AiClient,
    pool: &DbPool,
    chat_model: &'static ChatModel,
    models: &[&'static ImageModel],
    sentence: &str,
    active: &watch::Sender<usize>,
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
    let drawings: Vec<_> = models
        .iter()
        .zip(scenes)
        .map(|(&model, scene)| {
            let (ai, pool) = (ai.clone(), pool.clone());
            let drawing = ActiveDrawing::begin(active);
            tokio::spawn(async move {
                let _drawing = drawing;
                draw(&ai, &pool, model, &scene)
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
            })
        })
        .collect();
    let mut pictures = Vec::new();
    for drawing in drawings {
        pictures.extend(drawing.await.ok().flatten());
    }
    pictures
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
/// picture.
pub async fn draw(
    ai: &AiClient,
    pool: &DbPool,
    model: &ImageModel,
    scene: &str,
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
