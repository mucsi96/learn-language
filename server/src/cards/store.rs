use std::collections::HashSet;

use chrono::NaiveDateTime;
use diesel::collation::C;
use diesel::dsl::count;
use diesel::sql_types::{Integer, Text};
use diesel::upsert::excluded;
use diesel::{
    AggregateExpressionMethods, AnyJsonExpressionMethods, AsChangeset, BoolExpressionMethods,
    ExpressionMethods, Insertable, NullableExpressionMethods, OptionalExtension,
    PgAnyJsonExpressionMethods, PgSortExpressionMethods, PgTextExpressionMethods, QueryDsl,
    Queryable, Selectable, SelectableHelper, TextExpressionMethods,
};
use diesel_async::{AsyncConnection, AsyncPgConnection, RunQueryDsl};
use serde::Serialize;

use super::{CardContent, ExampleSentence, FoundBy, NewCard, Readiness, Translation};
use crate::chat_model_settings::ModelName;
use crate::error::AppError;
use crate::images::{self, NewPicture};
use crate::schema::learn_language::{cards, review_logs, sources};
use crate::sources::CardType;
use crate::study::CardState;

/// A card that is still being written and is not offered for study.
const DRAFT: &str = Readiness::Draft.as_str();

/// A card offered for study.
const READY: &str = Readiness::Ready.as_str();

/// A card waiting for the learner's approval.
const IN_REVIEW: &str = Readiness::InReview.as_str();

/// A card the learner approved, which is not offered for study yet.
const REVIEWED: &str = Readiness::Reviewed.as_str();

/// A card the learner knows, which is no longer offered for study.
const KNOWN: &str = Readiness::Known.as_str();

/// The learning state of a card that has never been studied.
const NEW: &str = CardState::New.as_str();

/// The learning state of a card the learner has learned and reviews at growing
/// intervals.
const REVIEW: &str = CardState::Review.as_str();

/// Cards ready to study, leaving out drafts and cards still waiting in review.
pub(crate) fn ready_to_study() -> diesel::dsl::Eq<cards::readiness, &'static str> {
    cards::readiness.eq(READY)
}

/// Cards the learner seems to know by heart, which are suggested to be marked as
/// known: ready to study, in review with a memory lasting 30 days or more,
/// graded often enough to tell and hardly ever forgotten.
#[diesel::dsl::auto_type]
fn suggested_as_known() -> _ {
    // `auto_type` cannot tell the types of these by itself.
    let ready: diesel::dsl::Eq<cards::readiness, &'static str> = ready_to_study();
    let review: &'static str = REVIEW;
    let lasting_days: f32 = 30.0;
    ready
        .and(cards::state.eq(review))
        .and(cards::stability.ge(lasting_days))
        .and(cards::reps.ge(5_i32))
        .and(cards::lapses.le(1_i32))
}

/// Cards that are not drafts: every stored readiness other than a draft's.
fn not_a_draft() -> diesel::dsl::NotEq<cards::readiness, &'static str> {
    cards::readiness.ne(DRAFT)
}

