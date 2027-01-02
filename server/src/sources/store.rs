use diesel::dsl::exists;
use diesel::upsert::excluded;
use diesel::{
    AsChangeset, ExpressionMethods, Insertable, OptionalExtension, QueryDsl, Queryable, Selectable,
    SelectableHelper,
};
use diesel_async::{AsyncConnection, AsyncPgConnection, RunQueryDsl};

use super::{FormatType, NewSource, SourceChanges, SourceContent, is_pdf, stored_card_types};
use crate::documents;
use crate::schema::learn_language::{cards, review_logs, source_groups, sources};
use crate::source_groups::SourceGroup;

#[derive(Queryable, Selectable)]
#[diesel(table_name = sources)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct Source {
    pub id: String,
    pub name: Option<String>,
    pub language_level: Option<String>,
    /// The card types, comma-separated.
    pub card_types: String,
    pub source_type: Option<String>,
    pub ai_language: String,
    pub typing_practice: bool,
    pub card_limit: Option<i32>,
    pub new_card_limit: Option<i32>,
    pub new_card_introduction: String,
    pub learning_partner_id: Option<i32>,
    pub group_id: Option<String>,
    /// The page a PDF source opens at until one of its pages is visited.
    pub start_page: Option<i32>,
    /// The last visited page of a PDF source or an image collection; none until one
    /// is visited.
    pub bookmarked_page: Option<i32>,
    /// The PDF the last visited page belongs to; none for the source's first one, and
    /// for an image collection.
    pub bookmarked_document_id: Option<i32>,
    /// How the words are laid out on the pages of a PDF source or an image
    /// collection.
    pub format_type: Option<String>,
    /// The folder of an audio collection; none for other types.
    pub collection_path: Option<String>,
}

/// Every source with the group it belongs to, if any, in no particular order.
pub async fn list(
    conn: &mut AsyncPgConnection,
) -> diesel::QueryResult<Vec<(Source, Option<SourceGroup>)>> {
    sources::table
        .left_join(source_groups::table)
        .select((Source::as_select(), Option::<SourceGroup>::as_select()))
        .load(conn)
        .await
}

/// The source with the identifier `id`, if there is one.
pub async fn find(conn: &mut AsyncPgConnection, id: &str) -> diesel::QueryResult<Option<Source>> {
    sources::table
        .find(id)
        .select(Source::as_select())
        .first(conn)
        .await
        .optional()
}

/// The source with the identifier `id`, if there is one, locked until the
/// transaction ends.
pub async fn find_for_update(
    conn: &mut AsyncPgConnection,
    id: &str,
) -> diesel::QueryResult<Option<Source>> {
    sources::table
        .find(id)
        .select(Source::as_select())
        .for_update()
        .first(conn)
        .await
        .optional()
}

#[derive(Insertable)]
#[diesel(table_name = sources)]
struct SourceRow<'a> {
    id: &'a str,
    name: &'a str,
    source_type: &'a str,
    card_types: String,
    language_level: &'a str,
    typing_practice: bool,
    card_limit: Option<i32>,
    new_card_limit: Option<i32>,
    new_card_introduction: &'a str,
    ai_language: &'a str,
    learning_partner_id: Option<i32>,
    group_id: Option<&'a str>,
    start_page: Option<i32>,
    format_type: Option<&'a str>,
    collection_path: Option<&'a str>,
}

