//! Reading the pages of a source. A page of an image collection is an image. A page of
//! a PDF is its text, each piece where it is printed. Either comes with the areas that
//! cards were created from. Chat models find words or sentences in areas of either,
//! which have or get cards, and words may be duplicates of other cards.

use axum::routing::{get, post};
use axum::{Json, Router};
use chrono::Utc;
use diesel_async::AsyncPgConnection;
use serde::{Deserialize, Serialize};
use tokio::task::spawn_blocking;

use crate::AppState;
use crate::auth::CreateDeck;
use crate::cards::NewCard;
use crate::chat_model_settings::{self, ChatTask, TaskModels};
use crate::db::DbConn;
use crate::documents::PageImage;
use crate::error::AppError;
use crate::extract;
use crate::picture_file::Unusable;
use crate::sources::CardType;
use crate::{cards, documents, sources};

mod area;
mod areas;
mod duplicates;
mod page_image;
mod pdf_page;
mod pieces;
mod sentence_cards;
mod sentences;
mod word_cards;
mod words;

use area::Area;
use page_image::Uncuttable;
use pdf_page::{PdfPage, Undrawable, Unreadable};
use pieces::Piece;

pub fn routes() -> Router<AppState> {
    // POST, because reading a page also remembers it. The Fetch Metadata layer
    // lets a link on another site open a GET route, but never a POST route.
    Router::new()
        .route("/source-page", post(read))
        .route("/source-page/areas", post(areas::remember))
        .route("/source-page/cards", get(list_cards))
        .route("/source-page/duplicates", post(duplicates::find))
        .route(
            "/source-page/grammar-cards",
            post(sentence_cards::create_for_grammar),
        )
        .route(
            "/source-page/grammar-sentences",
            post(sentences::find_for_grammar),
        )
        .route("/source-page/sentence-cards", post(sentence_cards::create))
        .route("/source-page/sentences", post(sentences::find))
        .route("/source-page/word-cards", post(word_cards::create))
        .route("/source-page/words", post(words::find))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct PageQuery {
    /// The source's identifier. It may be empty, so it is not in the path.
    id: String,
    /// Any number; one outside the PDF means its first or last page. An image
    /// collection has every page from 1 on.
    page: i64,
    /// The PDF of the source to read; the one it opens with when missing. An image
    /// collection has none, so it is ignored there.
    file_name: Option<String>,
}

/// A page of a PDF. Lengths are in points, from the page's top left corner.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SourcePage {
    /// The PDF the page belongs to.
    file_name: String,
    /// The number of the page shown, from 1 to `page_count`.
    page: i32,
    page_count: i32,
    width: f64,
    height: f64,
    pieces: Vec<Piece>,
}

/// A page of a PDF as the learner visits it.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct VisitedPdfPage {
    #[serde(flatten)]
    source_page: SourcePage,
    /// The areas of it that cards were created from.
    remembered_areas: Vec<Area>,
}

/// A page of an image collection.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ImagePage {
    page: i32,
    /// None for an empty page.
    image: Option<PageImage>,
    /// The areas of the image that cards were created from.
    remembered_areas: Vec<Area>,
}

/// A page as the learner visits it, by the type of its source.
#[derive(Serialize)]
#[serde(tag = "sourceType", rename_all = "SCREAMING_SNAKE_CASE")]
enum VisitedPage {
    Pdf(VisitedPdfPage),
    Images(ImagePage),
}

/// A page of the source, which becomes the source's last visited page.
async fn read(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(PageQuery {
        id,
        page,
        file_name,
    }): extract::Query<PageQuery>,
) -> Result<Json<VisitedPage>, AppError> {
    let has_images = sources::is_image_collection(&mut conn, &id)
        .await?
        .ok_or(AppError::NotFound)?;
    let visited = if has_images {
        VisitedPage::Images(read_image_page(&mut conn, &id, page).await?)
    } else {
        VisitedPage::Pdf(read_pdf_page(&mut conn, &id, page, file_name.as_deref()).await?)
    };
    Ok(Json(visited))
}

async fn read_image_page(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    requested: i64,
) -> Result<ImagePage, AppError> {
    let page = i32::try_from(requested.max(1)).unwrap_or(i32::MAX);
    let image = documents::image_on(conn, source_id, page).await?;
    sources::remember_page(conn, source_id, None, page).await?;
    let remembered_areas = match &image {
        Some(image) => remembered_areas(conn, image.id, page).await?,
        None => Vec::new(),
    };
    Ok(ImagePage {
        page,
        image,
        remembered_areas,
    })
}

async fn read_pdf_page(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    requested: i64,
    file_name: Option<&str>,
) -> Result<VisitedPdfPage, AppError> {
    let document = sources::document_to_show(conn, source_id, file_name)
        .await?
        .ok_or(AppError::NotFound)?;
    let pdf = documents::content(conn, &document.file_name)
        .await?
        .ok_or(AppError::NotFound)?;
    let source_page =
        spawn_blocking(move || extract_page(document.file_name, pdf, requested)).await??;
    sources::remember_page(conn, source_id, Some(document.id), source_page.page).await?;
    let remembered_areas = remembered_areas(conn, document.id, source_page.page).await?;
    Ok(VisitedPdfPage {
        source_page,
        remembered_areas,
    })
}

