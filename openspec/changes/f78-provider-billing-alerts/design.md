# Design

## Context

See `proposal.md` for the motivation and `specs/` for the requirements. What the change builds on:

- **Every answer of a provider** passes `AiClient::accepted` in `server/src/ai/mod.rs`. It asks
  `refusal::is_billing` whether a refusal is about billing, remembers the trouble and returns `AiError::Billing`
  with the provider. For xAI and Google, `billing_provider` gives `None`, so their refusals are never asked about.
  Gemini's speech goes through the same `post` as its chat answers.
- **All facts about a provider** (stored value, name, billing page, reason) are in `BillingProvider` in
  `server/src/provider_billing/mod.rs`.
- **Everything after that is independent of the provider**: `AllFailed.billing`, `AppError::ProviderBilling` (402),
  the `billing` flag of a failed picture, the reading events, and in the browser `BillingAlerts`, which shows the
  name, reason and link that the server sends.
- **The test pod's `mock-ai`** can already refuse any chat model or voice with any status and body (`refuseWork`).

## Goals / Non-Goals

**Goals:** xAI and Google Gemini use the existing path, and the type system no longer allows a provider whose
billing refusals are ignored.

**Non-Goals:** no change to the alerts' look, texts, routes or permissions; no retry after a temporary limit; no
new dependency.

## Decisions

### Server: every provider has billing alerts

- **`BillingProvider` gets `Xai` and `Google`**, stored as `XAI` and `GOOGLE`, named "xAI" and "Google Gemini", with
  the billing pages of the specs. Reason: alert, reason and link follow from it without further code. One value for
  Google gives chat and audio one shared alert.
- **`billing_provider(Provider)` becomes `impl From<Provider> for BillingProvider`, and `accepted` takes a
  `BillingProvider` instead of an `Option`** once both are there (2.1). Reason: with every provider covered, the
  `None` case is dead code.
  - *Replacing `BillingProvider` by the chat models' `Provider`*: rejected, as ElevenLabs has no chat models.

### Server: recognizing the refusals (`server/src/ai/refusal.rs`)

The order of the rules stays: only 4xx, then 402, then a code that names billing, then a code that names
throttling, then the wording. What is new:

- **Where the reason is.** `reason` returns the codes as a `Vec`, as Google can give several.

  | Provider | Codes | Message |
  | --- | --- | --- |
  | xAI | `code` | `error` when it is a text, else `error.message` |
  | Google | `error.status` and the `reason` of each of `error.details` | `error.message` |

  xAI does not document its error body. Its answers are reported as `{"code": "...", "error": "..."}`; the nested
  form is that of the OpenAI-compatible APIs, and reading it too costs one expression.
- **xAI** has no billing codes: it reports missing credits under the code of any missing permission. Its own
  phrases are "have any credits", "exhausted your credits", "used all available credits" and "run out of credits".
  The shared "spending limit" covers the rest. The first one leaves out "doesn't", so the kind of apostrophe does not matter.
- **Google** has the billing code `BILLING_DISABLED`. Its own phrases are:
  - billing not active: "billing is disabled", "billing is not enabled", "enable billing", "billing account is
    disabled", "billing account is closed", "billing account is suspended", "billing account is not active";
  - a paid plan: "paid plan is required", "requires a paid plan";
  - its words for credits and limits: "credits are depleted", "spending cap".
- **A used-up quota.** "exceeded your current quota" and "exceeds your quota" move from `BILLING_PHRASES` to
  `QUOTA_PHRASES`, which count for every provider but Google. Reason: Google words its temporary limits like this.
- **`RESOURCE_EXHAUSTED` is neither a billing nor a throttling code.** Google uses it for temporary limits, for
  spent credits and for a reached spending cap, so the status 402 or the wording has to decide.
- **`RATE_LIMIT_EXCEEDED`**, Google's reason for too many requests, joins `THROTTLING_CODES`. Reason: such a message
  may advise enabling billing for higher limits.

### API, data model, client

- **API**: no new route or field. `GET /api/provider-billing-issues` can now name "xAI" and "Google Gemini", and
  routes that already answer 402 for a billing refusal do so for these two as well.
- **Data model**: no migration. `provider_billing_issues.provider` is a `varchar(32)` without a check, as in the
  `db` skill's `schema.sql`.
- **Client**: no change. It compares no provider names, and checks the alerts at once on a 402, after each completed
  draft and when a picture was refused for billing reasons.

### Test helpers