/// How many of the source's cards are ready to study, i.e. are not drafts.
pub async fn count_ready(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> diesel::QueryResult<i64> {
    cards::table
        .filter(cards::source_id.eq(source_id))
        .filter(not_a_draft())
        .count()
        .get_result(conn)
        .await
}

/// How many cards a source holds, as far as their columns alone tell.
#[derive(Default, Queryable, Selectable, Serialize)]
#[diesel(table_name = cards)]
#[diesel(check_for_backend(diesel::pg::Pg))]
#[serde(rename_all = "camelCase")]
pub struct StoredCardCounts {
    /// Every card but the drafts.
    #[diesel(select_expression = count_past_draft())]
    pub total: i64,
    #[diesel(select_expression = count_in(Readiness::Draft))]
    #[diesel(select_expression_type = count_in)]
    pub drafts: i64,
    /// The cards marked for a closer look, drafts included.
    #[diesel(select_expression = count_flagged())]
    pub flagged: i64,
    #[diesel(select_expression = count_suggested_as_known())]
    pub suggested_known: i64,
    #[diesel(embed)]
    pub readiness: ReadinessCounts,
    #[diesel(embed)]
    pub states: StateCounts,
}

/// How many cards have each readiness, apart from the drafts.
#[derive(Default, Queryable, Selectable, Serialize)]
#[diesel(table_name = cards)]
#[diesel(check_for_backend(diesel::pg::Pg))]
#[serde(rename_all = "camelCase")]
pub struct ReadinessCounts {
    #[diesel(select_expression = count_in(Readiness::Ready))]
    #[diesel(select_expression_type = count_in)]
    pub ready: i64,
    #[diesel(select_expression = count_in(Readiness::Known))]
    #[diesel(select_expression_type = count_in)]
    pub known: i64,
    #[diesel(select_expression = count_in(Readiness::InReview))]
    #[diesel(select_expression_type = count_in)]
    pub in_review: i64,
    #[diesel(select_expression = count_in(Readiness::Reviewed))]
    #[diesel(select_expression_type = count_in)]
    pub reviewed: i64,
}

/// How many ready cards are in each learning state, whenever they are due.
#[derive(Default, Queryable, Selectable, Serialize)]
#[diesel(table_name = cards)]
#[diesel(check_for_backend(diesel::pg::Pg))]
#[serde(rename_all = "camelCase")]
pub struct StateCounts {
    #[diesel(select_expression = count_ready_in(CardState::New))]
    #[diesel(select_expression_type = count_ready_in)]
    pub new: i64,
    #[diesel(select_expression = count_ready_in(CardState::Learning))]
    #[diesel(select_expression_type = count_ready_in)]
    pub learning: i64,
    #[diesel(select_expression = count_ready_in(CardState::Review))]
    #[diesel(select_expression_type = count_ready_in)]
    pub review: i64,
    #[diesel(select_expression = count_ready_in(CardState::Relearning))]
    #[diesel(select_expression_type = count_ready_in)]
    pub relearning: i64,
}

#[diesel::dsl::auto_type]
fn count_past_draft() -> _ {
    let past_draft: diesel::dsl::NotEq<cards::readiness, &'static str> = not_a_draft();
    count(cards::id).aggregate_filter(past_draft)
}

#[diesel::dsl::auto_type]
fn count_flagged() -> _ {
    count(cards::id).aggregate_filter(cards::flagged)
}

#[diesel::dsl::auto_type]
fn count_suggested_as_known() -> _ {
    count(cards::id).aggregate_filter(suggested_as_known())
}

#[diesel::dsl::auto_type]
fn count_in(readiness: Readiness) -> _ {
    let stored: &'static str = readiness.as_str();
    count(cards::id).aggregate_filter(cards::readiness.eq(stored))
}

#[diesel::dsl::auto_type]
fn count_ready_in(state: CardState) -> _ {
    let ready: diesel::dsl::Eq<cards::readiness, &'static str> = ready_to_study();
    let stored: &'static str = state.as_str();
    count(cards::id).aggregate_filter(ready.and(cards::state.eq(stored)))
}

/// The card counts of every source that holds cards, by the source's
/// identifier, in no particular order.
pub async fn count_by_source(
    conn: &mut AsyncPgConnection,
) -> diesel::QueryResult<Vec<(String, StoredCardCounts)>> {
    cards::table
        .group_by(cards::source_id)
        .select((cards::source_id, StoredCardCounts::as_select()))
        .load(conn)
        .await
}

/// The source, stored readiness, stored type and content of every card that is
/// not a draft, in no particular order.
pub async fn contents_past_draft(
    conn: &mut AsyncPgConnection,
) -> diesel::QueryResult<Vec<(String, String, String, serde_json::Value)>> {
    cards::table
        .filter(not_a_draft())
        .select((
            cards::source_id,
            cards::readiness,
            cards::type_,
            cards::data,
        ))
        .load(conn)
        .await
}

/// The German word of every vocabulary card, whatever its source and readiness,
/// in no particular order. Only the word is read, since a card's content can be
/// large.
pub async fn words(conn: &mut AsyncPgConnection) -> diesel::QueryResult<Vec<String>> {
    let word = cards::data.retrieve_as_text("word");
    cards::table
        .filter(cards::type_.eq(CardType::Vocabulary.as_str()))
        .filter(word.is_not_null())
        .select(word)
        .load(conn)
        .await
}

/// The German word of every vocabulary card whose source belongs to one of the
/// groups `group_ids`, whatever the card's readiness, in no particular order.
/// Only the word is read, since a card's content can be large.
pub async fn words_in_groups(
    conn: &mut AsyncPgConnection,
    group_ids: &[String],
) -> diesel::QueryResult<Vec<String>> {
    let word = cards::data.retrieve_as_text("word");
    cards::table
        .inner_join(sources::table)
        .filter(sources::group_id.eq_any(group_ids))
        .filter(cards::type_.eq(CardType::Vocabulary.as_str()))
        .filter(word.is_not_null())
        .select(word)
        .load(conn)
        .await
}

/// The identifier and content of at most `limit` vocabulary cards with a German
/// word that is not blank, whatever their source and readiness: the most
/// recently reviewed first, then those never reviewed.
pub async fn recent_vocabulary(
    conn: &mut AsyncPgConnection,
    limit: i64,
) -> diesel::QueryResult<Vec<(String, serde_json::Value)>> {
    let word = cards::data.retrieve_as_text("word");
    cards::table
        .filter(cards::type_.eq(CardType::Vocabulary.as_str()))
        // Has a character that is not whitespace.
        .filter(word.similar_to("%[^[:space:]]%"))
        .order((cards::last_review.desc().nulls_last(), cards::id))
        .limit(limit)
        .select((cards::id, cards::data))
        .load(conn)
        .await
}

/// What the card list shows of a card or derives from its content, and when it
/// is due (UTC).
#[derive(Queryable, Selectable)]
#[diesel(table_name = cards)]
#[diesel(check_for_backend(diesel::pg::Pg))]
pub struct CardListing {
    pub id: String,
    /// As stored; see `Readiness::parse`.
    pub readiness: String,
    pub state: String,
    /// Memory stability in days.
    pub stability: f32,
    pub reps: i32,
    pub lapses: i32,
    /// When it was last graded (UTC), if ever.
    pub last_review: Option<NaiveDateTime>,
    pub due: NaiveDateTime,
    /// Whether the learner marked it for a closer look.
    pub flagged: bool,
    /// Whether the learner seems to know it by heart.
    #[diesel(select_expression = suggested_as_known())]
    pub suggested_known: bool,
    /// As stored; see `CardType::parse`.
    pub type_: String,
    /// Its content, as its type stores it.
    pub data: serde_json::Value,
}

/// The source's cards, in no particular order.
pub async fn list(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> diesel::QueryResult<Vec<CardListing>> {
    cards::table
        .filter(cards::source_id.eq(source_id))
        .select(CardListing::as_select())
        .load(conn)
        .await
}

/// Cards of the source `source_id` and, with a `group_id`, of every source in that
/// group.
#[diesel::dsl::auto_type]
fn of_source_or_group<'a>(source_id: &'a str, group_id: Option<&'a str>) -> _ {
    // Without a group this compares with NULL, which equals nothing, so other
    // sources without a group do not match.
    sources::id.eq(source_id).or(sources::group_id.eq(group_id))
}

/// The identifier and source of every card of the source `source_id` and, with a
/// `group_id`, of every source in that group, whatever its type and readiness,
/// in no particular order.
pub async fn in_source_or_group(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    group_id: Option<&str>,
) -> diesel::QueryResult<Vec<(String, String)>> {
    cards::table
        .inner_join(sources::table)
        .filter(of_source_or_group(source_id, group_id))
        .select((cards::id, cards::source_id))
        .load(conn)
        .await
}

#[diesel::declare_sql_function]
extern "SQL" {
    /// The first `count` characters of `text`.
    fn left(text: Text, count: Integer) -> Text;
}

/// What a new word is compared with of a card. One without a German word or a
/// Hungarian translation of it has only the rest.
#[derive(Queryable, Serialize)]
pub struct ComparedCard {
    pub id: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub word: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub hungarian: Option<String>,
}

/// The first two characters of a card's identifier, by which `beginning_with`
/// finds it.
pub fn beginning(id: &str) -> String {
    id.chars().take(2).collect()
}

/// The cards of the source `source_id` and, with a `group_id`, of every source in
/// that group whose identifier has one of these `beginnings`, whatever their type
/// and readiness, by their identifier.
pub async fn beginning_with(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    group_id: Option<&str>,
    beginnings: &[String],
) -> diesel::QueryResult<Vec<ComparedCard>> {
    cards::table
        .inner_join(sources::table)
        .filter(of_source_or_group(source_id, group_id))
        .filter(left(cards::id, 2).eq_any(beginnings))
        .order(cards::id)
        .select((
            cards::id,
            cards::data.retrieve_as_text("word").nullable(),
            cards::data
                .retrieve_as_object("translation")
                .retrieve_as_text("hu")
                .nullable(),
        ))
        .load(conn)
        .await
}

/// Saves `card`: a new id becomes a draft that has never been studied, due at
/// `now` (UTC); an id the same source already has for a card of the same type
/// gets the new content and keeps everything else. Returns false, writing
/// nothing, when the id belongs to a card of another source or type. Fails
/// with a foreign-key violation when its source does not exist.
pub async fn save(
    conn: &mut AsyncPgConnection,
    card: &NewCard,
    now: NaiveDateTime,
) -> diesel::QueryResult<bool> {
    // The upsert's own `filter`, which adds the WHERE of its DO UPDATE.
    use diesel::query_dsl::methods::FilterDsl as _;

    let written = diesel::insert_into(cards::table)
        .values(new_draft(card, now))
        .on_conflict(cards::id)
        .do_update()
        .set(cards::data.eq(excluded(cards::data)))
        .filter(
            cards::source_id
                .eq(excluded(cards::source_id))
                .and(cards::type_.eq(excluded(cards::type_))),
        )
        .execute(conn)
        .await?;
    Ok(written == 1)
}

/// Adds `new_cards` as drafts that have never been studied, due at `now` (UTC), all
/// or none. A card that already has the id of one, in any source, stays as it is;
/// returns the identifier and source of each of these. Of new cards with the same id
/// the first is added. Fails with a foreign-key violation when a source does not
/// exist.
pub async fn add(
    conn: &mut AsyncPgConnection,
    new_cards: &[NewCard],
    now: NaiveDateTime,
) -> diesel::QueryResult<Vec<(String, String)>> {
    let rows: Vec<_> = new_cards.iter().map(|card| new_draft(card, now)).collect();
    let added: HashSet<String> = diesel::insert_into(cards::table)
        .values(rows)
        .on_conflict(cards::id)
        .do_nothing()
        .returning(cards::id)
        .get_results(conn)
        .await?
        .into_iter()
        .collect();
    let not_added = new_cards
        .iter()
        .map(|card| card.id.as_str())
        .filter(|&id| !added.contains(id));
    cards::table
        .filter(cards::id.eq_any(not_added))
        .select((cards::id, cards::source_id))
        .load(conn)
        .await
}

/// Whether the source's card `id` is flagged, with its stored readiness, type
/// and content, or `None` when the source holds no such card.
pub async fn find(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    id: &str,
) -> diesel::QueryResult<Option<(bool, String, String, serde_json::Value)>> {
    cards::table
        .filter(cards::id.eq(id))
        .filter(cards::source_id.eq(source_id))
        .select((cards::flagged, cards::readiness, cards::type_, cards::data))
        .first(conn)
        .await
        .optional()
}

/// The identifier, source, flag, stored type and content of every card waiting in
/// review, whatever its source and type: the earliest due first, then by
/// identifier by code point.
pub async fn in_review(
    conn: &mut AsyncPgConnection,
) -> diesel::QueryResult<Vec<(String, String, bool, String, serde_json::Value)>> {
    cards::table
        .filter(cards::readiness.eq(IN_REVIEW))
        .order((cards::due, cards::id.collate(C)))
        .select((
            cards::id,
            cards::source_id,
            cards::flagged,
            cards::type_,
            cards::data,
        ))
        .load(conn)
        .await
}

/// The stored type and content of the source's card `id`, like `find`, but
/// locks the card until the caller's transaction ends, so its content can be
/// changed without losing a concurrent change.
pub async fn find_for_update(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    id: &str,
) -> diesel::QueryResult<Option<(String, serde_json::Value)>> {
    cards::table
        .filter(cards::id.eq(id))
        .filter(cards::source_id.eq(source_id))
        .select((cards::type_, cards::data))
        .for_update()
        .first(conn)
        .await
        .optional()
}

/// Replaces the content of the card `id`, touching nothing else of it.
pub async fn replace_data(
    conn: &mut AsyncPgConnection,
    id: &str,
    data: serde_json::Value,
) -> diesel::QueryResult<()> {
    diesel::update(cards::table.find(id))
        .set(cards::data.eq(data))
        .execute(conn)
        .await?;
    Ok(())
}

/// Flags the card `id` or clears its flag, touching nothing else of it.
pub async fn set_flagged(
    conn: &mut AsyncPgConnection,
    id: &str,
    flagged: bool,
) -> diesel::QueryResult<()> {
    diesel::update(cards::table.find(id))
        .set(cards::flagged.eq(flagged))
        .execute(conn)
        .await?;
    Ok(())
}

/// Makes the card `id` reviewed, touching nothing else of it. Returns false,
/// writing nothing, when it does not wait in review.
pub async fn approve(conn: &mut AsyncPgConnection, id: &str) -> diesel::QueryResult<bool> {
    let approved = diesel::update(cards::table.find(id))
        .filter(cards::readiness.eq(IN_REVIEW))
        .set(cards::readiness.eq(REVIEWED))
        .execute(conn)
        .await?;
    Ok(approved == 1)
}

/// Deletes the cards `ids` for good, with their learning history; the study
/// sessions holding them let go of them by themselves. Identifiers without a
/// card are ignored.
pub async fn delete(conn: &mut AsyncPgConnection, ids: &[String]) -> diesel::QueryResult<()> {
    conn.transaction(async |conn| {
        lock(conn, ids).await?;
        // The review logs refer to the cards, so they go first.
        delete_review_logs(conn, ids).await?;
        diesel::delete(cards::table.filter(cards::id.eq_any(ids)))
            .execute(conn)
            .await?;
        Ok(())
    })
    .await
}

/// Deletes the source's card `id` like `delete` if it is a draft; call it inside a
/// transaction. Returns whether the source holds no such card now: false only for a card
/// that is no draft, which stays.
pub async fn delete_draft(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    id: &str,
) -> diesel::QueryResult<bool> {
    // Completing a draft locks it, too, so a card completed meanwhile is not deleted.
    let readiness: Option<String> = cards::table
        .find(id)
        .filter(cards::source_id.eq(source_id))
        .select(cards::readiness)
        .for_update()
        .first(conn)
        .await
        .optional()?;
    match readiness.as_deref() {
        None => Ok(true),
        Some(DRAFT) => {
            delete(conn, &[id.to_owned()]).await?;
            Ok(true)
        }
        Some(_) => Ok(false),
    }
}

/// Locks the cards `ids` until the caller's transaction ends; call it inside
/// one. A grading holds its card's lock while it writes its review log, so
/// review logs deleted after this leave none behind; saving a card's audio holds
/// it likewise. The fixed order keeps two such actions from blocking each other.
pub(super) async fn lock(conn: &mut AsyncPgConnection, ids: &[String]) -> diesel::QueryResult<()> {
    cards::table
        .filter(cards::id.eq_any(ids))
        .order(cards::id)
        .select(cards::id)
        .for_update()
        .load::<String>(conn)
        .await?;
    Ok(())
}

/// The identifier, stored readiness and content of every card, whatever its
/// source, type and readiness. Locks them all, in the same order as `lock`, until the caller's
/// transaction ends.
pub(super) async fn lock_all(
    conn: &mut AsyncPgConnection,
) -> diesel::QueryResult<Vec<(String, String, serde_json::Value)>> {
    cards::table
        .order(cards::id)
        .select((cards::id, cards::readiness, cards::data))
        .for_update()
        .load(conn)
        .await
}

/// Forgets every grading of the cards `ids`, learning partners' included.
async fn delete_review_logs(
    conn: &mut AsyncPgConnection,
    ids: &[String],
) -> diesel::QueryResult<()> {
    diesel::delete(review_logs::table.filter(review_logs::card_id.eq_any(ids)))
        .execute(conn)
        .await?;
    Ok(())
}

/// Makes the cards `ids` known, touching nothing else of them. Identifiers
/// without a card are ignored.
pub async fn mark_known(conn: &mut AsyncPgConnection, ids: &[String]) -> diesel::QueryResult<()> {
    diesel::update(cards::table.filter(cards::id.eq_any(ids)))
        .set(cards::readiness.eq(KNOWN))
        .execute(conn)
        .await?;
    Ok(())
}

/// How many of the source's cards are suggested as known.
pub async fn count_suggested_known(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> diesel::QueryResult<i64> {
    cards::table
        .filter(cards::source_id.eq(source_id))
        .filter(suggested_as_known())
        .count()
        .get_result(conn)
        .await
}

/// Makes every card of the source that is suggested as known at this moment
/// known, touching nothing else of them. Returns how many there were.
pub async fn mark_suggested_known(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> diesel::QueryResult<usize> {
    diesel::update(cards::table)
        .filter(cards::source_id.eq(source_id))
        .filter(suggested_as_known())
        .set(cards::readiness.eq(KNOWN))
        .execute(conn)
        .await
}

/// Turns the cards `ids` back into drafts as if never studied, due at `now`
/// (UTC), and forgets their gradings. Their content and flag stay. Identifiers
/// without a card are ignored.
pub async fn move_to_draft(
    conn: &mut AsyncPgConnection,
    ids: &[String],
    now: NaiveDateTime,
) -> diesel::QueryResult<()> {
    conn.transaction(async |conn| {
        lock(conn, ids).await?;
        delete_review_logs(conn, ids).await?;
        diesel::update(cards::table.filter(cards::id.eq_any(ids)))
            .set((cards::readiness.eq(DRAFT), UnstudiedSchedule::due_at(now)))
            .execute(conn)
            .await?;
        Ok(())
    })
    .await
}

/// A card that is still a draft.
pub struct Draft {
    /// As stored; see `CardType::parse`.
    pub card_type: String,
    /// Its content, as its type stores it.
    pub data: serde_json::Value,
}

/// The stored readiness, type and content of a card, if it was found.
type FoundCard = Option<(String, String, serde_json::Value)>;

/// The card as a draft. A card that is gone or no draft any more is refused
/// with the reason.
fn as_draft(card: FoundCard) -> Result<Draft, AppError> {
    let (readiness, card_type, data) =
        card.ok_or(AppError::Conflict("The card no longer exists".into()))?;
    if readiness != DRAFT {
        return Err(AppError::Conflict("The card is no longer a draft".into()));
    }
    Ok(Draft { card_type, data })
}

/// The draft `id`, or why there is none.
pub async fn find_draft(conn: &mut AsyncPgConnection, id: &str) -> Result<Draft, AppError> {
    let card = cards::table
        .find(id)
        .select((cards::readiness, cards::type_, cards::data))
        .first(conn)
        .await
        .optional()?;
    as_draft(card)
}

/// Gives the draft `id` its `completed` content and its new `readiness`, and
/// stores the new `pictures` that content refers to, touching nothing else of
/// the card. Refuses, writing nothing, when it is no draft
/// any more or its content is no longer `read`, so what the learner wrote
/// meanwhile is neither lost nor taken for complete.
pub async fn complete(
    conn: &mut AsyncPgConnection,
    id: &str,
    read: &serde_json::Value,
    completed: &serde_json::Value,
    pictures: &[NewPicture],
    readiness: Readiness,
    now: NaiveDateTime,
) -> Result<(), AppError> {
    conn.transaction(async |conn| {
        let card = cards::table
            .find(id)
            .select((cards::readiness, cards::type_, cards::data))
            .for_update()
            .first(conn)
            .await
            .optional()?;
        if as_draft(card)?.data != *read {
            return Err(AppError::Conflict("The card was changed meanwhile".into()));
        }
        images::add(conn, pictures, now).await?;
        diesel::update(cards::table.find(id))
            .set((
                cards::data.eq(completed),
                cards::readiness.eq(readiness.as_str()),
            ))
            .execute(conn)
            .await?;
        Ok(())
    })
    .await
}

/// The schedule of a card that has never been studied.
#[derive(Insertable, AsChangeset)]
#[diesel(table_name = cards)]
// Without it, an update would keep the last review instead of clearing it.
#[diesel(treat_none_as_null = true)]
struct UnstudiedSchedule<'a> {
    due: NaiveDateTime,
    stability: f32,
    difficulty: f32,
    elapsed_days: f32,
    scheduled_days: f32,
    learning_steps: i32,
    reps: i32,
    lapses: i32,
    state: &'a str,
    last_review: Option<NaiveDateTime>,
}

impl UnstudiedSchedule<'_> {
    /// The schedule of such a card first due at `due` (UTC).
    fn due_at(due: NaiveDateTime) -> Self {
        Self {
            due,
            stability: 0.0,
            difficulty: 0.0,
            elapsed_days: 0.0,
            scheduled_days: 0.0,
            learning_steps: 0,
            reps: 0,
            lapses: 0,
            state: NEW,
            last_review: None,
        }
    }
}

#[derive(Insertable)]
#[diesel(table_name = cards)]
struct CardRow<'a> {
    id: &'a str,
    source_id: &'a str,
    source_page_number: i32,
    data: serde_json::Value,
    readiness: &'a str,
    #[diesel(embed)]
    schedule: UnstudiedSchedule<'a>,
    type_: &'a str,
}