/// The areas on the page `page` of a PDF or page image that cards were created from.
async fn remembered_areas(
    conn: &mut AsyncPgConnection,
    document_id: i32,
    page: i32,
) -> diesel::QueryResult<Vec<Area>> {
    let areas = documents::areas_on(conn, document_id, page).await?;
    Ok(areas.into_iter().map(Area::from).collect())
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CardsQuery {
    /// The source's identifier, which may be empty.
    source_id: String,
}

/// A card that a word or sentence found on the source's pages can have.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SourceCard {
    id: String,
    /// The source it belongs to.
    source_id: String,
}

impl From<(String, String)> for SourceCard {
    /// From the identifiers of the card and its source.
    fn from((id, source_id): (String, String)) -> Self {
        Self { id, source_id }
    }
}

/// Every card that counts for the words and sentences found on the source's pages: those of
/// the source and of the other sources in its group, in no particular order. An
/// unknown source is not found.
async fn list_cards(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    extract::Query(CardsQuery { source_id }): extract::Query<CardsQuery>,
) -> Result<Json<Vec<SourceCard>>, AppError> {
    let group_id = sources::group_id(&mut conn, &source_id)
        .await?
        .ok_or(AppError::NotFound)?;
    let cards = cards::store::in_source_or_group(&mut conn, &source_id, group_id.as_deref())
        .await?
        .into_iter()
        .map(SourceCard::from)
        .collect();
    Ok(Json(cards))
}

/// The models that find words and sentences on pages. There have to be some.
async fn extraction_models(conn: &mut AsyncPgConnection) -> Result<TaskModels, AppError> {
    chat_model_settings::task_models(conn, ChatTask::Extraction)
        .await?
        .ok_or(AppError::Conflict(
            "No primary chat model configured for Extraction".into(),
        ))
}

/// Refuses a source that does not exist or holds no cards of `card_type`.
async fn require_card_type(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    card_type: CardType,
) -> Result<(), AppError> {
    let holds_type = sources::holds_card_type(conn, source_id, card_type).await?;
    if holds_type.ok_or(AppError::NotFound)? {
        return Ok(());
    }
    let kind = match card_type {
        CardType::Vocabulary => "vocabulary",
        CardType::Speech => "sentence",
        CardType::Grammar => "grammar",
        CardType::Simple => "simple",
    };
    Err(AppError::Invalid(
        format!("The source does not hold {kind} cards").into(),
    ))
}

/// Checks the number of the page that a new card is from.
fn validated_page(page: i32) -> Result<i32, &'static str> {
    if page < 1 {
        return Err("pages are counted from 1");
    }
    Ok(page)
}

/// Adds `new_cards`, all of `card_type`, as drafts to the source. Answers the cards
/// that were there already, in whatever source, and stay as they are. Without such a
/// source, or when it holds no cards of that type, nothing is added.
async fn add_drafts(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    card_type: CardType,
    new_cards: &[NewCard],
) -> Result<Json<Vec<SourceCard>>, AppError> {
    require_card_type(conn, source_id, card_type).await?;
    let in_the_way = cards::store::add(conn, new_cards, Utc::now().naive_utc())
        .await
        .map_err(cards::new_card_error)?;
    Ok(Json(in_the_way.into_iter().map(SourceCard::from).collect()))
}

impl From<Unreadable> for AppError {
    fn from(_: Unreadable) -> Self {
        Self::Conflict("The file is not a readable PDF".into())
    }
}

impl From<Undrawable> for AppError {
    fn from(reason: Undrawable) -> Self {
        match reason {
            Undrawable::Unreadable => Unreadable.into(),
            Undrawable::NoSuchPage => Self::Invalid("The PDF has no such page".into()),
            Undrawable::OutsidePage => Self::Invalid("An area reaches beyond its page".into()),
        }
    }
}

impl From<Uncuttable> for AppError {
    fn from(reason: Uncuttable) -> Self {
        let message = match reason {
            Uncuttable::File(Unusable::Unreadable) => "The file is not a readable picture",
            Uncuttable::File(Unusable::TooLarge) => "The picture is too large to be read",
            Uncuttable::OutsidePicture => "An area reaches beyond its page",
        };
        Self::Invalid(message.into())
    }
}

fn extract_page(file_name: String, pdf: Vec<u8>, requested: i64) -> Result<SourcePage, Unreadable> {
    let PdfPage {
        number,
        count,
        width,
        height,
        glyphs,
    } = pdf_page::read(pdf, requested)?;
    Ok(SourcePage {
        file_name,
        page: number,
        page_count: count,
        width,
        height,
        pieces: pieces::join(glyphs, width, height),
    })
}