- **`test/provider-billing.ts`**: `BillingProvider` gets "xAI" and "Google Gemini"; `xaiRefusal` and
  `geminiRefusal` build refusals in the providers' shapes; `billingRefusals` and `otherFailures` get entries for both.
  The existing tests that loop over these two then cover the new providers.
- **`test/db.ts`**: `BillingIssueRow["provider"]` gets `XAI` and `GOOGLE`.
- **`mock-ai`** needs no change.

## Scenario coverage

All tests are `ui` tests in `test/tests/provider-billing-alerts.ui.test.ts`. A title with `<...>` is one test for each value.

| Scenario | Test |
| --- | --- |
| Chat models of each provider | new: "names the provider whose chat model was refused: <provider>", for Anthropic, xAI and Google Gemini |
| Voices of each provider | new: "names the provider whose voice was refused: <provider>, <reason>", for Kore, and Test Voice DE with `quota_exceeded` and with payment required |
| Previewing a Gemini voice | new: "names Google Gemini when its voice refuses a preview" |
| The scene for a picture is refused by another provider | new: "raises the alert of the provider that refused the scene: <provider>", for xAI and Google Gemini |
| Only the provider with billing trouble is named | new: "names only the provider with billing trouble" |
| Chat and audio of Google share one alert | new: "chat and audio of Google share one alert" |
| Reasons of Google Gemini that count | "a refusal raises one alert: Google Gemini, <reason>", for the ten refusals |
| A used-up quota for translating | new: "a used-up quota of Google Gemini raises no alert: translating" |
| A used-up quota for reading aloud | new: "a used-up quota of Google Gemini raises no alert: reading aloud" |
| Reasons that count | existing: "a refusal raises one alert: <provider>, <reason>", for the eight refusals |
| The list of voices is refused | existing: "refusing the list of voices raises the alert" |
| Reasons of xAI that count | "a refusal raises one alert: xAI, <reason>", for the five refusals |
| Temporary rate limiting is no billing trouble | existing: "temporary rate limiting raises no alert" |
| Other failures | "other failures of <provider> raise no alert", existing for three providers, now also for xAI and Google Gemini |
| Every provider has its own link | "links to the billing page of every provider", extended to all five |

How the less obvious ones are arranged:

- **Chat and audio of Google share one alert**: a draft is translated and Kore is previewed on the Voices page, both
  refused. After each refusal `setBillingTimes` moves its time to that of the scenario, as in "repeated trouble renews
  the alert in its place", because the server's clock cannot be set. A new `occurrenceId` shows that the second
  refusal was remembered, and `billingIssues()` that there is one row.
- **Without a reload** (preview, scene): `stopRegularChecks` and `expectAlertAtOnce`, so that a regular check cannot
  be what shows the alert.
- **No alert after a used-up quota**: also `billingIssues()` is empty, so the test does not depend on when the page checks.

Unit tests (`cargo test`) in `ai/refusal.rs`, table-driven as the existing ones:

- each code and phrase of xAI and Google, and that Google's phrases do not count for OpenAI;
- both shapes of xAI's body, and Google's reason in the second of several `details`;
- Google's used-up quota with `RESOURCE_EXHAUSTED` does not count, but does with 402, and `RESOURCE_EXHAUSTED` with a
  spending cap or depleted credits counts;
- `RATE_LIMIT_EXCEEDED` with the advice to enable billing does not count;
- both providers in the tests for 402, other refusals and 5xx; the two quota phrases are tested for all but Google.

## Risks / Trade-offs

- [xAI or Google words a refusal in a way not listed, so no alert appears] → the work still fails with its usual
  reason, and a phrase is one line in `refusal.rs`.
- [Google advises enabling billing in the message of a temporary limit without the reason `RATE_LIMIT_EXCEEDED`] → an
  alert appears that the learner can resolve. The specs want billing that is not enabled to count, and the message
  tells no more.
- [30 more tests through the page make the suite longer] → each is a short test, and CI splits
  the suite over 8 shards. The specs name each of them.

## Open questions

What the specs leave open, and the choice made:

- **Google's spending limit per ten minutes**: Google documents it as a temporary limit answered with 429. It counts
  as being asked to slow down, so "spend rate limit" is not a phrase. A monthly "spending cap" counts.
- **Google's 403 for an unpaid balance**: its wording is not documented. It counts only when it uses one of the phrases above.
- **A plain "paid plan" in a message of Google**: counts only when the plan is required, not when it is merely recommended.
- **Both xAI and Google Gemini refuse the same work**: the first in the order of the models is named, as for the other providers.
