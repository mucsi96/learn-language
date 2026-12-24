## Context

The walking skeleton already has most of the frame (see proposal.md - Why):

- `client/src/App.tsx` renders a `<header>` with an `AppLink` to `/` (named "Learn Language") and
  `ProfileMenu`, and picks the page from `usePathname()` (home or "Page not found").
- `client/src/profile/ProfileMenu.tsx` reads `GET /oauth2/userinfo` through TanStack Query and
  shows initials of `additionalClaims.name` only.
- `client/src/lib/api.ts` `fetchApi` throws a plain `Error` with no status or reason. The
  `QueryClient` in `main.tsx` uses TanStack's default retry (3 times, any error) and reports
  nothing.
- The gateway signs the learner in before any document is served and adds the bearer token to
  `/api/*` (`auth` skill). The client holds no token. The test pod's Traefik rewrites every
  document request to `/index.html` with `Cache-Control: private, no-cache, no-store`, as the
  gateway does. `index.html` has `<base href="/">` and Vite builds with `base: "./"`, so deep links
  already load their assets.
- The server's `/api` router sits inside `SecFetchLayer` with `reject_missing_metadata()`, and
  `auth::require_role` checks token, scope and role, but no role extractor or `/api` route exists
  yet. `test/mock-oidc.json` grants the test user no roles.
- The test pod's nginx serves `client/dist` with no caching headers. The pipeline uploads the
  document as `no-store` and every asset, `manifest.webmanifest` included, as immutable.

## Goals / Non-Goals

**Goals:** the header, profile, titles, error notification, rate-limit retries, cache headers,
manifest and telemetry of the spec, each tested now where this item has something to test it on.

**Non-Goals:** no data, read or change of the learner's own (later items). No menu entries. No
service worker or offline mode: installability needs only the manifest. No sign-out link.

## Decisions

### Header and page titles

- The header link text becomes "Learn language"; it stays an `AppLink` to `/` inside `<header>`
  (`banner` role). The home page's `h1` stays "Learn Language", the product name.
- Page titles use React 19's `<title>` element, which React hoists into `<head>`: each page renders
  `<title>{pageTitle("Sources")}</title>`. `pageTitle(page?: string)` in `client/src/lib/title.ts`
  returns "Learn language" without an argument and "<page> | Learn language" with one, the one
  place that knows the format. The home page renders `<title>{pageTitle()}</title>`, the not-found
  page `pageTitle("Page not found")`, and `index.html`'s static `<title>` becomes "Learn language"
  for the moment before React renders. Reason: no hook or effect, the title is part of each page's
  markup.

### Profile and displayed name

