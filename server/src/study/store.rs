use std::collections::{HashMap, HashSet};

use chrono::{DateTime, NaiveDateTime, Utc};
use diesel::collation::C;
use diesel::{
    BoolExpressionMethods, ExpressionMethods, Insertable, NullableExpressionMethods,
    OptionalExtension, QueryDsl, Queryable, Selectable, SelectableHelper, TextExpressionMethods,
};
use diesel_async::{AsyncConnection, AsyncPgConnection, RunQueryDsl};
use serde::Deserialize;

use super::due_counts::DueCounts;
use super::history::History;
use super::schedule::{self, CardState, Rating, Schedule};
use super::session_cards::{self, Grading, Hardness, Limits, StudyMode};
use super::spoken::{SpokenSides, spoken};
use super::statistics::{self, Figures};
use crate::cards::store::ready_to_study;
use crate::cards::{Gender, WordType, audio};
use crate::schema::learn_language::{
    cards, learning_partners, review_logs, source_groups, sources, study_session_cards,
    study_sessions,
};
use crate::source_groups::SourceGroup;
use crate::sources::{CardType, NewCardIntroduction};

/// Cards that can be studied: ready to study and due strictly before
/// `due_before` (UTC).
fn ready_and_due_before(
    due_before: NaiveDateTime,
) -> diesel::dsl::And<
    diesel::dsl::Eq<cards::readiness, &'static str>,
    diesel::dsl::Lt<cards::due, NaiveDateTime>,
> {
    ready_to_study().and(cards::due.lt(due_before))
}

/// The identifier of the source's study session started at or after
/// `day_start` (UTC), the start of the learner's day, if there is one.
pub async fn today_session(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    day_start: NaiveDateTime,
) -> diesel::QueryResult<Option<String>> {
    study_sessions::table
        .filter(study_sessions::source_id.eq(source_id))
        .filter(study_sessions::created_at.ge(day_start))
        .select(study_sessions::id)
        .first(conn)
        .await
        .optional()
}

/// The source's study session of the learner's day from `day_start` to
/// `day_end` (UTC): the one already started that day, or a new one started at
/// `now` holding the source's cards ready to study that are due before
/// `day_end`, within the source's limits (see [`session_cards::select`]). A
/// source with a learning partner gives a session studied together, its cards
/// shared out (see [`hold_cards`]). Sessions of earlier days are deleted. The
/// source is locked meanwhile, so concurrent starts give one session, and its
/// limits and partner are read once, so later changes leave the session's cards
/// as they are. `None` for an unknown source.
pub async fn start_session(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    day_start: NaiveDateTime,
    day_end: NaiveDateTime,
    now: DateTime<Utc>,
) -> Result<Option<String>, SessionCardsError> {
    conn.transaction(async |conn| {
        let Some((limits, partner)) = lock_source(conn, source_id).await? else {
            return Ok(None);
        };
        diesel::delete(
            study_sessions::table
                .filter(study_sessions::source_id.eq(source_id))
                .filter(study_sessions::created_at.lt(day_start)),
        )
        .execute(conn)
        .await?;
        if let Some(id) = today_session(conn, source_id, day_start).await? {
            return Ok(Some(id));
        }

        let id = uuid::Uuid::new_v4().to_string();
        let mode = if partner.is_some() {
            StudyMode::WithPartner
        } else {
            StudyMode::Solo
        };
        diesel::insert_into(study_sessions::table)
            .values((
                study_sessions::id.eq(&id),
                study_sessions::source_id.eq(source_id),
                study_sessions::created_at.eq(now.naive_utc()),
                study_sessions::study_mode.eq(mode.as_str()),
            ))
            .execute(conn)
            .await?;
        let due_order = cards::table
            .filter(cards::source_id.eq(source_id))
            .filter(ready_and_due_before(day_end))
            .order((cards::due.asc(), cards::id.asc()))
            .select((cards::id, cards::state))
            .load::<(String, String)>(conn)
            .await?
            .into_iter()
            .map(with_state)
            .collect::<Result<Vec<_>, _>>()?;
        let selected = session_cards::select(due_order, limits);
        hold_cards(conn, &id, 0, selected, partner, now).await?;
        Ok(Some(id))
    })
    .await
}

/// Has those of the cards `card_ids` that are the source's, ready to study and
/// not in its study session of the learner's day from `day_start` (UTC) join
/// that session at `now`, whenever they are due. They come behind all its cards,
/// in ascending order of identifier by code point, as far as the source's limits
/// at this moment leave room (see [`Limits::left_beside`]). In a session studied
/// together they are shared out with the partner the source has at this moment
/// (see [`hold_cards`]); without one, and in a session studied alone, all are the
/// learner's. Without a session of that day none joins. The source and the
/// session are locked meanwhile, so cards joining at the same time never exceed
/// the limits, and no grading or skip takes the same place.
pub async fn join_today_session(
    conn: &mut AsyncPgConnection,
    source_id: &str,
    day_start: NaiveDateTime,
    card_ids: &[String],
    now: DateTime<Utc>,
) -> Result<(), SessionCardsError> {
    conn.transaction(async |conn| {
        let Some((limits, source_partner)) = lock_source(conn, source_id).await? else {
            return Ok(());
        };
        let Some(session_id) = today_session(conn, source_id, day_start).await? else {
            return Ok(());
        };
        // It can have been discarded meanwhile.
        if !lock_session(conn, &session_id).await? {
            return Ok(());
        }
        let mode: String = study_sessions::table
            .find(&session_id)
            .select(study_sessions::study_mode)
            .first(conn)
            .await?;
        let partner = match StudyMode::parse(&mode).ok_or(SessionCardsError::Mode(mode))? {
            StudyMode::Solo => None,
            StudyMode::WithPartner => source_partner,
        };

        let (held_ids, held_states): (Vec<String>, Vec<CardState>) = study_session_cards::table
            .inner_join(cards::table)
            .filter(study_session_cards::session_id.eq(&session_id))
            .select((cards::id, cards::state))
            .load::<(String, String)>(conn)
            .await?
            .into_iter()
            .map(with_state)
            .collect::<Result<_, _>>()?;
        let joining = cards::table
            .filter(cards::source_id.eq(source_id))
            .filter(cards::id.eq_any(card_ids))
            .filter(cards::id.ne_all(held_ids))
            .filter(ready_to_study())
            .order(cards::id.collate(C))
            .select((cards::id, cards::state))
            .load::<(String, String)>(conn)
            .await?
            .into_iter()
            .map(with_state)
            .collect::<Result<Vec<_>, _>>()?;
        let selected = session_cards::select(joining, limits.left_beside(&held_states));
        let first_position = next_position(conn, &session_id).await?;
        hold_cards(conn, &session_id, first_position, selected, partner, now).await
    })
    .await
}

