//! The learner's learning sources: the textbooks, word lists and card sets
//! their flashcards come from.

use axum::extract::DefaultBodyLimit;
use axum::http::StatusCode;
use axum::routing::{get, post, put};
use axum::{Json, Router};
use diesel::result::{DatabaseErrorKind, Error as DieselError};
use diesel_async::AsyncPgConnection;
use serde::{Deserialize, Serialize};

use crate::AppState;
use crate::auth::{CreateDeck, ReadDecks};
use crate::cards;
use crate::db::DbConn;
use crate::documents::{self, Document};
use crate::error::AppError;
use crate::extract;
use crate::identifier::readable_id;
use crate::source_groups::SourceGroup;
use crate::word_triage;

mod collection_path;
mod page_images;
mod store;

pub(crate) use collection_path::{CollectionPath, is_slug};
pub use store::remember_page;

pub fn routes() -> Router<AppState> {
    // The identifier travels in the query: an empty one is allowed, and a
    // path segment could not carry it.
    Router::new()
        .route("/sources", get(list).post(create))
        .route("/source", get(show).put(update).delete(remove))
        .route(
            "/source-document",
            put(add_document).layer(DefaultBodyLimit::max(documents::MAX_FILE_LEN)),
        )
        .route(
            "/source-image",
            post(page_images::add)
                .delete(page_images::remove)
                .layer(DefaultBodyLimit::max(documents::MAX_FILE_LEN)),
        )
}

/// A source's identifier, name and level.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SourceSummary {
    id: String,
    name: String,
    language_level: String,
}

impl From<store::Source> for SourceSummary {
    fn from(source: store::Source) -> Self {
        Self {
            id: source.id,
            name: source.name.unwrap_or_default(),
            language_level: source.language_level.unwrap_or_default(),
        }
    }
}

/// A source as the Sources page lists it.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ListedSource {
    #[serde(flatten)]
    source: SourceSummary,
    source_type: String,
    /// The page a PDF source or an image collection opens at; none for other types.
    opening_page: Option<i32>,
    /// The source group it belongs to, if any.
    group: Option<SourceGroup>,
    /// The words that wait for the learner to decide on them; 0 for other types than
    /// word triage.
    words_to_triage: i64,
    cards: cards::CardCounts,
}

/// A source with what its own page shows.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SourceDetails {
    id: String,
    name: String,
    card_types: Vec<String>,
    language_level: String,
    source_type: String,
    ai_language: String,
    typing_practice: bool,
    /// Most cards in a day's study session; none when unlimited.
    card_limit: Option<i32>,
    /// Most new cards in a day's study session; none when unlimited.
    new_card_limit: Option<i32>,
    new_card_introduction: String,
    /// Cards ready to study; drafts are not counted.
    card_count: i64,
    /// The partner the learner studies the source with; none when alone.
    learning_partner_id: Option<i32>,
    /// The source group it belongs to, if any.
    group_id: Option<String>,
    /// The page a PDF source or an image collection opens at; none for other types.
    opening_page: Option<i32>,
    /// How the words are laid out in the PDF; none for other types, and for a
    /// PDF source that never needed one.
    format_type: Option<String>,
    /// The PDFs of a PDF source, in the order they were added; empty for other
    /// types.
    file_names: Vec<String>,
    /// The PDF a page belongs to when none is named; none without a PDF.
    opening_file_name: Option<String>,
    /// The folder of an audio collection; none for other types.
    collection_path: Option<String>,
}

#[derive(Deserialize)]
struct SourceQuery {
    id: String,
}

