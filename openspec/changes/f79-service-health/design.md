# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **`server/src/health.rs`** has the only health route, `GET /healthz`, outside `/api` and without sign-in. It runs
  `SELECT 1`, so today "alive" depends on the database. `--healthcheck` in `main.rs`, the test pod's
  `livenessProbe` and `pod_up.sh` ask it, and in production the chart asks it for liveness, readiness and startup.
- **`AiClient::voices()`** in `server/src/ai/voice.rs` loads every page of the account's voices, each within 10
  seconds. It logs no AI call: callers log theirs. A billing refusal is remembered in `AiClient::accepted`, for
  every caller.
- **The test pod's `mock-ai`** lists the voices, refuses them (`refuseWork("voices", ...)`, `failVoices()`) and has
  none after a reset, which is a successful answer. It cannot answer late, and does not record these requests.
- **`test/pod.ts`** can pause and restart containers, and knows the server's own address, `pod.serverUrl`.

## Goals / Non-Goals

**Goals:** two answers for the platform, one background check, and the existing path for billing trouble.

**Non-Goals:** no screen, table, migration, dependency or setting; no checks of other providers; no change to how
learners load the voices.

## Decisions

### API

Both routes are on the server itself, next to `/internal`, not under `/api`. The gateway only forwards `/api`, so
they need no sign-in and are not reachable from the internet.

| Route | Answer |
| --- | --- |
| `GET /healthz` | alive: always `200` without a body |
| `GET /readyz` | ready: `200`, not ready: `503`, both with the JSON below |

```json
{ "voices": "failed", "data": "working" }
```

- `voices`: `working`, `failed` (the latest check failed), `unchecked` (no check has ended yet) or `outdated` (the
  latest result is too old).
- `data`: `working` or `unreachable`.
- **`/healthz` stays the address for "alive"** and loses its query. Reason: the probes that may restart the
  service already ask it. It still means that the migrations have run, as the server binds only after them.
- **`/readyz` for "ready"**. Reason: it is the name the platform's chart suggests for readiness with dependencies.
- **The `503` has the report as its body, not `{"error": ...}`.** Reason: it is the regular answer to the question,
  not a failed request. It holds only these fixed words, so nothing of the provider's answer can leak.

### Server: `health/`

`health.rs` becomes `health/mod.rs` (routes, both handlers, the report) and `health/voice_checks.rs` (the check).

- **`VoiceChecks`** hides the background task. `VoiceChecks::start(ai: AiClient) -> Self` spawns it, and `status()`
  gives a `VoicesStatus`, the enum of the four words. It wraps a `tokio::sync::watch::Receiver<Option<Check>>`,
  where `Check` is when it ended (`tokio::time::Instant`) and whether it succeeded. Reason: one writer, many
  readers, only the latest value counts, and handlers cannot write or trigger anything.
- **The task** loops: check, publish the result, sleep 15 seconds. Reason: "15 seconds after each check has ended",
  and checks can never overlap.
- **A check** is `tokio::time::timeout(3 s, ai.voices())`; an error and a timeout both count as failed. Reason: it
  limits the complete list, all pages together, and leaves the learner's limit in `ai/voice.rs` alone. It also
  covers remembering billing trouble, so a database that hangs cannot stop the checks.
- **The rule is a pure function** `status(latest: Option<Check>, now: Instant) -> VoicesStatus`: none is
  `unchecked`, older than 45 seconds is `outdated` whatever its result, else `working` or `failed`.
- **The database** is asked at each request: take a pooled connection and run `SELECT 1`, together within 2
  seconds. The handler takes `State<DbPool>`, not `DbConn`. Reason: a missing connection has to become `unreachable`
  in the report, where `DbConn` would reject the request, and a paused database accepts queries without answering.
- **Logging**: a failed check is a `warn` with the error, at most four a minute. `AiError` has no key and no text of
  the provider's answer.
- **Startup**: `serve()` in `main.rs` starts `VoiceChecks` when it builds `AppState`, which gets the field
  `voice_checks`. It does not wait for the first check. Reason: the service has to be alive while ElevenLabs is
  down. The task ends with the process and needs no shutdown of its own.

### Data model

None. The latest check lives in memory: it is worthless after a restart. Billing trouble goes to the existing
`provider_billing_issues`.

### Screens

None. The existing billing alert shows trouble that a check meets.

### Deployment

- **`scripts/deploy.sh` sets `health.readinessPath=/readyz`** for the server's chart; `health.livenessPath` keeps its
  default `/healthz`. Both values exist in the pinned `rust-app` 8.0.0. `AGENTS.md` notes it next to the other
  deviations from the `delivery` skill, which describes `/healthz` for both.
- **Test pod**: no change. `--healthcheck` keeps asking `/healthz`, so `pod_up.sh` and `restart()` wait for "alive",
  and tests that pause the database can no longer make Podman restart the server.

### Test pod and helpers

- **`mock_ai/server.mjs`**: `POST /control` takes `voicesDelay` in seconds, by which the list of voices is answered
  late, and `GET /voice-lists` gives the times at which a list was begun (requests without a page token, refused ones
  too). Both are cleared by a reset. Reason: the first arranges slow and unfinished checks, the second shows when
  checks happened. It keeps unused connections open for 120 seconds, longer than the server does (90 seconds) and than
  a test pauses it. Reason: a resumed server would send its first check on a connection closed meanwhile, and fail.
