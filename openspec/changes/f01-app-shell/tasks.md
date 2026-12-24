# Tasks

## 1. Header and page titles

- [x] 1.1 Rename the header link to "Learn language", add `pageTitle()` in `client/src/lib/title.ts` and render `<title>` on the home page ("Learn language") and the not-found page ("Page not found | Learn language"), and set `index.html`'s title to "Learn language". Replace the skeleton test in `test/tests/app-shell.ui.test.ts` with "header links to the home page" and "home page title". Scenarios: Header links to the home page; Home page title.

## 2. Learner profile

- [x] 2.1 Add `displayedName()` and `initials()` in `client/src/profile/user.ts` (full name, else user name, else email address; trimmed; blank does not fall back) and use them in `ProfileMenu` (no initials and no name when blank; drop the "Signed in" placeholder). Add `answerUserInfo(context, userInfo)` to `test/auth.ts` and use it in `signIn`. Tests in `app-shell.ui.test.ts`. Scenarios: Initials in the header; Full name in the profile menu; Initials of a longer, lower-case name; No full name falls back to the user name, then the email address; A blank full name does not fall back.

## 3. Data requests

- [x] 3.1 Make `fetchApi` throw `ApiError` (status, reason from the JSON `error` field or the status text, `Retry-After`), add shadcn `sonner` with `<Toaster />` (fixed dark theme, no `next-themes`), and build the `QueryClient` in `client/src/lib/query-client.ts` with `QueryCache`/`MutationCache` `onError` showing "An error occurred." with the reason, and no retry for errors other than rate limiting. Test "a failed request is reported" in `test/tests/data-requests.ui.test.ts` with the profile request answering 503 "Service unavailable". Scenarios: A failed request is reported.
- [x] 3.2 Add `shouldRetry()` and `retryDelay()` in `client/src/lib/rate-limit.ts` (up to 6 retries of 429 only; `Retry-After` in seconds or as a date, capped at 30 s, past means 0; otherwise half to all of 1, 2, 4, 8, 16, 30 s) with unit tests in `rate-limit.test.ts`, add Vitest to the client (`npm test`) and run it in the pipeline's `build-client` job, and use both for queries and mutations in the `QueryClient`. Tests in `data-requests.ui.test.ts` with the profile request answering 429. Scenarios: A rate-limited request is retried without an error; Retries are limited; A requested wait given as a past date and time.

## 4. Signing in before the app loads

- [x] 4.1 Add `removeSignInEntries(storage)` in `client/src/lib/sign-in-storage.ts` and call it for `localStorage` and `sessionStorage` in `main.tsx` before rendering. Test "removes stored sign-in entries and holds no sign-in in the browser" in `app-shell.ui.test.ts` on the home page with the scenario's entries: "oidc." entries gone, "unrelated-preference" still "keep", no request to the sign-in provider, no app-added `authorization` header, the page shown again after reload with "TU". Scenarios: Deep link and reload work without browser-held sign-in tokens (on the home page; the nested-page part follows with the first such page, see Workflow follow-up).

## 5. Fresh app and installation

- [x] 5.1 Add `Cache-Control: public, max-age=31536000, immutable` for `/assets/` to `test/nginx.conf` (documents keep Traefik's `no-cache`, mirroring the gateway; the pipeline's `index.html` upload stays `no-store`). Tests "start page is served as no-cache", "home page address is served as no-cache" and "referenced scripts and styles are immutable" in `test/tests/app-shell.api.test.ts`. Scenarios: Start page is revalidated; Page addresses are revalidated; Fingerprinted assets are cached long-term.
- [x] 5.2 Add `client/public/manifest.webmanifest` (Learn Language, Learn, description, `/`, standalone, portrait) with the original monogram icon (`icon.svg` rendered to 192 and 512 px PNGs, plain and maskable), link it from `index.html`, serve it `no-cache` in `test/nginx.conf` and upload it `no-cache` in the pipeline. Tests "install manifest is served as no-cache" and "offers the app for installation as Learn Language" in `app-shell.api.test.ts`. Scenarios: Install manifest is revalidated; Installing the app.

## 6. Usage telemetry

- [x] 6.1 Add the `ReadDecks` role extractor in `server/src/auth.rs`, grant `readDecks` to the test user in `test/mock-oidc.json`, and add `server/src/telemetry/mod.rs` (`POST /api/telemetry`, validated `UsageEvent`, one `client_usage` log line, 204). Tests: the route's 401 (no token, token "invalid"), 403 (cross-site) and 204 (same-origin) in `test/tests/telemetry.api.test.ts`. Scenarios: Telemetry goes to the app's own site (the receiving route).
- [ ] 6.2 Add `useUsageTelemetry()` in `client/src/usage/telemetry.ts`, called in `App`, sending a page view as "learn-language-client" to `/api/telemetry` on start and on every page change. Test "usage telemetry goes to the app's own site" in `test/tests/telemetry.ui.test.ts`. Scenarios: Telemetry goes to the app's own site.

## Workflow follow-up

These scenarios name a later page, read or change, so they are verified by the item that adds it,
with the tests named in design.md "Scenario coverage":

- Header link returns home from another page: the first item that adds a page other than home.
- Deep link and reload work without browser-held sign-in tokens, on a page nested two levels deep: the first item that adds such a page.
- Reading requires a valid sign-in: the first item that adds a read (with the `readDecks` role).
- Changes from another site are refused: the first item that adds a change (with the `createDeck` role).
