# Design

## Context

See proposal.md (Why) and `specs/app-shell/spec.md` for the behavior. The walking skeleton already
has a header (`client/src/App.tsx`) with the "Learn language" link, a `ProfileMenu` that loads
`/oauth2/userinfo` and computes the legacy initials, a `HomePage` with the welcome heading, the
static `<title>Learn language</title>` in `client/index.html`, and a smoke test
`test/tests/app-shell.ui.test.ts`. It has no telemetry, no `/api/environment` and a
"Page not found" page that the legacy app does not have.

## Legacy reference

| Behavior | Legacy source |
| --- | --- |
| Header: `<a mat-button href="/">Learn language</a>`, source-selector outlet, `<app-header>` | `client/src/app/app.component.html` |
| Profile button `aria-label="Profile menu"` showing `profile()?.initials`; menu with a `<span class="profile-name">` (not a menu item) followed by links Sources, Review cards, Settings, Model usage; Pomodoro controls on study routes | `client/src/app/header/header.component.html`, `.ts`, `.css` |
| Name = `(additionalClaims.name ?? preferredUsername ?? email).trim()`; empty name → no profile; initials = first char of each `/\s+/` part, joined, upper-cased | `client/src/app/user-profile.service.ts` |
| `GET /oauth2/userinfo` is answered by the gateway (in tests by a Playwright route returning `{email:"test-user@example.com", additionalClaims:{name:"Test User"}}`) | `test/fixtures.ts` |
| Title: `"<route title> \| Learn language"` or `"Learn language"`; `index.html` `<title>Learn language</title>` | `client/src/app/utils/app-title.strategy.ts`, `client/src/index.html` |
| Home: `<h1>Welcome to Learn Language</h1><p>Select a source to start learning:</p>` then source tiles (behind a "Loading study overview" loader) | `client/src/app/home/home.component.html` |
| Faro: `initializeFaro({ url: new URL('/_telemetry/collect', location.origin).href, app: { name: 'learn-language-client', version: '1.0.0' }, consoleInstrumentation: { disabledLevels: [] } })`, called first in `main.ts`, before `/api/environment` is fetched; transport sends tracked; `[faro] flush on pagehide` / `[faro] flush on visibilitychange` info logs pushed on page hide; `flushFaro()` exported | `client/src/app/utils/faro.ts`, `client/src/main.ts` |
| Boot log `console.info('[boot] Faro initialized, starting Angular bootstrap', JSON.stringify({displayMode, visibilityState}))` after the environment loads | `client/src/main.ts` |
| `GET /api/environment` → `ConfigResponse` (rate limits, models, voices, languages, enums); `permitAll` in the security chain | `server/.../controller/EnvironmentController.java`, `server/.../config/SecurityConfiguration.java` |
| Telemetry stubbed in every test: `route('**/_telemetry/collect', fulfill 202 'ok')` | `test/fixtures.ts` |

No tables or columns are involved.

## Goals / Non-Goals

**Goals:** the shell, profile menu, title, home welcome, telemetry and environment endpoint exactly
as specified, with the six legacy tests ported.

**Non-Goals:** profile menu links (Sources with F03, others with their pages), Pomodoro, the
source selector outlet, the provider billing alert, home source tiles and their loader (F05),
the environment's configuration fields (their consumers), `oidc.*` storage cleanup (F32), readiness
tied to the environment bootstrap (F60).

## Target design

### Client

- `client/src/App.tsx`: keep the header (`<header>` → banner role) with `AppLink href="/"`
  "Learn language" and `<ProfileMenu />`. `page(pathname)` returns `<HomePage />` for `/` and
  `null` otherwise: the `NotFound` component and its `Empty` usage are removed (legacy has no
  wildcard route, so the page area stays empty).
- Document title: add a tiny `useDocumentTitle(pageTitle?: string)` hook in `client/src/lib/title.ts`
  that sets `document.title` to `` `${pageTitle} | Learn language` `` or `"Learn language"`. Pages
  call it; the home page calls it without a title. `index.html` keeps `<title>Learn language</title>`
  so the first paint already has it. (No router library is added; the skeleton's `usePathname`
  routing stays.)