- **`test/ai.ts`**: `delayVoices(seconds)` and `voiceLists()`.
- **`test/pod.ts`**: `startedAt(container)` from `podman inspect`, for "without having been restarted"; and `restart`
  gets its first half as `restartNow(container)`, which does not wait for health. The comment on `serverUrl` also
  names the health routes, as does the `testing` skill's line on `pod.serverUrl`.
- **`test/health.ts`** (new): `isAlive()`, `readiness()` (status and report, or `undefined` while nothing answers),
  and `expectReady()` / `expectNotReady(report)`, which poll for at most 30 seconds.
- **`test/provider-billing.ts`**: exports the refusals "Provider unavailable" (503) and "Incorrect key provided for
  account 4711" (401) in ElevenLabs' shape.

## Scenario coverage

`api` tests are in `test/tests/service-health.api.test.ts`, as no page shows these answers. `ui` tests are in
`test/tests/service-health.ui.test.ts`. Tests that wait for checks set their own timeout.

| Scenario | Test |
| --- | --- |
| Everything works | api: "is alive and ready when everything works" |
| The remembered data cannot be reached | api: "is not ready while the data cannot be reached, and recovers" |
| The voice provider fails and recovers | api: "is not ready while the voices fail, and recovers" |
| The voices take too long | api: "is not ready while the voices take 5 seconds" |
| The key is refused | api: "is not ready when the key is refused" |
| An account without voices | api: "is ready with an account without voices" |
| Not ready before the first check has ended | api: "is not ready before the first check has ended" |
| Started while the voice provider is down | api: "starts while the voices fail, and recovers" |
| A result that is too old | api: "does not count a result older than 45 seconds"; unit: the edges of `status` |
| The platform asks often | api: "asking often triggers no checks" |
| Alive without the remembered data | api: "is alive while the data cannot be reached" |
| Alive during a long outage of the voice provider | api: "stays alive during a minute of failing voices" |
| Only the voices are the cause | api: "names the voices as the only cause" |
| Only the remembered data is the cause | api: "names the data as the only cause" |
| Asking without signing in | api: "answers without sign-in and tells nothing of the provider's answer" |
| Using the app while the voices cannot be loaded | ui: "the Sources page works while the service is not ready" |
| Checks are not AI calls | ui: "checks of the voices are no AI calls" |
| A check meets billing trouble | ui: "a check refused for billing reasons raises the alert until it is resolved" |
| Resolved while the trouble lasts | ui: "the alert comes back while checks are refused" |
| Other failures raise no alert | ui: "a check that fails for another reason raises no alert" |

How the less obvious ones are arranged:

- **The data cannot be reached**: `whilePaused("db", ...)`.
- **Without having been restarted**: `startedAt("server")` is the same before and after.
- **Not ready before the first check has ended**: `delayVoices(2)`, then `restartNow("server")`. The first answer the
  test gets says `unchecked`; about two seconds later the service is ready.
- **A result that is too old**: checks always end, so the server has to stand still. Each of the two questions gets a
  successful check of its own (time from `voiceLists()`). Right after it, the test sets `delayVoices(2.9)`, just within
  the check's limit, and pauses the server. The check that is due on resuming then ends 2.9 seconds later, so until
  then the old result counts. Resumed at second 42, the server is asked at 44 (`working`); resumed at second 45, it is
  asked at 46 (`outdated`). Both leave room for a slow resume. When the next check succeeds, the service is ready. The
  unit test pins exactly 45 seconds and just above it, for a success and a failure, and no check at all.
- **After the next check**: the tests wait until `voiceLists()` has grown, or for a refusal until `billingIssues()`
  has the new one.

**Existing test**: "refusing the list of voices raises the alert" in `provider-billing-alerts.ui.test.ts` refuses the
voices before it opens a page without alerts. A check could now raise the alert first, so the refusal moves after
`stopRegularChecks`. Its assertions stay.

## Risks / Trade-offs

- [The chart's startup probe also uses `readinessPath` and gives up after about 60 seconds, so Kubernetes restarts
  a server that starts during a longer outage of ElevenLabs] → Such a server gets no requests either way, but the
  growing pause between restarts can delay its recovery. Keeping `/healthz` for readiness would hide the voice
  provider from the platform altogether, which is worse. The real fix is a startup path of its own in the chart,
  which is outside this repository; the owner should add it before deployment is switched on.
- [`helm upgrade --wait` fails while ElevenLabs is down] → Intended: a new version that is not ready does not replace
  the running one.
- [The database takes so long to remember billing trouble that the check's 3 seconds run out] → That check counts as
  failed, and the next one raises the alert.
- [A check refused just before a test's reset could store its billing trouble right after it] → The window is a few
  milliseconds, as the reset clears the mock before the tables.
- [The new tests take several minutes, as checks are 15 seconds apart] → Shorter times only for tests would be a
  setting that production does not need. CI runs the suite in 8 shards with a limit of 60 minutes each.

## Open questions

- **How fast must unreachable data be noticed?** The specs give no limit. Chosen: 2 seconds per question.
- **A failed result that is also too old**: the specs name both causes. Chosen: `outdated`, as an old result no longer
  counts.
- **A result that is exactly 45 seconds old** still counts ("at most 45 seconds").
- **"Nobody signed in" and the gateway**: the specs do not say whether the internet may ask. Chosen: only the cluster,
  as the platform is the only one that asks.