impl<'a> From<&'a NewSource> for SourceRow<'a> {
    fn from(source: &'a NewSource) -> Self {
        let (start_page, format_type, collection_path) = match &source.content {
            SourceContent::Pdf {
                start_page,
                format_type,
                ..
            } => (Some(*start_page), *format_type, None),
            SourceContent::Images { format_type } => (Some(1), *format_type, None),
            SourceContent::WordTriage => (Some(1), None, None),
            SourceContent::AudioCollection { collection_path } => {
                (None, None, Some(collection_path.as_str()))
            }
            SourceContent::Json | SourceContent::EbookDictionary => (None, None, None),
        };
        Self {
            id: &source.id,
            name: &source.name,
            source_type: source.content.source_type().as_str(),
            card_types: stored_card_types(&source.card_types),
            language_level: source.language_level.as_str(),
            typing_practice: source.typing_practice,
            card_limit: source.card_limit,
            new_card_limit: source.new_card_limit,
            new_card_introduction: source.new_card_introduction.as_str(),
            ai_language: source.ai_language.as_str(),
            learning_partner_id: source.learning_partner_id,
            group_id: source.group_id.as_deref(),
            start_page,
            format_type: format_type.map(FormatType::as_str),
            collection_path,
        }
    }
}

/// Saves `source` under its identifier, with its PDF if it has one. A source
/// that already has the identifier gets the new values and forgets the page and
/// the PDF shown last; its other columns, its cards, its PDFs and its page
/// images are kept.
pub async fn save(conn: &mut AsyncPgConnection, source: &NewSource) -> diesel::QueryResult<Source> {
    conn.transaction(async |conn| {
        let saved = diesel::insert_into(sources::table)
            .values(SourceRow::from(source))
            .on_conflict(sources::id)
            .do_update()
            .set((
                sources::name.eq(excluded(sources::name)),
                sources::source_type.eq(excluded(sources::source_type)),
                sources::card_types.eq(excluded(sources::card_types)),
                sources::language_level.eq(excluded(sources::language_level)),
                sources::typing_practice.eq(excluded(sources::typing_practice)),
                sources::card_limit.eq(excluded(sources::card_limit)),
                sources::new_card_limit.eq(excluded(sources::new_card_limit)),
                sources::new_card_introduction.eq(excluded(sources::new_card_introduction)),
                sources::ai_language.eq(excluded(sources::ai_language)),
                sources::learning_partner_id.eq(excluded(sources::learning_partner_id)),
                sources::group_id.eq(excluded(sources::group_id)),
                sources::start_page.eq(excluded(sources::start_page)),
                sources::format_type.eq(excluded(sources::format_type)),
                sources::collection_path.eq(excluded(sources::collection_path)),
                sources::bookmarked_page.eq(None::<i32>),
                sources::bookmarked_document_id.eq(None::<i32>),
            ))
            .returning(Source::as_returning())
            .get_result(conn)
            .await?;
        if let SourceContent::Pdf { file_name, .. } = &source.content {
            // The source just saved stays locked, so no other request can attach
            // the file at the same time.
            documents::attach(conn, &source.id, file_name).await?;
        }
        Ok(saved)
    })
    .await
}

/// Adds `source`, unless a source already has its identifier. The source that
/// has it now; one that was there keeps all its values.
pub async fn add_or_keep(
    conn: &mut AsyncPgConnection,
    source: &NewSource,
) -> diesel::QueryResult<Source> {
    diesel::insert_into(sources::table)
        .values(SourceRow::from(source))
        .on_conflict(sources::id)
        // Changes nothing, but unlike doing nothing it returns the kept row,
        // also when another request has just added it.
        .do_update()
        .set(sources::name.eq(sources::name))
        .returning(Source::as_returning())
        .get_result(conn)
        .await
}

/// The columns an update writes; one that is `None` is left as stored.
#[derive(AsChangeset)]
#[diesel(table_name = sources)]
struct SourceChangeset<'a> {
    name: &'a str,
    card_types: String,
    language_level: &'a str,
    card_limit: Option<i32>,
    new_card_limit: Option<i32>,
    new_card_introduction: &'a str,
    ai_language: &'a str,
    typing_practice: bool,
    start_page: Option<i32>,
    format_type: Option<&'a str>,
}