- `client/src/profile/ProfileMenu.tsx`: keep the query and `initials()`. When there is no name the
  trigger renders an empty avatar (remove the `UserIcon` placeholder). The name stays a
  `DropdownMenuLabel` (plain text, not a `menuitem`). Feature links are added by later items.
- `client/src/home/HomePage.tsx`: `<h1>Welcome to Learn Language</h1>` and
  `<p>Select a source to start learning:</p>`.
- `client/src/lib/telemetry.ts`: `initTelemetry()` calls `initializeFaro` from
  `@grafana/faro-web-sdk` (added to `client/package.json`) with
  `url: new URL("/_telemetry/collect", window.location.origin).href`,
  `app: { name: "learn-language-client", version: "1.0.0" }`,
  `consoleInstrumentation: { disabledLevels: [] }`, and installs the legacy `pagehide` /
  `visibilitychange` marker logs. Constants live in that file: build-time configuration, never from
  the server.
- `client/src/main.tsx`: call `initTelemetry()` first, then log
  `console.info("[boot] Faro initialized, starting bootstrap", JSON.stringify({ displayMode, visibilityState }))`
  and render.

### Server

- New module `server/src/environment.rs` with `routes()` → `GET /environment` returning
  `Json(Environment {})`, a `#[derive(Serialize)]` struct that later items extend with their fields
  (serialized as `{}` today). Merged into the `api` router in `server/src/lib.rs`. The handler takes
  the `ApiAccess` extractor (`server/src/auth.rs`), so it checks the token (signature, issuer,
  audience, expiry, scope `api-access`) like every other API route, but requires no role: any
  signed-in user gets it, as behind the legacy gateway; see Decisions. `SecFetchLayer` lets
  requests without Fetch Metadata through (crate default), so non-browser clients with a token get
  `200`.

### Test pod and harness

- Production: the platform gateway routes `/_telemetry/collect` to the collector; nothing to deploy
  here. In the test pod the route is not served, so `test/fixtures.ts` gets the legacy stub:
  `context.route("**/_telemetry/collect", route => route.fulfill({ status: 202, body: "ok" }))`.
  A routed request is still observed by `page.waitForRequest`, as in the legacy suite.
- No data helpers are needed (Data: none).

## Test port plan

| Legacy test | Target file | Notes |
| --- | --- | --- |
| `profile.spec.ts` › "title" | `test/tests/profile.ui.test.ts` | as is |
| `profile.spec.ts` › "shows user initials in header" | `test/tests/profile.ui.test.ts` | as is |
| `profile.spec.ts` › "shows user name in popup" | `test/tests/profile.ui.test.ts` | as is |
| `page-titles.spec.ts` › "home page title" | `test/tests/page-titles.ui.test.ts` | as is |
| `home-page.spec.ts` › "displays welcome message" | `test/tests/home-page.ui.test.ts` | as is |
| `gateway-auth.spec.ts` › "Faro uses build-time configuration and the app origin" | `test/tests/gateway-auth.ui.test.ts` | needs the telemetry stub in `test/fixtures.ts` |

Each test keeps its title, steps and every assertion; imports change to `../fixtures.ts`.

Target-only tests for the scenarios no legacy test covers:

- `test/tests/app-shell.ui.test.ts` (skeleton file, kept): its "@phone" shell test stays (no
  sideways scrolling at phone width); "an unknown address shows the not found page" is replaced by
  "an unknown address keeps the shell" (scenario "Unknown address").
- `test/tests/environment.api.test.ts` (Vitest): `GET /api/environment` answers `401` without a
  token and with an invalid one, and `200` with an object lacking `clientLogUrl`
  and `clientId` both with the owner's token from `test/auth.ts` and with a token whose user has
  only `createDeck` (scenarios "Environment without a token", "Environment with an invalid token",
  "Environment for a signed-in user", "Environment without the readDecks role"). The
  `createDeck`-only token comes from a second client in `test/mock-oidc.json`; `getAccessToken`
  takes the client.
- The ported "Faro uses build-time configuration and the app origin" test reads the environment with
  `page.request`, which `context.route` (the gateway stand-in in `test/auth.ts`) does not reach. Its
  port sends the token from `getAccessToken()` explicitly; the assertions stay as they are.
