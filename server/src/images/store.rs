use std::slice;

use chrono::NaiveDateTime;
use diesel::{
    ExpressionMethods, OptionalExtension, QueryDsl, Queryable, Selectable, SelectableHelper,
};
use diesel_async::{AsyncConnection, AsyncPgConnection, RunQueryDsl};
use uuid::Uuid;

use super::NewPicture;
use crate::ai::Picture;
use crate::schema::learn_language::{example_images, image_generation_jobs};

/// How far a job is, as stored.
pub const PENDING: &str = "PENDING";
pub const COMPLETED: &str = "COMPLETED";
const FAILED: &str = "FAILED";

/// The picture with the identifier `id`, if there is one.
pub async fn find(conn: &mut AsyncPgConnection, id: Uuid) -> diesel::QueryResult<Option<Picture>> {
    let picture = example_images::table
        .find(id)
        .select((example_images::content_type, example_images::data))
        .first(conn)
        .await
        .optional()?;
    Ok(picture.map(|(content_type, data)| Picture { content_type, data }))
}

/// Stores the pictures under their identifiers.
pub async fn add(
    conn: &mut AsyncPgConnection,
    pictures: &[NewPicture],
    now: NaiveDateTime,
) -> diesel::QueryResult<()> {
    let rows: Vec<_> = pictures
        .iter()
        .map(|NewPicture { id, picture, .. }| {
            (
                example_images::id.eq(id),
                example_images::content_type.eq(&picture.content_type),
                example_images::data.eq(&picture.data),
                example_images::created_at.eq(now),
            )
        })
        .collect();
    diesel::insert_into(example_images::table)
        .values(rows)
        .execute(conn)
        .await?;
    Ok(())
}

/// Deletes every picture but those with the identifiers `kept` for good. Returns
/// how many it deleted.
pub async fn delete_all_but(
    conn: &mut AsyncPgConnection,
    kept: &[Uuid],
) -> diesel::QueryResult<usize> {
    diesel::delete(example_images::table.filter(example_images::id.ne_all(kept)))
        .execute(conn)
        .await
}

/// A picture asked for, and what became of it.
#[derive(Queryable, Selectable)]
#[diesel(table_name = image_generation_jobs)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct StoredJob {
    pub id: Uuid,
    pub status: String,
    pub error: Option<String>,
}

/// Adds a pending job for each identifier and full name of an image model.
pub async fn add_jobs(
    conn: &mut AsyncPgConnection,
    jobs: impl Iterator<Item = (Uuid, &str)>,
    now: NaiveDateTime,
) -> diesel::QueryResult<()> {
    let rows: Vec<_> = jobs
        .map(|(id, model)| {
            (
                image_generation_jobs::id.eq(id),
                image_generation_jobs::status.eq(PENDING),
                image_generation_jobs::model.eq(model),
                image_generation_jobs::created_at.eq(now),
            )
        })
        .collect();
    diesel::insert_into(image_generation_jobs::table)
        .values(rows)
        .execute(conn)
        .await?;
    Ok(())
}

/// The jobs with these identifiers, as far as they exist.
pub async fn jobs(
    conn: &mut AsyncPgConnection,
    ids: &[Uuid],
) -> diesel::QueryResult<Vec<StoredJob>> {
    image_generation_jobs::table
        .filter(image_generation_jobs::id.eq_any(ids))
        .select(StoredJob::as_select())
        .load(conn)
        .await
}

/// Stores the `picture` and completes the job with the same identifier, both or
/// neither.
pub async fn complete_job(
    conn: &mut AsyncPgConnection,
    picture: &NewPicture,
    now: NaiveDateTime,
) -> diesel::QueryResult<()> {
    conn.transaction(async |conn| {
        add(conn, slice::from_ref(picture), now).await?;
        diesel::update(image_generation_jobs::table.find(picture.id))
            .set(image_generation_jobs::status.eq(COMPLETED))
            .execute(conn)
            .await?;
        Ok(())
    })
    .await
}

/// Ends the jobs without a picture, for the `reason` shown to the learner.
pub async fn fail_jobs(
    conn: &mut AsyncPgConnection,
    ids: &[Uuid],
    reason: &str,
) -> diesel::QueryResult<()> {
    diesel::update(image_generation_jobs::table.filter(image_generation_jobs::id.eq_any(ids)))
        .set((
            image_generation_jobs::status.eq(FAILED),
            image_generation_jobs::error.eq(reason),
        ))
        .execute(conn)
        .await?;
    Ok(())
}
