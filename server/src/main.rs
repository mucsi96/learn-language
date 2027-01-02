use std::io::{BufRead, BufReader, IsTerminal, Write};
use std::net::TcpStream;
use std::process::ExitCode;
use std::time::Duration;

use learn_language_server::{
    AppState, ai::AiClient, api_tokens::TokenCipher, app, auth::Auth, config::Config, db,
    delete_expired_photos, delete_expired_words, health::VoiceChecks, remove_unused_documents,
    remove_unused_pictures, stories, stories::StoryStorage, usage_limits::Turns,
};
use tokio::net::TcpListener;
use tokio::signal::unix::{SignalKind, signal};
use tower_http::trace::{DefaultMakeSpan, DefaultOnResponse, TraceLayer};
use tracing::Level;

#[tokio::main]
async fn main() -> ExitCode {
    // Handled first: the image smoke test runs it without a database.
    if std::env::args().nth(1).as_deref() == Some("--version") {
        println!("{} {}", env!("CARGO_PKG_NAME"), env!("CARGO_PKG_VERSION"));
        return ExitCode::SUCCESS;
    }
    // The container probe: the distroless image has no shell or curl.
    if std::env::args().nth(1).as_deref() == Some("--healthcheck") {
        return match healthcheck() {
            Ok(()) => ExitCode::SUCCESS,
            Err(error) => {
                eprintln!("unhealthy: {error}");
                ExitCode::FAILURE
            }
        };
    }

    // Colors only on a terminal, so container logs stay plain text.
    tracing_subscriber::fmt()
        .with_ansi(std::io::stdout().is_terminal())
        .init();

    match serve().await {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            tracing::error!(%error, "server stopped");
            ExitCode::FAILURE
        }
    }
}

/// Asks the running server's `/healthz` and succeeds only on `200`.
fn healthcheck() -> std::io::Result<()> {
    let timeout = Some(Duration::from_secs(5));
    let mut stream = TcpStream::connect(("127.0.0.1", 8080))?;
    stream.set_read_timeout(timeout)?;
    stream.set_write_timeout(timeout)?;
    stream.write_all(b"GET /healthz HTTP/1.0\r\nHost: localhost\r\n\r\n")?;
    let mut status_line = String::new();
    BufReader::new(stream).read_line(&mut status_line)?;
    match status_line.split_whitespace().nth(1) {
        Some("200") => Ok(()),
        _ => Err(std::io::Error::other(status_line.trim().to_owned())),
    }
}

async fn serve() -> Result<(), Box<dyn std::error::Error>> {
    let config = Config::load().await?;
    let pool = db::connect(&config.database_url).await?;
    // Before binding, so /healthz only answers once the migrations have run.
    db::migrate(&pool).await?;
    // Before binding, too, so no request changes cards, makes pictures or uploads
    // documents meanwhile. Leftovers do no harm, so a failure waits for the next start.
    if let Err(error) = remove_unused_pictures(&pool).await {
        tracing::error!(%error, "cannot remove unused pictures");
    }
    if let Err(error) = remove_unused_documents(&pool).await {
        tracing::error!(%error, "cannot remove unused documents");
    }

    tokio::spawn(delete_expired_photos(pool.clone()));
    tokio::spawn(delete_expired_words(pool.clone()));

    let ai = AiClient::new(config.ai, pool.clone())?;
    let state = AppState {
        voice_checks: VoiceChecks::start(ai.clone()),
        ai,
        pool,
        auth: Auth::connect(&config.oidc_issuer, &config.api_client_id).await?,
        token_cipher: TokenCipher::new(&config.token_encryption_key),
        turns: Turns::new(config.rate_limit_minute),
        running_jobs: Default::default(),
        story_storage: StoryStorage::new(config.story_storage)?,
    };
    // Only now that the server can serve: one that fails to start would claim stories in vain.
    tokio::spawn(stories::finish_interrupted(
        state.ai.clone(),
        state.pool.clone(),
        state.story_storage.clone(),
        config.story_check_pause,
    ));
    tokio::spawn(stories::renew_outdated(
        state.ai.clone(),
        state.pool.clone(),
        state.story_storage.clone(),
        config.story_check_pause,
    ));
    let app = app(state).layer(
        TraceLayer::new_for_http()
            .make_span_with(DefaultMakeSpan::new().level(Level::INFO))
            .on_response(DefaultOnResponse::new().level(Level::INFO)),
    );
    let listener = TcpListener::bind(("0.0.0.0", 8080)).await?;
    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await?;
    Ok(())
}

/// Kubernetes sends SIGTERM before stopping the pod. The server then stops
/// accepting connections and finishes the requests in flight.
async fn shutdown_signal() {
    let terminate = async {
        match signal(SignalKind::terminate()) {
            Ok(mut stream) => {
                stream.recv().await;
            }
            Err(error) => {
                tracing::error!(%error, "cannot listen for SIGTERM");
                std::future::pending::<()>().await;
            }
        }
    };
    tokio::select! {
        _ = terminate => {},
        _ = tokio::signal::ctrl_c() => {},
    }
}
