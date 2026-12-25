use diesel::{OptionalExtension, QueryDsl, Queryable, Selectable, SelectableHelper};
use diesel_async::{AsyncPgConnection, RunQueryDsl};
use uuid::Uuid;

use crate::schema::learn_language::example_images;

/// A stored picture: its bytes and their media type.
#[derive(Queryable, Selectable)]
#[diesel(table_name = example_images)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct Picture {
    pub content_type: String,
    pub data: Vec<u8>,
}

/// The picture with the identifier `id`, if there is one.
pub async fn find(conn: &mut AsyncPgConnection, id: Uuid) -> diesel::QueryResult<Option<Picture>> {
    example_images::table
        .find(id)
        .select(Picture::as_select())
        .first(conn)
        .await
        .optional()
}