/// Locks the source `source_id` until the caller's transaction ends; call it
/// inside one. Returns the limits of its sessions and its learning partner, or
/// `None` for an unknown source.
async fn lock_source(
    conn: &mut AsyncPgConnection,
    source_id: &str,
) -> diesel::QueryResult<Option<(Limits, Option<i32>)>> {
    let stored: Option<(Option<i32>, Option<i32>, Option<i32>)> = sources::table
        .find(source_id)
        .select((
            sources::card_limit,
            sources::new_card_limit,
            sources::learning_partner_id,
        ))
        .for_update()
        .first(conn)
        .await
        .optional()?;
    Ok(stored.map(|(card_limit, new_card_limit, partner)| {
        (session_limits(card_limit, new_card_limit), partner)
    }))
}

/// The limits of a source's sessions from its stored ones: a missing one sets
/// no limit, and a negative one allows nothing.
fn session_limits(card_limit: Option<i32>, new_card_limit: Option<i32>) -> Limits {
    let limit = |stored| usize::try_from(stored).unwrap_or(0);
    Limits {
        cards: card_limit.map(limit),
        new_cards: new_card_limit.map(limit),
    }
}

/// A card's identifier with its stored state parsed.
fn with_state(
    (card_id, state): (String, String),
) -> Result<(String, CardState), SessionCardsError> {
    let state = CardState::parse(&state).ok_or(SessionCardsError::State(state))?;
    Ok((card_id, state))
}

/// Adds the `selected` cards to the session `session_id`, from the place
/// `first_position` on. With a `partner` they are ranked by who finds them harder
/// at `now` (see [`session_cards::rank`]), the learner and the partner take them
/// in turns, from opposite ends (see [`session_cards::take_turns`]), either of
/// them equally likely to start, and each new card has a change of hands ahead
/// (see [`grade`]). Without one they keep their order and are the learner's.
async fn hold_cards(
    conn: &mut AsyncPgConnection,
    session_id: &str,
    first_position: i32,
    selected: Vec<(String, CardState)>,
    partner: Option<i32>,
    now: DateTime<Utc>,
) -> Result<(), SessionCardsError> {
    let ranked = match partner {
        Some(partner) => rank_by_hardness(conn, selected, partner, now).await?,
        None => selected,
    };
    let partner_starts = partner.is_some() && rand::random::<bool>();
    let people = if partner_starts {
        [partner, None]
    } else {
        [None, partner]
    };
    let session_cards: Vec<_> = session_cards::take_turns(ranked, people)
        .into_iter()
        .zip(first_position..)
        .map(|(((card_id, state), person), position)| {
            (
                study_session_cards::session_id.eq(session_id),
                study_session_cards::card_id.eq(card_id),
                study_session_cards::position.eq(position),
                study_session_cards::learning_partner_id.eq(person),
                study_session_cards::swap_applies.eq(partner.is_some() && state == CardState::New),
            )
        })
        .collect();
    if !session_cards.is_empty() {
        diesel::insert_into(study_session_cards::table)
            .values(session_cards)
            .execute(conn)
            .await?;
    }
    Ok(())
}

/// The `selected` cards ranked by how hard each is at `now` for the learner and
/// for `partner` (see [`session_cards::rank`]).
async fn rank_by_hardness(
    conn: &mut AsyncPgConnection,
    selected: Vec<(String, CardState)>,
    partner: i32,
    now: DateTime<Utc>,
) -> Result<Vec<(String, CardState)>, SessionCardsError> {
    let card_ids = selected.iter().map(|(card_id, _)| card_id.as_str());
    let mut gradings = counting_gradings(conn, card_ids, partner).await?;
    let cards = selected
        .into_iter()
        .map(|(card_id, state)| {
            let mut hardness_for = |person: Option<i32>| {
                session_cards::hardness(gradings.remove(&(card_id.clone(), person)), now)
            };
            let hardness = Hardness {
                learner: hardness_for(None),
                partner: hardness_for(Some(partner)),
            };
            ((card_id, state), hardness)
        })
        .collect();
    Ok(session_cards::rank(cards))
}