- `client/src/profile/user.ts` holds the pure rules: `displayedName(user)` and `initials(name)`.
  - `UserInfo` is the gateway's answer: `{ email?: string; preferredUsername?: string;
    additionalClaims?: { name?: string } }`.
  - `displayedName` takes the first of `additionalClaims.name`, `preferredUsername`, `email` that
    is present (not `undefined`/`null`), and trims it. A present but blank value stays blank and
    does not fall back.
  - `initials(name)` splits the trimmed name on whitespace and joins each word's first character,
    upper-cased; a blank name gives "".
- `ProfileMenu` selects `displayedName` in its query and shows `initials` in the trigger (the
  existing user icon while there is no name, which has no text). The menu label shows the name
  only when it is non-blank; the "Signed in" placeholder is removed, because the spec wants no name
  shown.
- Reason: the rule lives in one small module; the e2e scenarios cover every case, so no unit test
  (not a complex utility).

### Data requests: errors and rate-limit retries

- `client/src/lib/api.ts`: `fetchApi` throws an `ApiError` (`class ApiError extends Error` with
  `status: number` and `retryAfter: string | null`, the raw `Retry-After` header). Its message is
  the reason: the JSON body's `error` field (the server's error shape) when present, else the
  response's status text, else "Request failed with status <n>". A network failure stays the
  browser's `TypeError`, whose message is the reason.
- `client/src/lib/rate-limit.ts` (pure, unit-tested):
  - `shouldRetry(failureCount, error)`: only `ApiError` with status 429, and at most 6 retries.
  - `retryDelay(attempt, retryAfter, now, random)` in milliseconds: the `Retry-After` value as
    delta-seconds or an HTTP date relative to `now`, clamped to 0..30 s (a past date gives 0);
    without a usable header, `[1, 2, 4, 8, 16, 30][attempt]` seconds times `0.5 + random * 0.5`.
- `client/src/lib/query-client.ts` builds the one `QueryClient`:
  `defaultOptions.queries` and `.mutations` get `retry: shouldRetry` and
  `retryDelay: (n, error) => retryDelay(n, error.retryAfter, Date.now(), Math.random())`;
  `QueryCache` and `MutationCache` `onError` call
  `toast.error("An error occurred.", { description: error.message })`.
  Reason: one place covers every present and future query and mutation; no per-call wiring.
- Notifications use shadcn's `sonner` (`npx shadcn add sonner`), with `<Toaster />` mounted in
  `main.tsx`. The generated component's `next-themes` hook is replaced by the app's fixed theme
  (`theme="dark"`, matching `<html class="dark">`), so no new theme dependency. Sonner renders a
  `region` named "Notifications …", which tests locate by role.
- Retries count as "quiet": no toast until TanStack gives up, because `onError` only fires on the
  final failure.
- Client unit tests: `vitest` is added to the client's devDependencies, `npm test` runs
  `vitest run`, and the pipeline's `build-client` job runs it (the comment saying there are none
  goes).

### Signing in before the app loads

- `client/src/lib/sign-in-storage.ts` `removeSignInEntries(storage)` deletes every key beginning
  with `oidc.`; `main.tsx` calls it for `localStorage` and `sessionStorage` before rendering.
  Reason: the app holds no sign-in state; leftovers from any earlier browser sign-in must not
  linger.
- Nothing else changes: no auth library, no `Authorization` header in `fetchApi`, every document
  served by the gateway (Traefik rule in the pod). Deep links already work through the document
  rewrite and `<base href="/">`.

### Access protection (server)

- No `/api` data route exists in this item. `auth.rs` gets the first role extractor,
  `ReadDecks` (role `readDecks`), used by the telemetry route below; `test/mock-oidc.json` grants
  `readDecks` to the test user (`roles.owner`), as the `auth` skill says. Later items add
  `CreateDeck` with their first change.
- CSRF stays `SecFetchLayer` with `reject_missing_metadata()` on the `/api` router. It refuses a
  request without Fetch Metadata and any `Sec-Fetch-Site` other than `same-origin`/`none`, which
  covers the spec's no-origin, `null`, foreign, look-alike and forwarded-host cases: the decision
  never reads `Origin`, `Host` or `X-Forwarded-*`. Browsers set `Sec-Fetch-Site` themselves, so the
  `api` tests send `Sec-Fetch-Site: cross-site` together with the spec's `Origin` and
  `X-Forwarded-Host`/`-Proto` values, and `same-origin` with `Origin: <app origin>` for the accepted
  case.

### Fresh app after a release

- Test pod (`test/nginx.conf`): `location /assets/` adds
  `Cache-Control: public, max-age=31536000, immutable` (Vite's fingerprinted output);
  `location = /manifest.webmanifest` adds `Cache-Control: no-cache`. Documents keep Traefik's
  `private, no-cache, no-store`, which mirrors the gateway and includes `no-cache`.
- Production: documents are served by the gateway with `private, no-cache, no-store` (Traefik
  mirrors it in the pod), which already gives the start page and page addresses `no-cache`. The
  pipeline's publish step (`.github/workflows/pipeline.yml`) keeps uploading `index.html` last with
  `no-store`, as the `delivery` skill requires, and other assets stay immutable.
- The one change to the publish step: `manifest.webmanifest` is uploaded with `no-cache` instead
  of immutable. This is the only departure from the `delivery` skill, and the "Install manifest is
  revalidated" scenario requires it: the manifest's address is not fingerprinted, so an immutable
  manifest would never be refreshed after a release.

### Installable app

- `client/public/manifest.webmanifest`: `name` "Learn Language", `short_name` "Learn",
  `description` as in the spec, `start_url` "/", `scope` "/", `display` "standalone",
  `orientation` "portrait", and icons `icon-192.png`, `icon-512.png` (`purpose: "any"`) and
  `icon-maskable-192.png`, `icon-maskable-512.png` (`purpose: "maskable"`). `index.html` links it
  with `<link rel="manifest" href="/manifest.webmanifest">`; the existing `prepare-client.mjs`
  already points it at the asset origin and rewrites `start_url`, `scope` and `id` to the app
  origin.
- The icons are an original monogram ("L") drawn on the palette's primary color from
  `DESIGN.md`, kept as `client/public/icon.svg` source and rendered once to the four PNGs (maskable
  ones with the glyph inside the 80 % safe zone). Reason: PNGs at 192 and 512 are what install
  prompts require.

### Usage telemetry

- Client `client/src/usage/telemetry.ts`: `useUsageTelemetry()` (called in `App`) sends, on start
  and on every page change, `POST /api/telemetry` with
  `{"service":"learn-language-client","event":"pageView","path":"<pathname>"}`, by plain
  `fetch(..., { keepalive: true })` with failures ignored. The relative URL and the service name
  are constants in the bundle. Reason: the app's own site, nothing fetched at run time; telemetry
  is not a data request, so it never shows an error or retries.
- Server `server/src/telemetry/mod.rs`: `routes()` with `POST /telemetry`, merged into the `/api`
  router inside the CSRF layer. Handler arguments: `ReadDecks`, then `extract::Json<UsageEvent>`
  (`service`, `event`, `path`, each a bounded string checked in `try_from`). It writes one
  `tracing::info!(target: "client_usage", service, event, path)` line and answers 204. No database
  table. Reason: the platform already collects the server's logs; no new collector or route
  outside `/api`.
- No route returns telemetry settings or a sign-in client ID, and none is added.

## Scenario coverage

| Scenario | Test (file - title) | Type |
| --- | --- | --- |
| Header links to the home page | `test/tests/app-shell.ui.test.ts` - "header links to the home page" | ui |
| Header link returns home from another page | the first later item with another page, in its page's `ui` test - "header link returns home" | ui (later item) |
| Initials in the header | `app-shell.ui.test.ts` - "profile menu button shows the learner's initials" | ui |
| Full name in the profile menu | `app-shell.ui.test.ts` - "profile menu shows the learner's full name" | ui |
| Initials of a longer, lower-case name | `app-shell.ui.test.ts` - "initials of a longer, lower-case name" | ui |
| No full name falls back to the user name, then the email address | `app-shell.ui.test.ts` - "without a full name the user name, then the email address is shown" | ui |
| A blank full name does not fall back | `app-shell.ui.test.ts` - "a blank full name shows no name and no initials" | ui |
| Home page title | `app-shell.ui.test.ts` - "home page title" | ui |
| Deep link and reload work without browser-held sign-in tokens | now: `app-shell.ui.test.ts` - "removes stored sign-in entries and holds no sign-in in the browser" (home page: storage, no provider contact, no app-added credentials, reload); full scenario on a nested page: the first later item with one | ui |
| Reading requires a valid sign-in | the first later item with a read: its `<feature>.api.test.ts` - "reading requires a valid sign-in" | api (later item) |
| Changes from another site are refused | the first later item with a change: its `<feature>.api.test.ts` - "changes from another site are refused" | api (later item) |
| A failed request is reported | `test/tests/data-requests.ui.test.ts` - "a failed request is reported" | ui |
| A rate-limited request is retried without an error | `data-requests.ui.test.ts` - "a rate-limited request is retried without an error" | ui |
| Retries are limited | `data-requests.ui.test.ts` - "retries are limited to six" | ui |
| A requested wait given as a past date and time | `data-requests.ui.test.ts` - "a past requested wait retries at once" | ui |
| Start page is revalidated | `test/tests/app-shell.api.test.ts` - "start page is served as no-cache" | api |
| Page addresses are revalidated | `app-shell.api.test.ts` - "home page address is served as no-cache" | api |
| Install manifest is revalidated | `app-shell.api.test.ts` - "install manifest is served as no-cache" | api |
| Fingerprinted assets are cached long-term | `app-shell.api.test.ts` - "referenced scripts and styles are immutable" | api |
| Installing the app | `app-shell.api.test.ts` - "offers the app for installation as Learn Language" | api |
| Telemetry goes to the app's own site | `test/tests/telemetry.ui.test.ts` - "usage telemetry goes to the app's own site" | ui |

Plus unit tests in `client/src/lib/rate-limit.test.ts` (seconds, HTTP date, past date, 30 s cap,
invalid header, backoff bounds per attempt, retry count and non-429 errors) and an `api` test in
`test/tests/telemetry.api.test.ts` for the route's own checks (401 without or with an invalid
token, 403 cross-site, 204 same-origin).

How the tests arrange things:

- The profile scenarios replace the gateway stand-in's userinfo answer with a new
  `answerUserInfo(context, userInfo)` helper in `test/auth.ts`; `signIn` uses it for the default
  "Test User".
- The data-request scenarios use the home page's profile request (`/oauth2/userinfo`), the one
  data request this item makes: the test routes it to answer 503 `{"error":"Service unavailable"}`,
  or 429 with `Retry-After: 1`, `0` or a past HTTP date, counting requests, then the profile. The
  result shown is the "TU" initials.
- Cache headers and the manifest are HTTP details no UI shows, so they are `api` tests: they read
  `/index.html` from the pod, follow its `<script src>`, `<link rel="stylesheet">` and
  `<link rel="manifest">` references, and check `Cache-Control` and the manifest's fields, and that
  each icon answers 200 as `image/png`.
- The telemetry test waits for the `POST /api/telemetry` request, checks its origin equals the
  page's, its body's `service`, and that it answered 204, and that no `/api/*` or `/oauth2/*`
  response body during the visit contains a telemetry address or client ID
  (`telemetry`, `client_id`, `clientId`, `mock-api-client-id`, `learn-language-e2e`).

## Risks / Trade-offs

- [Scenarios needing a later page, read or change cannot run yet] → the mechanisms ship now and are
  tested on the home page and the telemetry route; each later item's first page, read and change
  adds the named test (see "Workflow follow-up" in tasks.md).
- [Using the profile request for the data-request scenarios] → it goes through the same
  `fetchApi` and `QueryClient` defaults as every later request, so the behavior is the same.
- [Telemetry logged rather than stored] → enough for usage counts in the platform's logs; a store
  can come when a spec asks for reports.
- [The pod's document header says `no-store` as well as `no-cache`] → it mirrors the gateway; the
  tests check for `no-cache`.

## Migration Plan

Nothing to migrate: no data. The manifest's new cache-control applies from the next publish;
rolling back the release restores the previous headers.

## Open Questions

- What "usage telemetry" contains is not specified: the simplest useful event, a page view with its
  path, is chosen.
- "Learn language" (header link, titles) and "Learn Language" (home heading, install name) differ
  in case as the spec states; both are kept.
- The test user gets the `readDecks` role now, for the telemetry route; `createDeck` comes with the
  first change.
- The telemetry route is guarded by `readDecks` although a usage event is neither a read nor a
  change of learning data: the `auth` skill defines only `readDecks` and `createDeck`, and
  `readDecks` is the least-privileged role every learner has, so every signed-in learner can report
  usage without a new role. `readDecks` is already one of the access token's declared roles (the
  `auth` skill's "Access token" section), so no p07 role change is needed; only the test user's
  grant in `test/mock-oidc.json` is added.
- The 30-second cap applies to the requested wait; the backoff's last step is 30 seconds, so every
  wait is at most 30 seconds.