async fn show(
    _: ReadDecks,
    DbConn(mut conn): DbConn,
    extract::Query(SourceQuery { id }): extract::Query<SourceQuery>,
) -> Result<Json<SourceDetails>, AppError> {
    let source = store::find(&mut conn, &id)
        .await?
        .ok_or(AppError::NotFound)?;
    let card_count = cards::store::count_ready(&mut conn, &source.id).await?;
    let documents = if is_pdf(&source) {
        documents::of_source(&mut conn, &source.id).await?
    } else {
        Vec::new()
    };
    Ok(Json(SourceDetails {
        opening_page: opening_page(&source),
        opening_file_name: opening_document(&documents, source.bookmarked_document_id)
            .map(|document| document.file_name.clone()),
        file_names: documents
            .into_iter()
            .map(|document| document.file_name)
            .collect(),
        format_type: source.format_type,
        card_types: source.card_types.split(',').map(String::from).collect(),
        name: source.name.unwrap_or_default(),
        language_level: source.language_level.unwrap_or_default(),
        source_type: source.source_type.unwrap_or_default(),
        ai_language: source.ai_language,
        typing_practice: source.typing_practice,
        card_limit: source.card_limit,
        new_card_limit: source.new_card_limit,
        new_card_introduction: source.new_card_introduction,
        learning_partner_id: source.learning_partner_id,
        group_id: source.group_id,
        collection_path: source.collection_path,
        id: source.id,
        card_count,
    }))
}

/// Changes the settings the Edit Source dialog can change; the identifier, the
/// source type, the collection folder and every other setting stay.
async fn update(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(SourceQuery { id }): extract::Query<SourceQuery>,
    extract::Json(changes): extract::Json<SourceChanges>,
) -> Result<StatusCode, AppError> {
    let source = store::find(&mut conn, &id)
        .await?
        .ok_or(AppError::NotFound)?;
    let changes = changes
        .fitted_to(&source)
        .map_err(|reason| AppError::Invalid(reason.into()))?;
    let updated = store::update(&mut conn, &id, &changes)
        .await
        .map_err(reference_error)?;
    if updated {
        Ok(StatusCode::NO_CONTENT)
    } else {
        Err(AppError::NotFound)
    }
}