/// The grading that counts for how hard each of the cards `card_ids` is for
/// the learner (`None`) and for `partner`, by card and person: the first one of
/// the latest UTC day on which the person graded the card.
async fn counting_gradings(
    conn: &mut AsyncPgConnection,
    card_ids: impl Iterator<Item = &str>,
    partner: i32,
) -> Result<HashMap<(String, Option<i32>), Grading>, SessionCardsError> {
    review_logs::table
        .filter(review_logs::card_id.eq_any(card_ids))
        .filter(
            review_logs::learning_partner_id
                .is_null()
                .or(review_logs::learning_partner_id.eq(partner)),
        )
        .distinct_on((review_logs::card_id, review_logs::learning_partner_id))
        .order((
            review_logs::card_id,
            review_logs::learning_partner_id,
            // Moments are stored in UTC, so this is the UTC day.
            diesel::dsl::date(review_logs::review).desc(),
            review_logs::review,
            review_logs::id,
        ))
        .select((
            review_logs::card_id,
            review_logs::learning_partner_id,
            review_logs::rating,
            review_logs::review,
        ))
        .load::<(String, Option<i32>, i32, NaiveDateTime)>(conn)
        .await?
        .into_iter()
        .map(|(card_id, person, rating, review)| {
            let grading = Grading {
                rating: parse_rating(rating).ok_or(SessionCardsError::Rating(rating))?,
                at: review.and_utc(),
            };
            Ok(((card_id, person), grading))
        })
        .collect()
}

/// Adding cards to a session failed, a card's stored state is none the scheduler
/// knows, a grading's stored rating is none a review log can have, or the
/// session's stored study mode is unknown.
#[derive(Debug, thiserror::Error)]
pub enum SessionCardsError {
    #[error(transparent)]
    Database(#[from] diesel::result::Error),
    #[error("stored card state is unknown: {0}")]
    State(String),
    #[error("stored rating is unknown: {0}")]
    Rating(i32),
    #[error("stored study mode is unknown: {0}")]
    Mode(String),
}

/// Deletes every study session with its order and turns, all or nothing. A
/// grading under way in one of them is completed first (see [`grade`]).
pub async fn discard_sessions(conn: &mut AsyncPgConnection) -> diesel::QueryResult<()> {
    diesel::delete(study_sessions::table).execute(conn).await?;
    Ok(())
}

/// Whether there is a study session `session_id`.
pub async fn session_exists(
    conn: &mut AsyncPgConnection,
    session_id: &str,
) -> diesel::QueryResult<bool> {
    diesel::select(diesel::dsl::exists(study_sessions::table.find(session_id)))
        .get_result(conn)
        .await
}

/// A simple card's texts as stored in `data`.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SimpleTexts {
    pub front_text: String,
    pub back_text: String,
    pub topic: Option<String>,
    pub category: Option<String>,
}

/// A vocabulary card's content as stored in `data`.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VocabularyData {
    /// The German word.
    pub word: String,
    pub word_type: Option<WordType>,
    pub gender: Option<Gender>,
    #[serde(default)]
    pub forms: Vec<String>,
    #[serde(default)]
    pub translation: Translations,
    #[serde(default)]
    pub examples: Vec<StoredExample>,
}

/// A sentence card's content as stored in `data`.
#[derive(Deserialize)]
pub struct SentenceData {
    #[serde(default)]
    pub examples: Vec<StoredExample>,
}

/// A grammar card's content as stored in `data`.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GrammarData {
    /// Its sentences, the words to practise marked in square brackets.
    #[serde(default)]
    pub examples: Vec<StoredExample>,
    /// The name of the grammar topic it trains.
    pub grammar_topic: Option<String>,
    pub hint: Option<String>,
}

/// A word's or sentence's translations: the Hungarian one is studied, the
/// English one only previewed.
#[derive(Default, Deserialize)]
pub struct Translations {
    pub hu: Option<String>,
    pub en: Option<String>,
}

/// A sentence of a vocabulary, sentence or grammar card as stored.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StoredExample {
    /// The German sentence.
    pub de: String,
    #[serde(default)]
    pub translation: Translations,
    /// Whether it is the example the card shows.
    #[serde(default)]
    pub is_selected: bool,
    #[serde(default)]
    pub images: Vec<StoredImage>,
}

/// A picture of an example as stored: a reference to it in `example_images`.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StoredImage {
    pub id: String,
    /// Whether the learner marked it as a favourite, the pictures studied.
    #[serde(default)]
    pub is_favorite: bool,
}

/// What a card holds, by its type.
pub enum CardContent {
    Simple(SimpleTexts),
    Vocabulary(VocabularyData),
    Speech(SentenceData),
    Grammar(GrammarData),
}

impl CardContent {
    /// The content of a card of the stored type `card_type`, stored as `data`.
    fn parse(card_type: String, data: serde_json::Value) -> Result<Self, ContentError> {
        Ok(match card_type.as_str() {
            t if t == CardType::Simple.as_str() => Self::Simple(serde_json::from_value(data)?),
            t if t == CardType::Vocabulary.as_str() => {
                Self::Vocabulary(serde_json::from_value(data)?)
            }
            t if t == CardType::Speech.as_str() => Self::Speech(serde_json::from_value(data)?),
            t if t == CardType::Grammar.as_str() => Self::Grammar(serde_json::from_value(data)?),
            _ => return Err(ContentError::UnsupportedType(card_type)),
        })
    }
}

