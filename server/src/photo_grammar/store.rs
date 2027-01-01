use chrono::{NaiveDateTime, TimeDelta};
use diesel::upsert::excluded;
use diesel::{ExpressionMethods, OptionalExtension, QueryDsl};
use diesel_async::{AsyncPgConnection, RunQueryDsl};
use uuid::Uuid;

use crate::ai::Picture;
use crate::schema::learn_language::pending_photos;

/// How long a photo waits from when it was captured.
const WAITING_TIME: TimeDelta = TimeDelta::hours(24);

/// The identifier of the photo of the learner `user_id` that waits at the source
/// `source_id`, if there is one.
pub async fn waiting_at(
    conn: &mut AsyncPgConnection,
    user_id: &str,
    source_id: &str,
    now: NaiveDateTime,
) -> diesel::QueryResult<Option<Uuid>> {
    pending_photos::table
        .filter(pending_photos::user_id.eq(user_id))
        .filter(pending_photos::source_id.eq(source_id))
        .filter(pending_photos::expires_at.gt(now))
        .select(pending_photos::id)
        .first(conn)
        .await
        .optional()
}

/// The photo `id`, if it is one of the learner `user_id` and waits.
pub async fn picture(
    conn: &mut AsyncPgConnection,
    user_id: &str,
    id: Uuid,
    now: NaiveDateTime,
) -> diesel::QueryResult<Option<Picture>> {
    let photo = pending_photos::table
        .find(id)
        .filter(pending_photos::user_id.eq(user_id))
        .filter(pending_photos::expires_at.gt(now))
        .select((pending_photos::content_type, pending_photos::image_data))
        .first(conn)
        .await
        .optional()?;
    Ok(photo.map(|(content_type, data)| Picture { content_type, data }))
}

/// Lets `photo`, captured `now`, wait at the source `source_id` for the learner
/// `user_id`, in place of the one before. It gets an identifier of its own, so nobody
/// takes it for the one before.
pub async fn keep(
    conn: &mut AsyncPgConnection,
    user_id: &str,
    source_id: &str,
    photo: &Picture,
    now: NaiveDateTime,
) -> diesel::QueryResult<()> {
    diesel::insert_into(pending_photos::table)
        .values((
            pending_photos::id.eq(Uuid::new_v4()),
            pending_photos::user_id.eq(user_id),
            pending_photos::source_id.eq(source_id),
            pending_photos::image_data.eq(&photo.data),
            pending_photos::content_type.eq(&photo.content_type),
            pending_photos::created_at.eq(now),
            pending_photos::expires_at.eq(now + WAITING_TIME),
        ))
        .on_conflict((pending_photos::user_id, pending_photos::source_id))
        .do_update()
        .set((
            pending_photos::id.eq(excluded(pending_photos::id)),
            pending_photos::image_data.eq(excluded(pending_photos::image_data)),
            pending_photos::content_type.eq(excluded(pending_photos::content_type)),
            pending_photos::created_at.eq(excluded(pending_photos::created_at)),
            pending_photos::expires_at.eq(excluded(pending_photos::expires_at)),
        ))
        .execute(conn)
        .await?;
    Ok(())
}

/// Deletes the photo of the learner `user_id` at the source `source_id`, if there is one.
pub async fn discard(
    conn: &mut AsyncPgConnection,
    user_id: &str,
    source_id: &str,
) -> diesel::QueryResult<()> {
    diesel::delete(
        pending_photos::table
            .filter(pending_photos::user_id.eq(user_id))
            .filter(pending_photos::source_id.eq(source_id)),
    )
    .execute(conn)
    .await?;
    Ok(())
}

/// Deletes the photo `id`, unless it is gone already. One captured in its place stays.
pub async fn delete(conn: &mut AsyncPgConnection, id: Uuid) -> diesel::QueryResult<()> {
    diesel::delete(pending_photos::table.find(id))
        .execute(conn)
        .await?;
    Ok(())
}

/// Deletes every photo that no longer waits. Returns how many it deleted.
pub async fn delete_expired(
    conn: &mut AsyncPgConnection,
    now: NaiveDateTime,
) -> diesel::QueryResult<usize> {
    diesel::delete(pending_photos::table.filter(pending_photos::expires_at.le(now)))
        .execute(conn)
        .await
}
