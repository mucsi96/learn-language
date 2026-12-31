//! Has the texts of a card read, each as soon as the limits allow, and tells how
//! far they are as an event stream that lasts as long as the work.

use std::collections::VecDeque;

use axum::extract::State;
use axum::response::Sse;
use axum::response::sse::{Event, KeepAlive};
use base64::Engine;
use base64::engine::general_purpose::STANDARD;
use futures_util::stream::{self, FuturesUnordered, Stream, StreamExt};
use serde::{Deserialize, Serialize};
use tokio::sync::{mpsc, oneshot};
use tokio::task::JoinSet;

use super::speech::{self, ReadableText, SpokenText};
use crate::ai::AiClient;
use crate::auth::CreateDeck;
use crate::db::{DbConn, DbPool};
use crate::error::AppError;
use crate::extract;
use crate::usage_limits::{Turn, Turns, Work};

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ReadingRequest {
    texts: CardTexts,
}

/// The texts of one card to read, at least one.
#[derive(Deserialize)]
#[serde(try_from = "Vec<CardText>")]
struct CardTexts(Vec<CardText>);

impl TryFrom<Vec<CardText>> for CardTexts {
    type Error = &'static str;

    fn try_from(texts: Vec<CardText>) -> Result<Self, Self::Error> {
        if texts.is_empty() {
            Err("there are no texts to read")
        } else {
            Ok(Self(texts))
        }
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct CardText {
    /// The learner's voice that reads it.
    voice_id: i32,
    text: SpokenText,
    /// A sentence `text` is pronounced as in, without being read itself.
    context: Option<String>,
}

/// What the page is told about a card's texts. Every stream ends with `Completed`
/// or `Failed`.
#[derive(Serialize)]
#[serde(tag = "type", rename_all = "camelCase")]
enum ReadingEvent {
    /// A text was started, has ended or is given up. The first one tells that the
    /// card is in progress.
    Progress { reading: usize, unstarted: usize },
    /// The text at `index` of the request was read.
    Read {
        index: usize,
        /// A WAV file in Base64.
        audio: String,
    },
    /// Every text was read.
    Completed,
    /// A text was not read.
    Failed {
        /// The status and the reason the failure has as an ordinary answer.
        status: u16,
        reason: String,
    },
}

/// Has the texts of one card read. They are all prepared before the answer begins,
/// so a card that cannot be read completely costs nothing. When the learner
/// leaves, the stream is dropped and with it the texts that still wait.
pub async fn read(
    _: CreateDeck,
    DbConn(mut conn): DbConn,
    State(pool): State<DbPool>,
    State(ai): State<AiClient>,
    State(turns): State<Turns>,
    extract::Json(ReadingRequest { texts }): extract::Json<ReadingRequest>,
) -> Result<Sse<impl Stream<Item = Result<Event, axum::Error>>>, AppError> {
    let mut readable = VecDeque::new();
    for text in texts.0 {
        let CardText {
            voice_id,
            text,
            context,
        } = text;
        readable.push_back(speech::prepare(&mut conn, voice_id, text, context).await?);
    }
    // Returned to the pool: a connection is not kept while texts wait or are read.
    drop(conn);
    let (sender, events) = mpsc::channel(1);
    let mut work = JoinSet::new();
    work.spawn(async move {
        let failures = read_in_turn(&ai, &pool, &turns, readable, &sender).await;
        tell(&sender, outcome(failures)).await;
    });
    // The stream owns `work`: dropping a `JoinSet` aborts its tasks.
    let stream = stream::unfold((events, work), |(mut events, work)| async move {
        let event = events.recv().await?;
        Some((Event::default().json_data(event), (events, work)))
    });
    Ok(Sse::new(stream).keep_alive(KeepAlive::default()))
}

/// Has `texts` read in their order, each once it gets its turn, and tells `events`
/// how far they are. After the first one that is not read, no further one is
/// started. Returns why texts were not read, once none is being read any more.
async fn read_in_turn(
    ai: &AiClient,
    pool: &DbPool,
    turns: &Turns,
    texts: VecDeque<ReadableText>,
    events: &mpsc::Sender<ReadingEvent>,
) -> Vec<AppError> {
    let mut unstarted: VecDeque<_> = texts.into_iter().enumerate().collect();
    let mut being_read = FuturesUnordered::new();
    let mut failures = Vec::new();
    loop {
        tokio::select! {
            // Outcomes before turns: a text that fails makes room for the next one,
            // but this card fails anyway, and reading is paid for.
            biased;
            Some((index, outcome)) = being_read.next() => match outcome {
                Ok(audio) => {
                    let audio = STANDARD.encode(audio);
                    tell(events, ReadingEvent::Read { index, audio }).await;
                }
                Err(error) => {
                    failures.push(error);
                    unstarted.clear();
                }
            },
            turn = turns.wait_for(Work::CardText, pool), if !unstarted.is_empty() => match turn {
                Ok(turn) => {
                    if let Some((index, text)) = unstarted.pop_front() {
                        let outcome = start(ai, pool, text, turn);
                        being_read.push(async move { (index, outcome.await) });
                    }
                }
                Err(reason) => {
                    failures.push(AppError::Conflict(reason.into()));
                    unstarted.clear();
                    // There is no progress to tell: the card fails at once.
                    if being_read.is_empty() {
                        break;
                    }
                }
            },
            else => break,
        }
        let progress = ReadingEvent::Progress {
            reading: being_read.len(),
            unstarted: unstarted.len(),
        };
        tell(events, progress).await;
    }
    failures
}

/// Begins to read `text` in a task of its own: it goes on when the learner leaves,
/// because the call is paid for all the same and has to be logged. Returns what
/// waits for the outcome.
fn start(
    ai: &AiClient,
    pool: &DbPool,
    text: ReadableText,
    turn: Turn,
) -> impl Future<Output = Result<Vec<u8>, AppError>> + use<> {
    let (ai, pool) = (ai.clone(), pool.clone());
    let (sender, outcome) = oneshot::channel();
    tokio::spawn(async move {
        // Told before the turn ends: whoever gets the room then knows of a failure.
        // It fails only when nobody waits for it any more.
        let _ = sender.send(speech::read_aloud(&ai, &pool, &text, &turn).await);
        drop(turn);
    });
    async move {
        // A task that panicked tells nothing.
        outcome
            .await
            .unwrap_or_else(|error| Err(AppError::internal(error)))
    }
}

/// How the reading ended, given why texts were not read. All reasons are logged;
/// the page is told the first that applies of a billing refusal, the daily limit
/// and any other.
fn outcome(mut failures: Vec<AppError>) -> ReadingEvent {
    failures.sort_by_key(|failure| match failure {
        AppError::ProviderBilling(_) => 0,
        AppError::Conflict(_) => 1,
        _ => 2,
    });
    let reports: Vec<_> = failures.iter().map(AppError::report).collect();
    match reports.into_iter().next() {
        None => ReadingEvent::Completed,
        Some((status, reason)) => ReadingEvent::Failed {
            status: status.as_u16(),
            reason: reason.into_owned(),
        },
    }
}

/// Fails only when nobody listens any more, which ends the work anyway.
async fn tell(events: &mpsc::Sender<ReadingEvent>, event: ReadingEvent) {
    let _ = events.send(event).await;
}