/// Writes `changes` to the source `id`, leaving its other columns as they are.
/// The partner and the group are set apart from the changeset, so that `None`
/// clears them.
/// Whether there was such a source.
pub async fn update(
    conn: &mut AsyncPgConnection,
    id: &str,
    changes: &SourceChanges,
) -> diesel::QueryResult<bool> {
    let changeset = SourceChangeset {
        name: &changes.name,
        card_types: stored_card_types(&changes.card_types),
        language_level: changes.language_level.as_str(),
        card_limit: changes.card_limit,
        new_card_limit: changes.new_card_limit,
        new_card_introduction: changes.new_card_introduction.as_str(),
        ai_language: changes.ai_language.as_str(),
        typing_practice: changes.typing_practice,
        start_page: changes.start_page,
        format_type: changes.format_type.map(FormatType::as_str),
    };
    let updated = diesel::update(sources::table.find(id))
        .set((
            &changeset,
            sources::learning_partner_id.eq(changes.learning_partner_id),
            sources::group_id.eq(changes.group_id.as_deref()),
        ))
        .execute(conn)
        .await?;
    Ok(updated > 0)
}

/// Remembers `page` as the last visited page of the source `id`, with the PDF
/// `document_id` it belongs to; none for an image collection.
pub async fn remember_page(
    conn: &mut AsyncPgConnection,
    id: &str,
    document_id: Option<i32>,
    page: i32,
) -> diesel::QueryResult<()> {
    diesel::update(sources::table.find(id))
        .set((
            sources::bookmarked_page.eq(page),
            sources::bookmarked_document_id.eq(document_id),
        ))
        .execute(conn)
        .await?;
    Ok(())
}

/// What became of a request to add a PDF to a source.
pub enum Addition {
    Added,
    NotFound,
    /// The source is of another type, so nothing was stored.
    NotPdf,
}

/// Stores the PDF `data` under the name `file_name` and gives it to the source
/// `id`. Nothing is stored unless that is a PDF source: a file of the same name
/// may belong to other sources, which would show the new content.
pub async fn add_document(
    conn: &mut AsyncPgConnection,
    id: &str,
    file_name: &str,
    data: &[u8],
) -> diesel::QueryResult<Addition> {
    conn.transaction(async |conn| {
        // Locked, so the source keeps its type and no other request can attach
        // the file at the same time.
        let Some(source) = find_for_update(conn, id).await? else {
            return Ok(Addition::NotFound);
        };
        if !is_pdf(&source) {
            return Ok(Addition::NotPdf);
        }
        documents::save_file(conn, file_name, data).await?;
        documents::attach(conn, id, file_name).await?;
        Ok(Addition::Added)
    })
    .await
}

/// What became of a request to delete a source.
pub enum Deletion {
    Deleted,
    NotFound,
    /// One of its cards has been graded, so nothing was deleted.
    Graded,
}

/// Deletes the source `id` with its cards, unless any of them has been graded.
/// The study sessions of the source, and their entries for its cards, go with
/// them by themselves.
pub async fn delete(conn: &mut AsyncPgConnection, id: &str) -> diesel::QueryResult<Deletion> {
    conn.transaction(async |conn| {
        // Locked, so no card can be added to the source while it is deleted.
        let found = sources::table
            .find(id)
            .select(sources::id)
            .for_update()
            .first::<String>(conn)
            .await
            .optional()?;
        if found.is_none() {
            return Ok(Deletion::NotFound);
        }
        let its_cards = cards::table
            .filter(cards::source_id.eq(id))
            .select(cards::id);
        let graded = diesel::select(exists(
            review_logs::table.filter(review_logs::card_id.eq_any(its_cards)),
        ))
        .get_result::<bool>(conn)
        .await?;
        if graded {
            return Ok(Deletion::Graded);
        }
        diesel::delete(cards::table.filter(cards::source_id.eq(id)))
            .execute(conn)
            .await?;
        diesel::delete(sources::table.find(id))
            .execute(conn)
            .await?;
        Ok(Deletion::Deleted)
    })
    .await
}