/// A simple card's texts as stored in `data`, in the import's own field names.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SimpleCardData<'a> {
    front_text: &'a str,
    back_text: &'a str,
    #[serde(skip_serializing_if = "Option::is_none")]
    topic: Option<&'a str>,
    #[serde(skip_serializing_if = "Option::is_none")]
    category: Option<&'a str>,
}

/// A vocabulary card as stored in `data`: the German word, its translations,
/// its other forms when given and its example sentences, if it has any, and the
/// names of the models that gave them when it was found on a page.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct VocabularyCardData<'a> {
    word: &'a str,
    translation: TranslationData<'a>,
    #[serde(skip_serializing_if = "<[_]>::is_empty")]
    forms: &'a [String],
    examples: Vec<Example<'a>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    extraction_model: Option<&'a str>,
    #[serde(skip_serializing_if = "Option::is_none")]
    translation_model: Option<&'a str>,
}

/// A speech card as stored in `data`: its one example, the German sentence
/// with its translations, and the name of the model that found it on a page.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SpeechCardData<'a> {
    examples: [Example<'a>; 1],
    #[serde(skip_serializing_if = "Option::is_none")]
    extraction_model: Option<&'a str>,
}

/// A grammar card as stored in `data`: its one example, the German sentence
/// with its Hungarian translation when given, the grammar topic and hint when
/// given, and the name of the model that found it on a page.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct GrammarCardData<'a> {
    examples: [Example<'a>; 1],
    #[serde(skip_serializing_if = "Option::is_none")]
    grammar_topic: Option<&'a str>,
    #[serde(skip_serializing_if = "Option::is_none")]
    hint: Option<&'a str>,
    #[serde(skip_serializing_if = "Option::is_none")]
    extraction_model: Option<&'a str>,
}