/// Deletes the source with its cards for good, unless any card has been graded.
async fn remove(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(SourceQuery { id }): extract::Query<SourceQuery>,
) -> Result<StatusCode, AppError> {
    match store::delete(&mut conn, &id).await? {
        store::Deletion::Deleted => Ok(StatusCode::NO_CONTENT),
        store::Deletion::NotFound => Err(AppError::NotFound),
        store::Deletion::Graded => Err(AppError::Conflict(
            "A source with graded cards cannot be deleted".into(),
        )),
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct AddDocumentQuery {
    /// The source that gets the PDF.
    id: String,
    file_name: String,
}

/// Adds the PDF that is the request's body to a PDF source, in place of any
/// other of its name.
async fn add_document(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(AddDocumentQuery { id, file_name }): extract::Query<AddDocumentQuery>,
    extract::Bytes(pdf): extract::Bytes,
) -> Result<StatusCode, AppError> {
    documents::check_pdf_name(&file_name)?;
    match store::add_document(&mut conn, &id, &file_name, &pdf).await? {
        store::Addition::Added => Ok(StatusCode::NO_CONTENT),
        store::Addition::NotFound => Err(AppError::NotFound),
        store::Addition::NotPdf => Err(AppError::Invalid("Only a PDF source can have PDFs".into())),
    }
}

async fn list(_: ReadDecks, DbConn(mut conn): DbConn) -> Result<Json<Vec<ListedSource>>, AppError> {
    let mut sources = store::list(&mut conn).await?;
    // By code point, so the order never depends on the database's collation.
    sources.sort_by(|(a, _), (b, _)| a.id.cmp(&b.id));
    let mut card_counts = cards::count_by_source(&mut conn).await?;
    let word_counts = word_triage::count_by_source(&mut conn).await?;
    let listed = sources
        .into_iter()
        .map(|(mut source, group)| ListedSource {
            // A source without cards is not among the counts.
            cards: card_counts.remove(&source.id).unwrap_or_default(),
            // A source added again with another type may still have words, but no page
            // to decide on them.
            words_to_triage: word_counts
                .get(&source.id)
                .copied()
                .filter(|_| takes_word_lists(&source))
                .unwrap_or_default(),
            opening_page: opening_page(&source),
            source_type: source.source_type.take().unwrap_or_default(),
            source: source.into(),
            group,
        })
        .collect();
    Ok(Json(listed))
}

/// The page a PDF source or an image collection opens at: the last visited one or,
/// until a page is visited, its start page. None for other types.
fn opening_page(source: &store::Source) -> Option<i32> {
    (is_pdf(source) || has_page_images(source))
        .then(|| source.bookmarked_page.or(source.start_page).unwrap_or(1))
}

/// The PDF of the source `source_id` to show: the one named `file_name` or, when
/// none is named, the one the source opens with. None when there is no such
/// source or it has no such PDF.
pub(crate) async fn document_to_show(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    file_name: Option<&str>,
) -> diesel::QueryResult<Option<Document>> {
    let Some(source) = store::find(conn, source_id).await? else {
        return Ok(None);
    };
    let documents = documents::of_source(conn, source_id).await?;
    let document = match file_name {
        Some(name) => documents.iter().find(|document| document.file_name == name),
        None => opening_document(&documents, source.bookmarked_document_id),
    };
    Ok(document.cloned())
}

/// The PDF a source with these `documents` opens with: the one shown last or,
/// until one is remembered, its first.
fn opening_document(documents: &[Document], last_shown: Option<i32>) -> Option<&Document> {
    documents
        .iter()
        .find(|document| Some(document.id) == last_shown)
        .or(documents.first())
}

fn is_pdf(source: &store::Source) -> bool {
    source.source_type.as_deref() == Some(SourceType::Pdf.as_str())
}

fn has_page_images(source: &store::Source) -> bool {
    source.source_type.as_deref() == Some(SourceType::Images.as_str())
}

fn takes_word_lists(source: &store::Source) -> bool {
    source.source_type.as_deref() == Some(SourceType::WordTriage.as_str())
}

fn is_audio_collection(source: &store::Source) -> bool {
    source.source_type.as_deref() == Some(SourceType::AudioCollection.as_str())
}

/// Adds the source, or replaces the one that already has its identifier.
async fn create(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Json(source): extract::Json<NewSource>,
) -> Result<(StatusCode, Json<SourceSummary>), AppError> {
    if let SourceContent::Pdf { file_name, .. } = &source.content
        && !documents::file_exists(&mut conn, file_name).await?
    {
        return Err(AppError::Invalid("the PDF has not been uploaded".into()));
    }
    let saved = store::save(&mut conn, &source)
        .await
        .map_err(reference_error)?;
    Ok((StatusCode::CREATED, Json(saved.into())))
}

/// A source group or learning partner that does not exist (or was just
/// deleted) is the caller's mistake, not the server's.
fn reference_error(error: DieselError) -> AppError {
    match error {
        DieselError::DatabaseError(DatabaseErrorKind::ForeignKeyViolation, info)
            if info.constraint_name() == Some("sources_group_fkey") =>
        {
            AppError::NotFound
        }
        DieselError::DatabaseError(DatabaseErrorKind::ForeignKeyViolation, _) => {
            AppError::Invalid("no such learning partner".into())
        }
        error => error.into(),
    }
}

/// The identifier of the source group of the source `source_id`, which is none
/// for a source without a group; or none at all when there is no such source.
pub(crate) async fn group_id(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> diesel::QueryResult<Option<Option<String>>> {
    let source = store::find(conn, source_id).await?;
    Ok(source.map(|source| source.group_id))
}

/// Whether the source `source_id` holds cards of `card_type`, or none when
/// there is no such source.
pub(crate) async fn holds_card_type(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    card_type: CardType,
) -> diesel::QueryResult<Option<bool>> {
    let source = store::find(conn, source_id).await?;
    Ok(source.map(|source| {
        source
            .card_types
            .split(',')
            .any(|stored| stored == card_type.as_str())
    }))
}

/// Whether the pages of the source `source_id` are images, or none when there is no
/// such source.
pub(crate) async fn is_image_collection(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> diesel::QueryResult<Option<bool>> {
    let source = store::find(conn, source_id).await?;
    Ok(source.as_ref().map(has_page_images))
}

/// Whether word lists can be uploaded to the source `source_id`, or none when there is
/// no such source.
pub(crate) async fn is_word_triage(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> diesel::QueryResult<Option<bool>> {
    let source = store::find(conn, source_id).await?;
    Ok(source.as_ref().map(takes_word_lists))
}

/// The same as `is_word_triage`, and locks the source until the transaction ends, so it
/// can neither change nor be deleted in between.
pub(crate) async fn lock_word_triage(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> diesel::QueryResult<Option<bool>> {
    let source = store::find_for_update(conn, source_id).await?;
    Ok(source.as_ref().map(takes_word_lists))
}

/// The folder of the audio collection `source_id`. Refuses a source that does not exist or
/// is of another type.
pub(crate) async fn collection_path(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> Result<CollectionPath, AppError> {
    let source = store::find(conn, source_id)
        .await?
        .ok_or(AppError::NotFound)?;
    if !is_audio_collection(&source) {
        return Err(AppError::Invalid(
            "Only an audio collection has stories".into(),
        ));
    }
    CollectionPath::try_from(source.collection_path.unwrap_or_default())
        .map_err(|reason| AppError::internal(format!("stored folder of {source_id:?}: {reason}")))
}

/// The language the AI talks to the learner in about the cards of the source
/// `source_id`, or none when there is no such source.
pub(crate) async fn ai_language(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> Result<Option<AiLanguage>, AppError> {
    let Some(source) = store::find(conn, source_id).await? else {
        return Ok(None);
    };
    let language = AiLanguage::parse(&source.ai_language).ok_or_else(|| {
        AppError::internal(format!(
            "unknown stored AI language {:?}",
            source.ai_language
        ))
    })?;
    Ok(Some(language))
}

/// Whether learners type their answers to the cards of the source `source_id`, or
/// none when there is no such source.
pub(crate) async fn typing_practice(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> diesel::QueryResult<Option<bool>> {
    let source = store::find(conn, source_id).await?;
    Ok(source.map(|source| source.typing_practice))
}

/// The level of the source of the book titled `title`, or none while it has
/// none. A book without a source, found by the identifier `id`, gets one first.
pub(crate) async fn book_level(
    conn: &mut AsyncPgConnection,
    id: &str,
    title: &str,
) -> diesel::QueryResult<Option<LanguageLevel>> {
    let new_book = NewSource {
        id: id.to_owned(),
        name: title.to_owned(),
        content: SourceContent::EbookDictionary,
        card_types: vec![CardType::Vocabulary],
        language_level: LanguageLevel::A2,
        typing_practice: false,
        card_limit: None,
        new_card_limit: None,
        new_card_introduction: NewCardIntroduction::Direct,
        ai_language: AiLanguage::Hungarian,
        learning_partner_id: None,
        group_id: None,
    };
    let source = store::add_or_keep(conn, &new_book).await?;
    Ok(level_of(&source))
}

/// The level of the source `source_id`, or none when there is no such source or it
/// has no level.
pub(crate) async fn language_level(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> diesel::QueryResult<Option<LanguageLevel>> {
    let source = store::find(conn, source_id).await?;
    Ok(source.as_ref().and_then(level_of))
}

fn level_of(source: &store::Source) -> Option<LanguageLevel> {
    LanguageLevel::parse(source.language_level.as_deref()?)
}

/// How the words of a source are laid out in its PDF, and the level its learners
/// are at.
pub(crate) struct WordLayout {
    pub(crate) format_type: FormatType,
    pub(crate) language_level: LanguageLevel,
}

/// The word layout of the source `source_id`, or none when there is no such
/// source or it lacks a format type or a level.
pub(crate) async fn word_layout(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> diesel::QueryResult<Option<WordLayout>> {
    let source = store::find(conn, source_id).await?;
    Ok(source.and_then(|source| {
        Some(WordLayout {
            format_type: FormatType::parse(source.format_type.as_deref()?)?,
            language_level: level_of(&source)?,
        })
    }))
}

/// Where a source's cards come from.
#[derive(Clone, Copy, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
enum SourceType {
    /// Cards imported from a JSON array.
    Json,
    /// Words looked up in an e-book.
    EbookDictionary,
    /// Pages of a PDF.
    Pdf,
    /// Pages that are images.
    Images,
    /// Words of uploaded word lists that the learner decides on.
    WordTriage,
    /// Words of recorded stories.
    AudioCollection,
}

impl SourceType {
    fn as_str(self) -> &'static str {
        match self {
            Self::Json => "JSON",
            Self::EbookDictionary => "EBOOK_DICTIONARY",
            Self::Pdf => "PDF",
            Self::Images => "IMAGES",
            Self::WordTriage => "WORD_TRIAGE",
            Self::AudioCollection => "AUDIO_COLLECTION",
        }
    }
}

/// A new source's type, with the settings only that type has.
enum SourceContent {
    Json,
    EbookDictionary,
    Pdf {
        file_name: String,
        /// The page the source opens at until one is visited.
        start_page: i32,
        format_type: Option<FormatType>,
    },
    /// Its page images are added later, one by one.
    Images {
        format_type: Option<FormatType>,
    },
    /// Its word lists are uploaded later.
    WordTriage,
    AudioCollection {
        collection_path: CollectionPath,
    },
}

impl SourceContent {
    fn source_type(&self) -> SourceType {
        match self {
            Self::Json => SourceType::Json,
            Self::EbookDictionary => SourceType::EbookDictionary,
            Self::Pdf { .. } => SourceType::Pdf,
            Self::Images { .. } => SourceType::Images,
            Self::WordTriage => SourceType::WordTriage,
            Self::AudioCollection { .. } => SourceType::AudioCollection,
        }
    }
}

/// The kinds of cards a source holds, declared in the order they are offered,
/// which is also the order a source keeps them in.
#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Deserialize, Serialize)]
#[serde(rename_all = "UPPERCASE")]
pub(crate) enum CardType {
    /// A German word with its translations and examples.
    Vocabulary,
    /// A German sentence with its translations, to practise speaking.
    Speech,
    /// A German sentence that practises a grammar topic.
    Grammar,
    /// A question and its answer.
    Simple,
}

impl CardType {
    /// Every card type, in the order they are offered.
    pub(crate) const ALL: [Self; 4] = [Self::Vocabulary, Self::Speech, Self::Grammar, Self::Simple];

    pub(crate) const fn as_str(self) -> &'static str {
        match self {
            Self::Vocabulary => "VOCABULARY",
            Self::Speech => "SPEECH",
            Self::Grammar => "GRAMMAR",
            Self::Simple => "SIMPLE",
        }
    }

    /// The card type a stored value names, if any.
    pub(crate) fn parse(stored: &str) -> Option<Self> {
        Self::ALL
            .into_iter()
            .find(|card_type| card_type.as_str() == stored)
    }
}

/// How the words are laid out on a source's pages.
#[derive(Clone, Copy, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub(crate) enum FormatType {
    WordListWithExamples,
    WordListWithFormsAndExamples,
    FlowingText,
}

impl FormatType {
    const ALL: [Self; 3] = [
        Self::WordListWithExamples,
        Self::WordListWithFormsAndExamples,
        Self::FlowingText,
    ];

    fn as_str(self) -> &'static str {
        match self {
            Self::WordListWithExamples => "WORD_LIST_WITH_EXAMPLES",
            Self::WordListWithFormsAndExamples => "WORD_LIST_WITH_FORMS_AND_EXAMPLES",
            Self::FlowingText => "FLOWING_TEXT",
        }
    }

    /// The format type a stored value names, if any.
    fn parse(stored: &str) -> Option<Self> {
        Self::ALL
            .into_iter()
            .find(|format_type| format_type.as_str() == stored)
    }
}

/// The format type of a PDF source or an image collection with these card types.
/// Only words can be laid out in several ways, so only vocabulary needs the
/// `chosen` one. Sentences are flowing text, and simple cards have no format type.
fn format_type_for(
    card_types: &[CardType],
    chosen: Option<FormatType>,
) -> Result<Option<FormatType>, &'static str> {
    if card_types.contains(&CardType::Vocabulary) {
        chosen
            .map(Some)
            .ok_or("a source with pages and vocabulary needs a format type")
    } else if card_types
        .iter()
        .any(|card_type| *card_type != CardType::Simple)
    {
        Ok(Some(FormatType::FlowingText))
    } else {
        Ok(None)
    }
}

/// Checks the card types of a source that only words come from: a word triage
/// source or an audio collection.
fn validated_vocabulary_only(card_types: &[CardType]) -> Result<(), &'static str> {
    if card_types == [CardType::Vocabulary] {
        Ok(())
    } else {
        Err("a word triage source or an audio collection holds vocabulary cards only")
    }
}

/// The CEFR level of a source's language.
#[derive(Debug, Clone, Copy, PartialEq, Deserialize, Serialize)]
pub(crate) enum LanguageLevel {
    A1,
    A2,
    B1,
    B2,
    C1,
    C2,
}

impl LanguageLevel {
    pub(crate) const ALL: [Self; 6] = [Self::A1, Self::A2, Self::B1, Self::B2, Self::C1, Self::C2];

    pub(crate) fn as_str(self) -> &'static str {
        match self {
            Self::A1 => "A1",
            Self::A2 => "A2",
            Self::B1 => "B1",
            Self::B2 => "B2",
            Self::C1 => "C1",
            Self::C2 => "C2",
        }
    }

    /// The level a stored value names, if any.
    fn parse(stored: &str) -> Option<Self> {
        Self::ALL.into_iter().find(|level| level.as_str() == stored)
    }
}

/// How a study session brings in cards the learner has not seen yet.
#[derive(Clone, Copy, Deserialize)]
#[serde(rename_all = "UPPERCASE")]
pub(crate) enum NewCardIntroduction {
    /// New cards are studied at once, without a preview.
    Direct,
    /// The session's new cards are shown in a table before studying.
    Table,
}

impl NewCardIntroduction {
    pub(crate) fn as_str(self) -> &'static str {
        match self {
            Self::Direct => "DIRECT",
            Self::Table => "TABLE",
        }
    }
}

/// The language the AI talks to the learner in about a source's cards.
#[derive(Clone, Copy, Deserialize)]
#[serde(rename_all = "UPPERCASE")]
pub(crate) enum AiLanguage {
    Hungarian,
    English,
}

impl AiLanguage {
    const ALL: [Self; 2] = [Self::Hungarian, Self::English];

    fn as_str(self) -> &'static str {
        match self {
            Self::Hungarian => "HUNGARIAN",
            Self::English => "ENGLISH",
        }
    }

    /// The language a stored value names, if any.
    fn parse(stored: &str) -> Option<Self> {
        Self::ALL
            .into_iter()
            .find(|language| language.as_str() == stored)
    }
}

/// Longest source name, in characters, as the database stores it.
pub(crate) const MAX_NAME_LEN: usize = 255;

/// A source to add, with the study settings it starts with.
#[derive(Deserialize)]
#[serde(try_from = "NewSourceInput")]
struct NewSource {
    id: String,
    name: String,
    content: SourceContent,
    card_types: Vec<CardType>,
    language_level: LanguageLevel,
    typing_practice: bool,
    /// Most cards in a day's study session; none when unlimited.
    card_limit: Option<i32>,
    /// Most new cards in a day's study session; none when unlimited.
    new_card_limit: Option<i32>,
    new_card_introduction: NewCardIntroduction,
    ai_language: AiLanguage,
    /// None for studying alone.
    learning_partner_id: Option<i32>,
    /// None for a source without a group.
    group_id: Option<String>,
}

/// What the Add Source dialog sends.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct NewSourceInput {
    name: String,
    source_type: SourceType,
    /// The name an uploaded PDF was stored under. Only for a PDF source, which
    /// needs it.
    file_name: Option<String>,
    /// None, or missing, for the first page. Only for a PDF source.
    start_page: Option<i32>,
    /// None, or missing, for none chosen. Only for a PDF source or an image
    /// collection.
    format_type: Option<FormatType>,
    /// Only for an audio collection, which needs it.
    collection_path: Option<CollectionPath>,
    card_types: Vec<CardType>,
    language_level: LanguageLevel,
    /// None for no limit.
    card_limit: Option<i32>,
    /// None for no limit.
    new_card_limit: Option<i32>,
    new_card_introduction: NewCardIntroduction,
    ai_language: AiLanguage,
    typing_practice: bool,
    /// None, or missing, for no partner.
    learning_partner_id: Option<i32>,
    /// None, or missing, for no group.
    group_id: Option<String>,
}

impl TryFrom<NewSourceInput> for NewSource {
    type Error = &'static str;

    fn try_from(input: NewSourceInput) -> Result<Self, Self::Error> {
        let (name, card_types) = validated_name_and_card_types(input.name, input.card_types)?;
        if input.collection_path.is_some()
            && !matches!(input.source_type, SourceType::AudioCollection)
        {
            return Err("only an audio collection has a collection folder");
        }
        let content = match input.source_type {
            SourceType::Pdf => SourceContent::Pdf {
                file_name: input.file_name.ok_or("a PDF source needs a PDF")?,
                start_page: validated_start_page(input.start_page)?.unwrap_or(1),
                format_type: format_type_for(&card_types, input.format_type)?,
            },
            SourceType::EbookDictionary => return Err("only a lookup adds a book's source"),
            SourceType::Images if input.file_name.is_some() || input.start_page.is_some() => {
                return Err("an image collection has no PDF and no start page to choose");
            }
            SourceType::Images => SourceContent::Images {
                format_type: format_type_for(&card_types, input.format_type)?,
            },
            SourceType::Json | SourceType::WordTriage | SourceType::AudioCollection
                if input.file_name.is_some()
                    || input.start_page.is_some()
                    || input.format_type.is_some() =>
            {
                return Err("a source without pages has no PDF, no start page and no format type");
            }
            SourceType::Json => SourceContent::Json,
            SourceType::WordTriage => {
                validated_vocabulary_only(&card_types)?;
                SourceContent::WordTriage
            }
            SourceType::AudioCollection => {
                validated_vocabulary_only(&card_types)?;
                SourceContent::AudioCollection {
                    collection_path: input
                        .collection_path
                        .ok_or("an audio collection needs a collection folder")?,
                }
            }
        };
        Ok(Self {
            id: readable_id(&name),
            name,
            // Only the answers of a JSON source's cards can be typed.
            typing_practice: input.typing_practice && matches!(content, SourceContent::Json),
            content,
            card_types,
            language_level: input.language_level,
            card_limit: validated_limit(input.card_limit)?,
            new_card_limit: validated_limit(input.new_card_limit)?,
            new_card_introduction: input.new_card_introduction,
            ai_language: input.ai_language,
            learning_partner_id: input.learning_partner_id,
            group_id: input.group_id,
        })
    }
}

/// New values for the settings of an existing source. The source type and the
/// collection folder are not among them: a source keeps those it was created with.
#[derive(Deserialize)]
#[serde(try_from = "SourceChangesInput")]
struct SourceChanges {
    name: String,
    card_types: Vec<CardType>,
    language_level: LanguageLevel,
    /// None keeps the stored limit.
    card_limit: Option<i32>,
    /// None keeps the stored limit.
    new_card_limit: Option<i32>,
    new_card_introduction: NewCardIntroduction,
    ai_language: AiLanguage,
    typing_practice: bool,
    /// None leaves the source without a partner.
    learning_partner_id: Option<i32>,
    /// None leaves the source without a group.
    group_id: Option<String>,
    /// None keeps the stored start page. Only for a PDF source.
    start_page: Option<i32>,
    /// None keeps the stored format type. Only for a PDF source or an image
    /// collection.
    format_type: Option<FormatType>,
}

impl SourceChanges {
    /// These changes as they apply to `source`, or why it cannot take them.
    fn fitted_to(self, source: &store::Source) -> Result<Self, &'static str> {
        if has_page_images(source) && self.start_page.is_some() {
            Err("an image collection has no start page to choose")
        } else if is_pdf(source) || has_page_images(source) {
            Ok(Self {
                format_type: format_type_for(&self.card_types, self.format_type)?,
                // The answers of these sources' cards are never typed.
                typing_practice: false,
                ..self
            })
        } else if self.start_page.is_some() || self.format_type.is_some() {
            Err("only a source with pages has a start page or a format type")
        } else if takes_word_lists(source) || is_audio_collection(source) {
            validated_vocabulary_only(&self.card_types)?;
            Ok(Self {
                typing_practice: false,
                ..self
            })
        } else {
            Ok(self)
        }
    }
}

