# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Every request to a provider** is sent by `AiClient` in `server/src/ai/`, from three places: `post` (chat,
  pictures and Gemini's speech), `speak_elevenlabs` and `voices_page`. Each turns any refusal into
  `AiError::Unanswered` with `error_for_status`, so what the provider gave as its reason is lost.
- **What became of a failure** differs by the work: `chat_answers::best_answer` reduces failed models to
  `AllFailed`, `images/generation.rs` stores a reason per job, `voices/speech.rs` answers 502 "Audio generation
  failed", and `voices/mod.rs` answers 503. In between, failures travel as boxed errors.
- **In the browser**, `useDraftCompletion` reads an event stream per card, `usePictureMaking` polls jobs,
  `useAudioMaking` and `useVoicePreview` call the speech route. Failed queries and mutations are reported by
  the caches in `client/src/lib/query-client.ts`.
- **The page frame** is `App.tsx`. A study page is exactly as high as the screen and scrolls below the header;
  `PomodoroAlert` already takes a row of its own there.
- **The table** `provider_billing_issues` is defined in the `db` skill's `schema.sql` and not created yet.

## Goals / Non-Goals

**Goals:** billing trouble is recognized and remembered in one place that no AI work can bypass, and all facts
about a provider (name, texts, link) are in one place, so that more providers (F78) and voice questions (F67)
need no new mechanism.

**Non-Goals:** no push channel to the browser, no retry of refused work, no billing detection for xAI and Google,
no new dependency.

## Decisions

### Server: recognizing billing trouble (`server/src/ai/refusal.rs`)