/// A German sentence and its translations, as every card type but simple
/// stores its examples.
#[derive(Serialize)]
struct Example<'a> {
    de: &'a str,
    translation: TranslationData<'a>,
}

/// Only the translations given, by language code.
#[derive(Default, Serialize)]
struct TranslationData<'a> {
    #[serde(skip_serializing_if = "Option::is_none")]
    hu: Option<&'a str>,
    #[serde(skip_serializing_if = "Option::is_none")]
    en: Option<&'a str>,
    #[serde(skip_serializing_if = "Option::is_none")]
    ch: Option<&'a str>,
}

impl<'a> From<&'a Translation> for TranslationData<'a> {
    fn from(translation: &'a Translation) -> Self {
        Self {
            hu: translation.hu.as_deref(),
            en: translation.en.as_deref(),
            ch: translation.ch.as_deref(),
        }
    }
}

/// The card's content as stored in `data`.
fn card_data(content: &CardContent) -> serde_json::Value {
    let data = match content {
        CardContent::Simple {
            front_text,
            back_text,
            topic,
            category,
        } => serde_json::to_value(SimpleCardData {
            front_text,
            back_text,
            topic: topic.as_deref(),
            category: category.as_deref(),
        }),
        CardContent::Vocabulary {
            word,
            translation,
            forms,
            examples,
            models,
        } => serde_json::to_value(VocabularyCardData {
            word,
            translation: translation.into(),
            forms,
            examples: examples
                .iter()
                .map(|ExampleSentence { german, hungarian }| Example {
                    de: german,
                    translation: TranslationData {
                        hu: hungarian.as_deref(),
                        ..TranslationData::default()
                    },
                })
                .collect(),
            extraction_model: models
                .as_ref()
                .map(|FoundBy { extraction, .. }| extraction.as_str()),
            translation_model: models
                .as_ref()
                .map(|FoundBy { translation, .. }| translation.as_str()),
        }),
        CardContent::Speech {
            sentence,
            translation,
            extraction_model,
        } => serde_json::to_value(SpeechCardData {
            examples: [Example {
                de: sentence,
                translation: translation.into(),
            }],
            extraction_model: extraction_model.as_ref().map(ModelName::as_str),
        }),
        CardContent::Grammar {
            sentence,
            hu,
            grammar_topic,
            hint,
            extraction_model,
        } => serde_json::to_value(GrammarCardData {
            examples: [Example {
                de: sentence,
                translation: TranslationData {
                    hu: hu.as_deref(),
                    ..TranslationData::default()
                },
            }],
            grammar_topic: grammar_topic.as_deref(),
            hint: hint.as_deref(),
            extraction_model: extraction_model.as_ref().map(ModelName::as_str),
        }),
    };
    data.expect("card texts serialize to JSON")
}

/// The row of a new draft card: never studied and due at `now`.
fn new_draft(card: &NewCard, now: NaiveDateTime) -> CardRow<'_> {
    CardRow {
        id: &card.id,
        source_id: &card.source_id,
        source_page_number: card.source_page,
        data: card_data(&card.content),
        readiness: DRAFT,
        schedule: UnstudiedSchedule::due_at(now),
        type_: card.content.card_type().as_str(),
    }
}