/// What the Edit Source dialog sends.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct SourceChangesInput {
    name: String,
    card_types: Vec<CardType>,
    language_level: LanguageLevel,
    /// None keeps the stored limit.
    card_limit: Option<i32>,
    /// None keeps the stored limit.
    new_card_limit: Option<i32>,
    new_card_introduction: NewCardIntroduction,
    ai_language: AiLanguage,
    typing_practice: bool,
    /// None, or missing, for no partner.
    learning_partner_id: Option<i32>,
    /// None, or missing, for no group.
    group_id: Option<String>,
    /// None, or missing, keeps the stored start page.
    start_page: Option<i32>,
    /// None, or missing, for none chosen.
    format_type: Option<FormatType>,
}

impl TryFrom<SourceChangesInput> for SourceChanges {
    type Error = &'static str;

    fn try_from(input: SourceChangesInput) -> Result<Self, Self::Error> {
        let (name, card_types) = validated_name_and_card_types(input.name, input.card_types)?;
        Ok(Self {
            name,
            card_types,
            language_level: input.language_level,
            card_limit: validated_limit(input.card_limit)?,
            new_card_limit: validated_limit(input.new_card_limit)?,
            new_card_introduction: input.new_card_introduction,
            ai_language: input.ai_language,
            typing_practice: input.typing_practice,
            learning_partner_id: input.learning_partner_id,
            group_id: input.group_id,
            start_page: validated_start_page(input.start_page)?,
            format_type: input.format_type,
        })
    }
}