- **A pure function `is_billing(provider, status, body) -> bool`** decides. It gets the HTTP status and the JSON
  body (`Null` when it is not JSON), and reads the reason from where the provider puts it: `error.code`,
  `error.type`, `error.details.error_code` and `error.message` for OpenAI and Anthropic, `detail.code`,
  `detail.status`, `detail.type` and `detail.message` for ElevenLabs. The first rule that applies wins:
  1. A status other than 4xx is no billing trouble: it is a fault on the provider's side.
  2. 402 is billing trouble.
  3. A code that names billing is billing trouble:
     - OpenAI: `insufficient_quota`, `credit_balance_exhausted`, `billing_hard_limit_reached`,
       `billing_not_active`, `organization_spend_limit_exceeded`, `project_spend_limit_exceeded`,
       `api_key_spend_limit_exceeded`, `organization_usage_limit_exceeded`;
     - Anthropic: `billing_error`, `enforced_spend_limit_reached`;
     - ElevenLabs: `quota_exceeded`, `insufficient_credits`, `payment_required`, `subscription_required`,
       `feature_not_available` ("not available on your current plan").
  4. A code that names throttling is none: `rate_limit_exceeded`, `slow_down`, `concurrent_limit_exceeded`,
     `too_many_concurrent_requests`, `system_busy`. Reason for asking before the wording: such messages can
     advise adding a payment method or a higher plan. Anthropic's `rate_limit_error` is not among them, as it
     is also the type of a reached spend cap.
  5. Otherwise the wording decides, ignoring case, by whole phrases: "credit balance", "no credits", "not
     enough credits", "insufficient credits", "exceeded your current quota", "exceeds your quota", "spend cap",
     "spend limit", "spending limit", "billing limit", "billing hard limit", "specified API usage limits"
     (Anthropic's text for a limit the owner set), and for ElevenLabs also "paid plan", "paid subscription",
     "upgrade your plan" and "upgrade your subscription".
- **Why wording at all**: `server-stack` says to classify errors by kind. That stays the rule for our own errors
  and comes first here, but Anthropic reports a low balance and a reached own limit as a plain
  `invalid_request_error`, and the specs require messages without a code to count. The phrases are kept to this file.
- **`AiError` gets the variant `Billing { provider, source }`**; every other failure stays `Unanswered`. The three
  places share a private `AiClient::accepted(provider, answer)` in place of `error_for_status`: it returns a
  successful answer, or else reads the body within the request's timeout, decides, remembers the trouble and
  returns the error. A body that cannot be read counts as `Null`. For xAI and Google the provider is `None`,
  which is never billing trouble.
- **`AiClient` gets the pool** and remembers the trouble itself. Reason: all work goes through it, also work whose
  failure nobody hears of, such as another model taking over. The trouble is stored before the caller learns of
  the failure, so a page that then asks finds it. When it cannot be stored, that is logged and the refusal is
  still told as billing trouble.
  - *Each caller remembers it, as it logs usage*: rejected, as four callers would repeat it and a new one could forget it.
- **`ai::billing_refusal(&failure) -> Option<BillingProvider>`** finds an `AiError::Billing` in the boxed
  failures of `chat_answers` and `speech.rs`. Reason: these errors are otherwise only logged, so replacing the
  boxes with typed errors would buy nothing else.

### Server: the module `server/src/provider_billing/`

- **`mod.rs`** has `BillingProvider { OpenAi, Anthropic, ElevenLabs }` with its stored value (`OPENAI`,
  `ANTHROPIC`, `ELEVENLABS`), its name, its billing page and `reason()`, the sentence "<name> reported an API
  credit or billing problem. ...", plus the routes. The server owns these facts, as it needs the sentence for
  reasons and the browser only shows them.
- **`store.rs`** has `remember`, `list` and `resolve`:
  - `remember` is one upsert: a new row with the time as `first_detected_at` and `last_detected_at`; for a
    provider that has one, a new `occurrence_id` and `last_detected_at`, keeping `first_detected_at`. One
    statement, so refusals at the same time leave one row.
  - `list` orders by `first_detected_at`, then `provider`.
  - `resolve` deletes the row with the given `occurrence_id`. As each refusal gives a new one, a newer refusal
    is not deleted.

### Server: reasons

- **`AppError::ProviderBilling(BillingProvider)`** answers **402** with the provider's `reason()`. `report` then
  returns its message as a `Cow`. Reason for a status of its own: the browser recognizes the case without
  comparing texts, and no other route answers 402.
- **`AppError::from(AiError)`** gives `ProviderBilling` or, as before, `Unavailable`. The three voice handlers use it.
- **`AllFailed` gets `billing: Option<BillingProvider>`**, the first in the order of the models. `ask` in
  `cards/completion/mod.rs` turns it into `ProviderBilling`, whose message becomes the `reason` of the `failed`
  event. `translate_word` waits for all languages as before and, of several failures, returns a billing one first.
- **Pictures**: `make_pictures` and `make_picture` store the provider's `reason()` as the job's `error`. The
  answer about a failed job gets `billing: bool`, true when its `error` is the `reason()` of a provider. Reason:
  the browser has to prefer that failure among a click's, and the table has no column for the cause.
- **`speech.rs`** answers `ProviderBilling` in place of `BadGateway` for a billing refusal.

### API

| Route | Allowed | Answer |
| --- | --- | --- |
| `GET /api/provider-billing-issues` | `readDecks` or `createDeck` | 200, see below |
| `DELETE /api/provider-billing-issues/{occurrenceId}` | `createDeck` | 200 with the same body, what is left |

```json
{
  "canResolve": true,
  "issues": [{
    "occurrenceId": "0b9c...", "provider": "OpenAI",
    "reason": "OpenAI reported an API credit or billing problem. Review credits, ...",
    "billingUrl": "https://platform.openai.com/settings/organization/billing/",
    "lastDetectedAt": "2026-03-05T13:30:00Z"
  }]
}
```

- **`canResolve`** says whether the token has `createDeck`. The browser has no other source for roles.
- **`DELETE` answers what is left**, also when the occurrence is already gone or replaced. The page can then show the
  outcome at once: nothing, or the newer time, without the alert vanishing and coming back.
- An `occurrenceId` that is no UUID is 400, a missing role 403.
- **`auth.rs`** gets the extractor `DeckAccess { may_create }` for "either role", which shares the checks of token
  and scope with `require_role`.
- `POST /api/voices/{id}/speech`, `GET` and `POST /api/voices` and `GET /api/voices/offered` can now answer 402.

### Data model

`provider_billing_issues` exactly as in the `db` skill's `schema.sql`, in the migration
`create_provider_billing_issues` with `CREATE TABLE IF NOT EXISTS`; `schema.rs` is regenerated. No other table changes.

### Client: the module `client/src/provider-billing/`

- **`api.ts`**:
  - `useBillingIssues` is one query with `refetchInterval` 10 seconds. TanStack Query's defaults do the rest: no
    polling while the page is hidden, and a check on return and when online again. 10 rather than 15 seconds
    leaves time for the answer. A push channel is rejected: more machinery for a rare event.
  - `checkFailed` is true when the last check failed, also while the next one is under way: without data the
    query goes back to pending then, so it is `isError || (isPending && errorUpdateCount > 0)`.
  - `useResolveBilling` calls `DELETE`, cancels a check under way, whose answer may be outdated, and puts the
    answer in the cache.
  - `refreshBillingIssues(queryClient)` checks now, and `isBillingRefusal(error)` is true for an `ApiError` with status 402.
- **`BillingAlerts.tsx`** renders the alerts and the line about a failed check:
  - An alert is a `role="alert"` labelled by its `h2`. Its key is the provider, so a renewed time keeps focus and
    the state of its button. Each alert has its own mutation, which gives the disabled button and "Could not mark
    this issue resolved. Please try again.". The error notification comes from the mutation cache.
  - The link is an `<a target="_blank" rel="noreferrer">` styled with `buttonVariants`.
  - The time uses `Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "medium" })`, as on the API Tokens page.
  - "Could not check AI billing status." is in a `role="status"` that is always there, so that its text is
    announced; "Retry billing status" stands beside it.
  - Colours are `bg-destructive-soft` and `text-destructive-soft-foreground`, as for `PomodoroAlert`. Texts and
    controls wrap, so they fit a phone.
- **`App.tsx`** renders it between the header and `main`. On a study page it is at most `25dvh` high and scrolls
  inside itself, so the card and the controls keep the rest of the screen whatever the number of alerts, and each
  link and button can be scrolled to. On other pages it has its full height and scrolls with the page.

### Client: at once after AI work

- **Requests that fail with 402** (speech, voices): the `onError` of both caches in `query-client.ts` also calls
  `refreshBillingIssues`. This covers the preview, audio for cards, the Voices page and adding a voice.
- **Work that is told otherwise**: `useDraftCompletion` calls it after each card, however it ended, as another model
  may have taken over or a picture be missing. `usePictureMaking` calls it when a further job is `billing`.
- *Checking after every mutation*: rejected, as each grade would cost a request.

### Client: the reason of several failures

- **Pictures**: of a click's failed jobs, one with `billing` is reported first.
- **Preview**: `soundsOf` waits for all texts and then throws a billing refusal first. A failure is so told once all texts
  are settled, as otherwise an ordinary failure could hide the billing one.
- **Audio for cards**: `unreadable` in `useAudioMaking` becomes a map from the card to its reason: "Audio
  generation failed", which a billing refusal of another text of the card replaces. `finish` reads it once no text is being read.
- **Starting to make audio** needs no change: any failure to load the voices gives "Failed to fetch voice
  configurations", and the query cache refreshes the alerts.

### Test pod and test helpers

- **`mock-ai` refuses in the providers' own shapes**: the control field `refusals` maps a name to `{ status, body }`
  or `"no answer"`, which closes the connection. The name is a model, a voice, a text to read or `voices` for
  ElevenLabs' list, as in holding back. A name without an entry behaves as before.
- **`test/ai.ts`** gets `refuseWork(name, refusal)` and `acceptWork(name)`. The new `test/provider-billing.ts` has the refusals
  by provider (statuses and bodies as the providers document them, with the messages of the scenarios) and the
  locators of the alerts.
- **`test/db.ts`** gets `createBillingIssue({ provider, occurrenceId?, first?, last })`, `billingIssues()` and
  `setBillingTimes(provider, { first, last })`. The last one moves a real refusal to a scenario's time, as the
  server's clock cannot be set.
- **`test/mock-oidc.json` and `auth.ts`** get a client that may create decks but not read them.
- Failures of our own routes are arranged with `page.route`, as elsewhere. Waiting 15 seconds uses `page.clock`;
  "at once" and "without waiting" use a paused clock, under which no polling happens.

## Scenario coverage

Files are in `test/tests/`: `billing` is the new `provider-billing-alerts.ui.test.ts`, `billing-api` the new
`provider-billing-alerts.api.test.ts`, `drafts` is `draft-completion.ui.test.ts`, `images` is
`card-images.ui.test.ts`, `audio` is `card-audio.ui.test.ts`, `preview` is `voice-preview.ui.test.ts`. All are `ui`
tests but the one in `billing-api`, whose request no page of such a learner needs.

`provider-billing-alerts`:

| Scenario | Test |
| --- | --- |
| Reasons that count | `billing` "a refusal raises one alert: <provider>, <reason>", one test for each of the eight refusals |
| The list of voices is refused | `billing` "refusing the list of voices raises the alert" |
| Temporary rate limiting is no billing trouble | `billing` "temporary rate limiting raises no alert" |
| Other failures | `billing` "other failures of <provider> raise no alert", one test per provider with the six failures in turn |
| What the alert says | `billing` "tells what is wrong and when it was last reported" |
| Every provider has its own link | `billing` "links to the billing page of every provider" |
| A failed picture raises an alert that stays | `billing` "an alert stays until it is resolved: <work>", for describing and for drawing |
| A later success does not hide the alert | `billing` "a later success does not hide the alert" |
| Another model takes over | `billing` "raises the alert when another model takes over" |
| A card is completed without its picture | `billing` "raises the alert when a card is completed without its picture" |
| Repeated trouble renews the alert | `billing` "repeated trouble renews the alert in its place" |
| Providers are resolved independently | `billing` "providers are resolved independently" |
| Trouble noticed in another window | `billing` "all open windows notice new and resolved trouble" |
| Returning to the page | `billing` "returning to the page shows new trouble at once" |
| Resolving an older occurrence keeps a newer one | `billing` "resolving an older occurrence keeps a newer one" |
| Already resolved in another window | `billing` "trouble already resolved in another window is no failure" |
| Resolving fails and is tried again | `billing` "a failed resolving can be tried again" |
| Checking fails and is tried again | `billing` "a failed check can be tried again" |
| Alerts stay while checking fails | `billing` "alerts stay while checking fails" |
| The scene for a picture is refused | `images` "names billing as the reason when the scene is refused" |
| The voices are refused for billing reasons | `audio` "makes nothing when the voices are refused for billing reasons" |
| Alerts on a phone-sized screen | `billing` "alerts fit a phone screen" |
| Studying with alerts on a phone-sized screen | `billing` "studying with alerts fits a phone screen" |
| A learner who may only read decks | `billing` "a learner who may only read decks cannot resolve"; the request is sent from the page |
| A learner without permission | `billing-api` "refuses learners who may neither read nor create decks" |

`draft-completion`, `card-images` and `card-audio`, new scenarios:

| Scenario | Test |
| --- | --- |
| The only model is refused for billing reasons | `drafts` "names billing as the reason when the only model is refused" |
| One of several failed models is refused for billing reasons | `drafts` "names billing as the reason when one of several failed models was refused for it" |
| A picture is refused for billing reasons | `images` "names billing as the reason when one of the pictures is refused for it" |
| A preview is refused for billing reasons | `preview` "names billing as the reason of a refused preview" |
| Audio is refused for billing reasons | `audio` "names billing as the reason of a card's failure" |

Their scenarios that exist already keep their tests unchanged:

| Scenario | Test |
| --- | --- |
| No primary model | `drafts` "a card fails without a primary model for Translation" |
| No primary model for Classification | `drafts` "a word fails without a primary model for Classification" |
| Every model fails | `drafts` "a card fails when every model fails"; in `card-images`: `images` "reports once when every picture fails" |
| One of two models fails | `images` "keeps the picture of the model that did not fail" |
| The provider refuses | `preview` "reports that <provider> refused a text" |
| A model that is not offered | `preview` "a model that is not offered fails without asking a provider" |
| One card fails and is tried again | `audio` "a card that failed can be tried again" |
| A failed card keeps the audio it had | `audio` "a failed card keeps the audio it had" |
| Cards that fail outside the voices | `audio` "tells why cards could not be saved" |

Beyond the scenarios:

- Unit tests (`cargo test`) in `ai/refusal.rs`, table-driven: each code, each wording, 402 without a body, a body
  that is not JSON, a throttling message that advises a payment method or a higher plan, and 5xx with a billing message.
- `drafts` "names billing when another language failed for an ordinary reason", and `preview` and `audio` with an
  ordinary failure of one text before the billing refusal of another: the mix of causes that "among the causes" asks for.
- `billing-api` "a learner who may only create decks sees and resolves trouble", for the "or" in the permission rule.

## Risks / Trade-offs

- [A provider words a refusal in a new way, so no alert appears] → the work still fails with its usual reason. Codes
  are checked first, and a phrase is one line in `refusal.rs`.
- [Every visible page asks every 10 seconds, which also adds lines to the server's log] → one small query for a
  personal app, and none while the page is hidden.
- [While checking fails, a notification appears every 10 seconds] → required by the specs ("for each failed check").
- [Tests that let all requests fail, freeze the database or give a learner no role can see further
  notifications] → checkbox 1.1 runs the whole suite and updates what such a test expects, without weakening it.
  "a source list that could not be read is reported, not shown as empty" in `sources.ui.test.ts` counts one
  notification per request of the page, so it expects one more.
- [Alerts take up to a quarter of the study page, so less of a card shows without scrolling] → they are there only until resolved.

## Open questions

- **A page or the server closed while the list of voices is refused**: the trouble may not be remembered. The next
  refusal brings it. All other work runs in tasks that outlast the page.
- **When trouble "began" after an older occurrence was resolved**: the row stays as it is, so the alert keeps its place.
- **OpenAI's own monthly usage limit** (`organization_usage_limit_exceeded`): counts, as it limits what the account may spend.
- **Which provider is named when several refused**: the first in the order of the models or, for texts and
  pictures, the first found.
- **Loading or adding voices refused for billing reasons**: the notification on the Voices page gives the billing
  message, as "Billing trouble as the reason" covers it.
- **A learner without any role**: gets the line about the failed check and its notifications like any other failure,
  as every page already fails for them.
- **Alerts before a study session starts**: limited in height as while studying, so the page does not jump when it does.