- Two more legacy tests call `/api/environment` without a token, as a readiness poll after
  `podman restart` that expects `200`: `study-pomodoro.spec.ts:43` (`context.request.get`) and
  `source-content.spec.ts:72` (`page.request.get`, `restartServer`). Neither request goes through
  `context.route`, so their ports send the owner token from `getAccessToken()` explicitly (an
  Arrange change, deviation from legacy recorded here) and keep the `toBe(200)` poll and its timeout
  unchanged. The items that port them repeat this in their design.

## Decisions

- **Hand-written title hook over a router library**: the skeleton routes with `usePathname`; one
  hook is enough for "<title> | Learn language" (KISS). Alternative: add a router now - rejected
  until a page needs params beyond what the skeleton handles.
- **Empty environment object now, fields with their consumers**: the legacy response depends on
  settings tables and provider voice lists that later items bring. Returning them now would mean
  building those tables early (YAGNI). The legacy client blocks boot on this call; the target client
  does not fetch it until a consumer exists, so the boot never depends on it in this item.
- **The environment requires a token, but no role (deliberate change from legacy `permitAll`)**: legacy made it
  public in 2025-11 (`9f8e7f6f`) because it served the MSAL settings (`tenantId`, `clientId`,
  `clientLogUrl`, ...) the browser needed before it had a token. The gateway migration (#482)
  removed those fields and the browser OAuth, but left the `permitAll`; its only remaining anonymous
  caller was the loopback readiness probe (`BootstrapHealthIndicator`, #475). The legacy README
  already requires the gateway to authenticate this endpoint, so signed-in users see no change: the
  gateway adds the bearer token to every `/api` request. Checking the token in the server too keeps
  the rule of `server/src/auth.rs` (the API checks every token itself) and keeps the provider voice
  lookups later items add out of reach of anonymous callers. F60 builds its readiness check
  in-process instead of calling the route over loopback HTTP. Alternative: keep it public for
  parity - rejected, the exemption is a leftover, not behavior a user or another system relies on.
  No role is required: behind the legacy gateway every signed-in user gets `200` whatever their
  roles, legacy serves users with only `createDeck` (most authoring endpoints need only that role,
  `ProviderBillingIssueController` accepts either), and the legacy client blocks boot on this call.
  So `ApiAccess` checks only what legacy's `anyRequest().hasAuthority("SCOPE_api-access")` checks.
  Alternative: `ReadDecks` - rejected, it would lock `createDeck`-only users out of the app.
- **Drop `flushFaro()` and the transport tracking**: legacy only needed them before OIDC redirects,
  which no longer exist (the gateway signs in; `flushFaro` has no caller). The page-hide marker logs
  are kept because they are part of the telemetry stream.

## Risks / Trade-offs

- [Faro's first batch may not be sent on a very fast test] → Faro sends a session-start event and the
  `[boot]` info log within its 250 ms batch interval; the test waits for the request, as legacy.
- [Removing "Page not found" hides typos in URLs] → matches legacy; recorded below.

## Observations

- Untested legacy behavior kept: name fallbacks (`preferredUsername`, `email`), trimming, empty
  name → no initials and no name in the menu; every name part contributes an initial
  ("anna maria schmidt" → "AMS"); a name part's first UTF-16 unit is used (legacy `part[0]`).
- Before `/oauth2/userinfo` answers, the legacy avatar is empty; the skeleton's placeholder icon is
  removed to match.
- Legacy shows no error page for unknown paths (no wildcard route; Angular logs a navigation error
  and the page area stays empty). Kept: the skeleton's "Page not found" page is removed.
- The boot log text drops the word "Angular" ("starting bootstrap"); its JSON payload is unchanged.
  This is telemetry content only, not user-visible.
- The legacy client blocks rendering until `/api/environment` succeeds and shows nothing if it
  fails. The target client starts fetching it with the first item that reads a field; that item
  copies the blocking behavior.
- Left to later items: Sources link (F03), Review cards / Settings / Model usage links (their pages),
  source selector (F07, F16), Pomodoro, provider billing alert, home source tiles and loader (F05),
  `oidc.*` cleanup and gateway JWT checks (F32), environment-driven readiness (F60).