/// A card's stored content does not match its type, or its stored type is none
/// a card can have.
#[derive(Debug, thiserror::Error)]
pub enum ContentError {
    #[error("stored card content is unreadable: {0}")]
    Unreadable(#[from] serde_json::Error),
    #[error("cards of type {0} cannot be studied")]
    UnsupportedType(String),
}

/// A person of a session studied together: whose turn a card is, or whose
/// results its figures are.
pub enum Turn {
    Learner,
    Partner { id: i32, name: String },
}

impl Turn {
    /// The learning partner's, given by identifier and name, or else the learner's.
    fn of(partner: Option<(i32, String)>) -> Self {
        partner.map_or(Self::Learner, |(id, name)| Self::Partner { id, name })
    }
}

/// A card left in a session, with its learning state.
pub struct QueuedCard {
    pub id: String,
    pub state: CardState,
}

/// A card to study: its identifier, whether it is flagged, whether its source
/// has typing practice turned on, its content, what is read aloud of it, whether
/// it has a text that can be read aloud, also without audio, whose turn it is, no
/// one's (`None`) in a session studied alone, and every card left in the session
/// in its order, this one first.
pub struct DueCard {
    pub id: String,
    pub flagged: bool,
    pub typing_practice: bool,
    pub content: CardContent,
    pub audio: SpokenSides,
    pub has_spoken_text: bool,
    pub turn: Option<Turn>,
    pub queue: Vec<QueuedCard>,
}

/// The first card in the session's order that is still ready to study and due
/// strictly before `due_before` (UTC); the others are passed over. `None` when
/// no such card is left, also for an unknown session. A card whose partner
/// was deleted is the learner's. The card, its audio and its queue are read from
/// one snapshot, so they match even when a card changes meanwhile.
pub async fn next_card(
    conn: &mut AsyncPgConnection,
    session_id: &str,
    due_before: NaiveDateTime,
) -> Result<Option<DueCard>, NextCardError> {
    conn.build_transaction()
        .read_only()
        .repeatable_read()
        .run(async |conn| {
            let queue = queue(conn, session_id, due_before).await?;
            match queue.first() {
                Some(first) => {
                    let card_id = first.id.clone();
                    due_card(conn, session_id, card_id, queue).await.map(Some)
                }
                None => Ok(None),
            }
        })
        .await
}

/// The session's cards still ready to study and due strictly before
/// `due_before` (UTC), in its order.
async fn queue(
    conn: &mut AsyncPgConnection,
    session_id: &str,
    due_before: NaiveDateTime,
) -> Result<Vec<QueuedCard>, NextCardError> {
    study_session_cards::table
        .inner_join(cards::table)
        .filter(study_session_cards::session_id.eq(session_id))
        .filter(ready_and_due_before(due_before))
        .order(study_session_cards::position.asc())
        .select((cards::id, cards::state))
        .load::<(String, String)>(conn)
        .await?
        .into_iter()
        .map(|(id, state)| {
            let state = CardState::parse(&state).ok_or(NextCardError::State(state))?;
            Ok(QueuedCard { id, state })
        })
        .collect()
}

/// The card `card_id` of the session `session_id` to study, first of `queue`.
async fn due_card(
    conn: &mut AsyncPgConnection,
    session_id: &str,
    card_id: String,
    queue: Vec<QueuedCard>,
) -> Result<DueCard, NextCardError> {
    type Row = (
        bool,
        bool,
        String,
        serde_json::Value,
        String,
        Option<(i32, String)>,
    );
    let (flagged, typing_practice, card_type, data, mode, partner): Row =
        study_session_cards::table
            .inner_join(cards::table)
            .inner_join(study_sessions::table.inner_join(sources::table))
            .left_join(learning_partners::table)
            .filter(study_session_cards::session_id.eq(session_id))
            .filter(study_session_cards::card_id.eq(&card_id))
            .select((
                cards::flagged,
                sources::typing_practice,
                cards::type_,
                cards::data,
                study_sessions::study_mode,
                (learning_partners::id, learning_partners::name).nullable(),
            ))
            .first(conn)
            .await?;
    let turn = match StudyMode::parse(&mode).ok_or(NextCardError::Mode(mode))? {
        StudyMode::Solo => None,
        StudyMode::WithPartner => Some(Turn::of(partner)),
    };
    // A type the product does not know is refused right after.
    let has_spoken_text = CardType::parse(&card_type)
        .is_some_and(|card_type| audio::has_spoken_text(card_type, &data));
    let content = CardContent::parse(card_type, data)?;
    let audio = spoken(&content, &audio::chosen_for(conn, &card_id).await?);
    Ok(DueCard {
        id: card_id,
        flagged,
        typing_practice,
        content,
        audio,
        has_spoken_text,
        turn,
        queue,
    })
}

/// Reading the next card or its stored content failed, its session's stored
/// study mode is unknown, or a card's stored state is none the scheduler knows.
#[derive(Debug, thiserror::Error)]
pub enum NextCardError {
    #[error(transparent)]
    Database(#[from] diesel::result::Error),
    #[error(transparent)]
    Content(#[from] ContentError),
    #[error("stored study mode is unknown: {0}")]
    Mode(String),
    #[error("stored card state is unknown: {0}")]
    State(String),
}

/// A new card to preview: its identifier and its content.
pub struct NewCard {
    pub id: String,
    pub content: CardContent,
}

/// The new cards to preview before studying the session `session_id`: those
/// still ready to study and due strictly before `due_before` (UTC), in the
/// session's order. None when its source starts studying immediately, and for
/// an unknown session.
pub async fn introduction(
    conn: &mut AsyncPgConnection,
    session_id: &str,
    due_before: NaiveDateTime,
) -> Result<Vec<NewCard>, IntroductionError> {
    study_session_cards::table
        .inner_join(cards::table)
        .inner_join(study_sessions::table.inner_join(sources::table))
        .filter(study_session_cards::session_id.eq(session_id))
        .filter(sources::new_card_introduction.eq(NewCardIntroduction::Table.as_str()))
        .filter(ready_and_due_before(due_before))
        .filter(cards::state.eq(CardState::New.as_str()))
        .order(study_session_cards::position.asc())
        .select((cards::id, cards::type_, cards::data))
        .load::<(String, String, serde_json::Value)>(conn)
        .await?
        .into_iter()
        .map(|(id, card_type, data)| {
            let content = CardContent::parse(card_type, data)?;
            Ok(NewCard { id, content })
        })
        .collect()
}

/// Reading the new cards or the stored content of one of them failed.
#[derive(Debug, thiserror::Error)]
pub enum IntroductionError {
    #[error(transparent)]
    Database(#[from] diesel::result::Error),
    #[error(transparent)]
    Content(#[from] ContentError),
}

/// A card's schedule as stored, UTC moments without a time zone.
#[derive(Queryable, Selectable)]
#[diesel(table_name = cards)]
#[diesel(check_for_backend(diesel::pg::Pg))]
struct StoredSchedule {
    state: String,
    due: NaiveDateTime,
    stability: f32,
    difficulty: f32,
    elapsed_days: f32,
    scheduled_days: f32,
    learning_steps: i32,
    reps: i32,
    lapses: i32,
    last_review: Option<NaiveDateTime>,
}

impl TryFrom<StoredSchedule> for Schedule {
    type Error = GradeError;

    fn try_from(stored: StoredSchedule) -> Result<Self, Self::Error> {
        Ok(Self {
            state: CardState::parse(&stored.state).ok_or(GradeError::State(stored.state))?,
            due: stored.due.and_utc(),
            stability: stored.stability,
            difficulty: stored.difficulty,
            // Whole days are stored as reals.
            elapsed_days: stored.elapsed_days as u32,
            scheduled_days: stored.scheduled_days as u32,
            learning_steps: stored.learning_steps,
            reps: stored.reps,
            lapses: stored.lapses,
            last_review: stored.last_review.map(|moment| moment.and_utc()),
        })
    }
}

#[derive(Insertable)]
#[diesel(table_name = review_logs)]
struct NewReviewLog<'a> {
    rating: i32,
    review_duration: Option<i64>,
    review: NaiveDateTime,
    card_id: &'a str,
    state: &'static str,
    due: NaiveDateTime,
    stability: f64,
    difficulty: f64,
    elapsed_days: f64,
    last_elapsed_days: Option<f64>,
    scheduled_days: f64,
    learning_steps: Option<i32>,
    learning_partner_id: Option<i32>,
}

/// Locks the session `session_id` until the caller's transaction ends; call it
/// inside one. Returns whether there is such a session.
async fn lock_session(conn: &mut AsyncPgConnection, session_id: &str) -> diesel::QueryResult<bool> {
    let session: Option<String> = study_sessions::table
        .find(session_id)
        .select(study_sessions::id)
        .for_update()
        .first(conn)
        .await
        .optional()?;
    Ok(session.is_some())
}

/// The place behind the last card of the session `session_id`, which the caller
/// has locked (see [`lock_session`]), so no two cards take it.
async fn next_position(conn: &mut AsyncPgConnection, session_id: &str) -> diesel::QueryResult<i32> {
    let last: Option<i32> = study_session_cards::table
        .filter(study_session_cards::session_id.eq(session_id))
        .select(diesel::dsl::max(study_session_cards::position))
        .first(conn)
        .await?;
    Ok(last.map_or(0, |last| last + 1))
}

/// Moves the card `card_id` behind every other card of the session
/// `session_id`, which the caller has locked (see [`lock_session`]). Returns
/// whether the session holds the card.
async fn move_to_back(
    conn: &mut AsyncPgConnection,
    session_id: &str,
    card_id: &str,
) -> diesel::QueryResult<bool> {
    let position = next_position(conn, session_id).await?;
    let moved = diesel::update(
        study_session_cards::table
            .filter(study_session_cards::session_id.eq(session_id))
            .filter(study_session_cards::card_id.eq(card_id)),
    )
    .set(study_session_cards::position.eq(position))
    .execute(conn)
    .await?;
    Ok(moved > 0)
}

/// Moves the card `card_id` behind every other card of the session
/// `session_id`, leaving its schedule as it is. Returns whether the session
/// holds the card.
pub async fn skip(
    conn: &mut AsyncPgConnection,
    session_id: &str,
    card_id: &str,
) -> diesel::QueryResult<bool> {
    conn.transaction(async |conn| {
        Ok(
            lock_session(conn, session_id).await?
                && move_to_back(conn, session_id, card_id).await?,
        )
    })
    .await
}

/// Grades the card `card_id` of the session `session_id` with `rating` at
/// `now`, its answer revealed after `reveal_duration_ms` when that is known:
/// schedules it from its stored schedule, records the grading with the person
/// whose card it is as the one who answered, and moves it behind the session's
/// other cards, all or nothing. The first "Correct" of a card that was new when
/// a session studied together started also changes its hands (see
/// [`session_cards::hand_over`]). A session discarded while the card was on
/// screen has no order or turns left: the card is scheduled and the grading
/// recorded all the same, as answered by `shown_partner`, the partner whose turn
/// was shown, or by the learner when that was no partner's or the partner was
/// deleted. The card is locked meanwhile, so two gradings never schedule from the
/// same state. Returns whether there is such a card ready to study, held by the
/// session if that still exists.
pub async fn grade(
    conn: &mut AsyncPgConnection,
    session_id: &str,
    card_id: &str,
    rating: Rating,
    reveal_duration_ms: Option<u32>,
    shown_partner: Option<i32>,
    now: DateTime<Utc>,
) -> Result<bool, GradeError> {
    conn.transaction(async |conn| {
        let stored: Option<StoredSchedule> = cards::table
            .filter(cards::id.eq(card_id))
            .filter(ready_to_study())
            .select(StoredSchedule::as_select())
            .for_update()
            .first(conn)
            .await
            .optional()?;
        let Some(stored) = stored else {
            return Ok(false);
        };
        // A partner, or the learner (`None`).
        let answered_by = if lock_session(conn, session_id).await? {
            // Nothing is written yet when the session does not hold the card.
            if !move_to_back(conn, session_id, card_id).await? {
                return Ok(false);
            }
            finish_turn(conn, session_id, card_id, rating).await?
        } else {
            existing_partner(conn, shown_partner).await?
        };
        let next = schedule::review(&stored.try_into()?, rating, now);
        let last_review = next.last_review.map(|moment| moment.naive_utc());

        diesel::update(cards::table.find(card_id))
            .set((
                cards::state.eq(next.state.as_str()),
                cards::due.eq(next.due.naive_utc()),
                cards::stability.eq(next.stability),
                cards::difficulty.eq(next.difficulty),
                cards::elapsed_days.eq(next.elapsed_days as f32),
                cards::scheduled_days.eq(next.scheduled_days as f32),
                cards::learning_steps.eq(next.learning_steps),
                cards::reps.eq(next.reps),
                cards::lapses.eq(next.lapses),
                cards::last_review.eq(last_review),
            ))
            .execute(conn)
            .await?;
        diesel::insert_into(review_logs::table)
            .values(NewReviewLog {
                rating: rating_number(rating),
                review_duration: reveal_duration_ms.map(i64::from),
                review: now.naive_utc(),
                card_id,
                state: next.state.as_str(),
                due: next.due.naive_utc(),
                stability: next.stability.into(),
                difficulty: next.difficulty.into(),
                elapsed_days: next.elapsed_days.into(),
                last_elapsed_days: None,
                scheduled_days: next.scheduled_days.into(),
                learning_steps: Some(next.learning_steps),
                learning_partner_id: answered_by,
            })
            .execute(conn)
            .await?;
        Ok(true)
    })
    .await
}

/// Ends the turn of the card `card_id` of the session `session_id`, graded with
/// `rating`, changing its hands if that is due. Returns the person whose card it
/// was, who answered it: a partner, or the learner (`None`).
async fn finish_turn(
    conn: &mut AsyncPgConnection,
    session_id: &str,
    card_id: &str,
    rating: Rating,
) -> diesel::QueryResult<Option<i32>> {
    let (person, swap_applies): (Option<i32>, bool) = study_session_cards::table
        .filter(study_session_cards::session_id.eq(session_id))
        .filter(study_session_cards::card_id.eq(card_id))
        .select((
            study_session_cards::learning_partner_id,
            study_session_cards::swap_applies,
        ))
        .first(conn)
        .await?;
    if swap_applies && rating == Rating::Good {
        change_hands(conn, session_id, card_id, person).await?;
    }
    Ok(person)
}

/// The learning partner `id` if there still is one, kept from being deleted
/// until the caller's transaction ends, so a grading can refer to them.
async fn existing_partner(
    conn: &mut AsyncPgConnection,
    id: Option<i32>,
) -> diesel::QueryResult<Option<i32>> {
    let Some(id) = id else {
        return Ok(None);
    };
    learning_partners::table
        .find(id)
        .select(learning_partners::id)
        .for_key_share()
        .first(conn)
        .await
        .optional()
}

/// Hands the card `card_id` of the session `session_id` over from `person`,
/// using up its one change of hands, also when it stays the learner's because
/// the source has no partner now.
async fn change_hands(
    conn: &mut AsyncPgConnection,
    session_id: &str,
    card_id: &str,
    person: Option<i32>,
) -> diesel::QueryResult<()> {
    let source_partner: Option<i32> = study_sessions::table
        .inner_join(sources::table)
        .filter(study_sessions::id.eq(session_id))
        .select(sources::learning_partner_id)
        .first(conn)
        .await?;
    diesel::update(
        study_session_cards::table
            .filter(study_session_cards::session_id.eq(session_id))
            .filter(study_session_cards::card_id.eq(card_id)),
    )
    .set((
        study_session_cards::learning_partner_id
            .eq(session_cards::hand_over(person, source_partner)),
        study_session_cards::swap_applies.eq(false),
    ))
    .execute(conn)
    .await?;
    Ok(())
}

/// A rating as review logs store it: Again 1, Hard 2, Good 3, Easy 4.
fn rating_number(rating: Rating) -> i32 {
    match rating {
        Rating::Again => 1,
        Rating::Hard => 2,
        Rating::Good => 3,
        Rating::Easy => 4,
    }
}

/// The rating a stored number names, if any.
fn parse_rating(stored: i32) -> Option<Rating> {
    [Rating::Again, Rating::Hard, Rating::Good, Rating::Easy]
        .into_iter()
        .find(|rating| rating_number(*rating) == stored)
}

/// Grading failed, or the card's stored state is none the scheduler knows.
#[derive(Debug, thiserror::Error)]
pub enum GradeError {
    #[error(transparent)]
    Database(#[from] diesel::result::Error),
    #[error("stored card state is unknown: {0}")]
    State(String),
}

/// Figures of a session's results, and whose they are: no one's (`None`) for
/// the whole session.
pub struct SessionFigures {
    pub who: Option<Turn>,
    pub figures: Figures,
}

/// The gradings of a session's cards on one of the learner's days.
struct DayGradings {
    mode: StudyMode,
    /// Earliest first.
    gradings: Vec<statistics::Grading>,
    /// The names of the partners who gave some of them.
    partner_names: HashMap<i32, String>,
}

/// Every grading of the cards of the session `session_id` at or after
/// `day_start` (UTC), the start of the learner's day. Those of a deleted
/// partner are the learner's. `None` for an unknown session.
async fn day_gradings(
    conn: &mut AsyncPgConnection,
    session_id: &str,
    day_start: NaiveDateTime,
) -> Result<Option<DayGradings>, StatisticsError> {
    let mode: Option<String> = study_sessions::table
        .find(session_id)
        .select(study_sessions::study_mode)
        .first(conn)
        .await
        .optional()?;
    let Some(mode) = mode else {
        return Ok(None);
    };
    let mode = StudyMode::parse(&mode).ok_or(StatisticsError::Mode(mode))?;

    type Row = (String, Option<i32>, Option<String>, i32, Option<i64>);
    let session_cards = study_session_cards::table
        .filter(study_session_cards::session_id.eq(session_id))
        .select(study_session_cards::card_id);
    let rows: Vec<Row> = review_logs::table
        .left_join(learning_partners::table)
        .filter(review_logs::review.ge(day_start))
        .filter(review_logs::card_id.eq_any(session_cards))
        .select((
            review_logs::card_id,
            review_logs::learning_partner_id,
            learning_partners::name.nullable(),
            review_logs::rating,
            review_logs::review_duration,
        ))
        .order((review_logs::review, review_logs::id))
        .load(conn)
        .await?;
    let partner_names: HashMap<i32, String> = rows
        .iter()
        .filter_map(|(_, person, name, ..)| person.zip(name.clone()))
        .collect();
    let gradings = rows
        .into_iter()
        .map(|(card_id, person, _, rating, reveal_duration_ms)| {
            Ok(statistics::Grading {
                card_id,
                person,
                rating: parse_rating(rating).ok_or(StatisticsError::Rating(rating))?,
                reveal_duration_ms,
            })
        })
        .collect::<Result<Vec<_>, StatisticsError>>()?;
    Ok(Some(DayGradings {
        mode,
        gradings,
        partner_names,
    }))
}

/// How the cards of the session `session_id` went, from the gradings of the
/// learner's day started at `day_start` (UTC) (see [`day_gradings`]): for each
/// person who graded one in a session studied together, the learner first, else
/// for the whole session. `None` for an unknown session.
pub async fn session_statistics(
    conn: &mut AsyncPgConnection,
    session_id: &str,
    day_start: NaiveDateTime,
) -> Result<Option<Vec<SessionFigures>>, StatisticsError> {
    let Some(DayGradings {
        mode,
        gradings,
        mut partner_names,
    }) = day_gradings(conn, session_id, day_start).await?
    else {
        return Ok(None);
    };
    if mode == StudyMode::Solo || gradings.is_empty() {
        return Ok(Some(vec![SessionFigures {
            who: None,
            figures: Figures::of_session(gradings),
        }]));
    }
    let per_person = Figures::per_person(gradings).map(|(person, figures)| {
        let partner = person.and_then(|id| partner_names.remove_entry(&id));
        SessionFigures {
            who: Some(Turn::of(partner)),
            figures,
        }
    });
    Ok(Some(per_person.collect()))
}

/// Reading the gradings failed, the session's stored study mode is unknown, or
/// a stored rating is none a review log can have.
#[derive(Debug, thiserror::Error)]
pub enum StatisticsError {
    #[error(transparent)]
    Database(#[from] diesel::result::Error),
    #[error("stored study mode is unknown: {0}")]
    Mode(String),
    #[error("stored rating is unknown: {0}")]
    Rating(i32),
}

/// The history of each of the cards `card_ids` from every grading of it,
/// whoever gave it, by card. A card without remembered gradings is left out.
pub async fn histories(
    conn: &mut AsyncPgConnection,
    card_ids: impl Iterator<Item = &str>,
) -> Result<HashMap<String, History>, HistoriesError> {
    let gradings: Vec<(String, i32)> = review_logs::table
        .filter(review_logs::card_id.eq_any(card_ids))
        .order((
            review_logs::card_id,
            review_logs::review.desc(),
            review_logs::id.desc(),
        ))
        .select((review_logs::card_id, review_logs::rating))
        .load(conn)
        .await?;
    let mut ratings_by_card: HashMap<String, Vec<Rating>> = HashMap::new();
    for (card_id, rating) in gradings {
        let rating = parse_rating(rating).ok_or(HistoriesError::Rating(rating))?;
        ratings_by_card.entry(card_id).or_default().push(rating);
    }
    Ok(ratings_by_card
        .into_iter()
        .filter_map(|(card_id, ratings)| Some((card_id, History::of(&ratings)?)))
        .collect())
}

/// Reading the gradings failed, or a stored rating is none a review log can
/// have.
#[derive(Debug, thiserror::Error)]
pub enum HistoriesError {
    #[error(transparent)]
    Database(#[from] diesel::result::Error),
    #[error("stored rating is unknown: {0}")]
    Rating(i32),
}

/// The cards of a session struggled with on one of the learner's days.
pub struct StruggledCards {
    pub source_name: String,
    /// Each person who struggled, the learner first.
    pub people: Vec<StruggledPerson>,
}

/// The cards a person struggled with, and who that is: no one in particular
/// (`None`) in a session studied alone.
pub struct StruggledPerson {
    pub who: Option<Turn>,
    /// In the order the person first graded them that day.
    pub cards: Vec<CardContent>,
}

/// The cards of the session `session_id` struggled with by the gradings of the
/// learner's day started at `day_start` (UTC) (see [`day_gradings`]), as they
/// are now: for each person in a session studied together, else for the whole
/// session. A card deleted meanwhile is left out. `None` for an unknown session.
pub async fn struggled_cards(
    conn: &mut AsyncPgConnection,
    session_id: &str,
    day_start: NaiveDateTime,
) -> Result<Option<StruggledCards>, StruggledCardsError> {
    let Some(DayGradings {
        mode,
        gradings,
        mut partner_names,
    }) = day_gradings(conn, session_id, day_start).await?
    else {
        return Ok(None);
    };
    let source_name: Option<Option<String>> = study_sessions::table
        .inner_join(sources::table)
        .filter(study_sessions::id.eq(session_id))
        .select(sources::name)
        .first(conn)
        .await
        .optional()?;
    let Some(source_name) = source_name else {
        return Ok(None);
    };
    let alone = mode == StudyMode::Solo;
    let gradings = gradings.into_iter().map(|grading| statistics::Grading {
        person: grading.person.filter(|_| !alone),
        ..grading
    });
    let struggled = statistics::struggled_by_person(gradings);
    let card_ids = struggled.iter().flat_map(|(_, card_ids)| card_ids);
    let stored: HashMap<String, (String, serde_json::Value)> = cards::table
        .filter(cards::id.eq_any(card_ids))
        .select((cards::id, (cards::type_, cards::data)))
        .load(conn)
        .await?
        .into_iter()
        .collect();
    let people = struggled
        .into_iter()
        .map(|(person, card_ids)| {
            let partner = person.and_then(|id| partner_names.remove_entry(&id));
            let cards = card_ids
                .iter()
                // Two people can have struggled with the same card.
                .filter_map(|card_id| stored.get(card_id).cloned())
                .map(|(card_type, data)| CardContent::parse(card_type, data))
                .collect::<Result<_, _>>()?;
            Ok(StruggledPerson {
                who: (!alone).then(|| Turn::of(partner)),
                cards,
            })
        })
        .collect::<Result<_, ContentError>>()?;
    Ok(Some(StruggledCards {
        source_name: source_name.unwrap_or_default(),
        people,
    }))
}

/// Reading the gradings, the source's name or the cards failed, or a card's
/// stored content is unreadable.
#[derive(Debug, thiserror::Error)]
pub enum StruggledCardsError {
    #[error(transparent)]
    Database(#[from] diesel::result::Error),
    #[error(transparent)]
    Gradings(#[from] StatisticsError),
    #[error(transparent)]
    Content(#[from] ContentError),
}

/// A source with how many of its cards are due by the end of the learner's day.
pub struct SourceDueCounts {
    pub id: String,
    pub name: Option<String>,
    pub group: Option<SourceGroup>,
    pub due: DueCounts,
}

/// Every source, in ascending order of identifier, with its cards ready to
/// study and due strictly before `day_end` (UTC) counted under their state.
/// A source with a study session started at or after `day_start` counts that
/// session's cards; any other at most as many as a day's session of it holds
/// (see [`DueCounts::before_session`]).
pub async fn due_counts(
    conn: &mut AsyncPgConnection,
    day_start: NaiveDateTime,
    day_end: NaiveDateTime,
) -> Result<Vec<SourceDueCounts>, DueCountsError> {
    let mut sources: Vec<(SourceLimits, Option<SourceGroup>)> = sources::table
        .left_join(source_groups::table)
        .select((
            SourceLimits::as_select(),
            Option::<SourceGroup>::as_select(),
        ))
        .load(conn)
        .await?;
    // The order of the Sources page: by identifier, byte for byte.
    sources.sort_by(|(a, _), (b, _)| a.id.cmp(&b.id));
    let in_session: HashSet<String> = study_sessions::table
        .filter(study_sessions::created_at.ge(day_start))
        .select(study_sessions::source_id)
        .load::<String>(conn)
        .await?
        .into_iter()
        .collect();
    let mut session_states = states_by_source(
        study_session_cards::table
            .inner_join(cards::table)
            .inner_join(study_sessions::table)
            .filter(study_sessions::created_at.ge(day_start))
            .filter(ready_and_due_before(day_end))
            .select((study_sessions::source_id, cards::state))
            .load(conn)
            .await?,
    )?;
    let mut states = states_by_source(
        cards::table
            .filter(ready_and_due_before(day_end))
            .order((cards::source_id, cards::due, cards::id))
            .select((cards::source_id, cards::state))
            .load(conn)
            .await?,
    )?;
    Ok(sources
        .into_iter()
        .map(|(source, group)| {
            let due = if in_session.contains(&source.id) {
                DueCounts::tally(session_states.remove(&source.id).unwrap_or_default())
            } else {
                DueCounts::before_session(
                    states.remove(&source.id).unwrap_or_default(),
                    session_limits(source.card_limit, source.new_card_limit),
                )
            };
            SourceDueCounts {
                id: source.id,
                name: source.name,
                group,
                due,
            }
        })
        .collect())
}

/// Cards' `(source_id, state)` pairs grouped by source, keeping their order.
fn states_by_source(
    cards: Vec<(String, String)>,
) -> Result<HashMap<String, Vec<CardState>>, DueCountsError> {
    let mut states: HashMap<String, Vec<CardState>> = HashMap::new();
    for (source_id, state) in cards {
        let state = CardState::parse(&state).ok_or(DueCountsError::State(state))?;
        states.entry(source_id).or_default().push(state);
    }
    Ok(states)
}

/// A source with how many cards a day's session of it holds.
#[derive(Queryable, Selectable)]
#[diesel(table_name = sources)]
struct SourceLimits {
    id: String,
    name: Option<String>,
    card_limit: Option<i32>,
    new_card_limit: Option<i32>,
}

/// Counting failed, or a card's stored state is none the scheduler knows.
#[derive(Debug, thiserror::Error)]
pub enum DueCountsError {
    #[error(transparent)]
    Database(#[from] diesel::result::Error),
    #[error("stored card state is unknown: {0}")]
    State(String),
}