/// Checks a session limit: a session must be able to hold at least one card.
fn validated_limit(limit: Option<i32>) -> Result<Option<i32>, &'static str> {
    match limit {
        Some(limit) if limit < 1 => Err("a session limit must be at least 1"),
        limit => Ok(limit),
    }
}

/// Checks a start page: the pages of a PDF are counted from 1.
fn validated_start_page(page: Option<i32>) -> Result<Option<i32>, &'static str> {
    match page {
        Some(page) if page < 1 => Err("a start page must be at least 1"),
        page => Ok(page),
    }
}

/// Checks a source's name and card types, with the card types sorted into
/// the order they are offered and each kept once.
fn validated_name_and_card_types(
    name: String,
    mut card_types: Vec<CardType>,
) -> Result<(String, Vec<CardType>), &'static str> {
    if name.is_empty() || name.chars().count() > MAX_NAME_LEN {
        return Err("a source name must have 1 to 255 characters");
    }
    card_types.sort_unstable();
    card_types.dedup();
    if card_types.is_empty() {
        return Err("a source needs at least one card type");
    }
    Ok((name, card_types))
}

/// The card types as a source stores them: comma-separated.
fn stored_card_types(card_types: &[CardType]) -> String {
    card_types
        .iter()
        .map(|card_type| card_type.as_str())
        .collect::<Vec<_>>()
        .join(",")
}
