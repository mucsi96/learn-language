## Context

See proposal.md - Why. The client calls the server through one function, `fetchApi` in
`client/src/lib/api.ts`, used by TanStack Query in `client/src/sources/SourcesPage.tsx`
(`GET /api/sources`, `retry: false`) and `client/src/profile/ProfileMenu.tsx`
(`GET /oauth2/userinfo`, default retries). A failed call throws
`Error("GET /api/sources answered 503")`, which no one shows. The client loads no configuration
before it starts (`/api/environment` is not fetched by the client today).

## Legacy reference

- `client/src/app/utils/error.interceptor.ts`: an `HttpInterceptorFn` that, for every request made
  through Angular's `HttpClient` (including `httpResource`), catches the error, calls
  `notifications.error('An error occurred. ' + error.message)` and rethrows it. The caller still
  sees the failure (pages show their own failure state as well).
- `client/src/app/app.config.ts`: `withInterceptors([errorInterceptor, rateLimitRetryInterceptor,
  timezoneInterceptor])`. The error interceptor is the outermost, so a request retried by the 429
  interceptor (F58) shows the notification only once, after the retries end.
- `client/src/main.ts`: `GET /api/environment` uses the browser's `fetch` before Angular starts, so
  it never shows the notification.
- Requests covered in this slice: `GET /api/sources` (`SourcesService`, via `fetchJson` over
  `HttpClient`) and `GET /oauth2/userinfo` (`UserProfileService`, `httpResource`). Every later
  item's requests go through the same interceptor in legacy and through `fetchApi` in the target,
  so they get it without further work.
- Message format, Angular 22.3.4 `@angular/common` (`HttpErrorResponse`, `HttpXhrBackend`):
  - non-2xx answer: `Http failure response for ${url}: ${status} ${statusText}` with
    `url = xhr.responseURL || req.url` (absolute for an answered request) and
    `statusText = xhr.statusText || 'OK'` (HTTP/2 answers carry no reason phrase, so they read
    e.g. `503 OK`);
  - network error (`onError`): status `0`, `statusText = xhr.statusText || 'Unknown Error'`,
    `url = xhr.responseURL || req.url`, i.e. the relative URL as written (`/api/sources`);
    a body that breaks off mid-stream also ends in the XHR `error` event, and after a network error
    the XHR reports status `0`, an empty `statusText` and an empty `responseURL`, so it gives the
    same message;
  - 2xx with a JSON body that does not parse: `Http failure during parsing for ${url}`; an empty
    body is `null`, not a failure.
- `NotificationsService.error` from `@mucsi96/angular-material-theme` 1.12.0:
  `MatSnackBar.open(message, 'Dismiss', { duration: 4000, horizontalPosition: 'end',
  verticalPosition: 'top', panelClass: ['bt-snackbar-error'] })`. Styling (`_overrides.scss`):
  background `--bt-error-soft`, text and action color `--bt-error-on`. `MatSnackBar` keeps one snack
  bar: opening another dismisses the open one. It lives in the overlay, so it survives route
  changes; it does not pause on hover. The snack bar is a live region announced to screen readers.
- Verified on the legacy test pod during the F03 plan (`/sources` with `GET /api/sources` answering
  `503`): the text "An error occurred. Http failure response for
  http://localhost:8170/api/sources: 503 Service Unavailable" and a "Dismiss" button.
- No tables, columns or endpoints are involved.

## Goals / Non-Goals

**Goals:** the notification for every failed `fetchApi` call with the legacy text, action,
duration, position, single-instance rule and colors; no retries of failed queries.

**Non-Goals:** the 429 retry interceptor and the `X-Timezone` header (F58 and the items that need
them); success notifications and the other `notifications.error(...)` calls legacy components make
with their own texts (their items); the provider billing error (`rethrowProviderBillingError`, its
item).

## Decisions

- **Notify in `fetchApi`, not in TanStack Query's caches.** `fetchApi` is the target's equivalent of
  the `HttpClient` pipeline: every request goes through it once, whether it is a query or a
  mutation, which matches the interceptor's "every request" exactly. A `QueryCache`/`MutationCache`
  `onError` would also fire for errors that are not HTTP failures and would miss calls made outside
  queries. `fetchApi` builds the message, calls `notifyError(message)` and throws an `Error` with
  the same message, so the page keeps its own failure state.
- **No retries, no focus or reconnect refetches.** `new QueryClient({ defaultOptions: { queries:
  { retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false } } })` in `main.tsx`.
  Legacy never retries a failed request (except 429, F58); otherwise the profile query would send
  four requests and show four notifications. Legacy also loads each resource once: `SourcesService`
  goes through `HttpClient` and `UserProfileService` uses `httpResource('/oauth2/userinfo')`, and
  neither requests again when the window regains focus or the network comes back. TanStack Query's
  defaults (`refetchOnWindowFocus: true`, `refetchOnReconnect: true`) would send requests legacy
  never sends and, with the server failing, show a new notification every time the user returns to
  the tab. `SourcesPage`'s own `retry: false` becomes redundant and is removed (Boy Scout Rule).
  Explicit refetches after a change (`invalidateQueries`, as later items need) are unaffected.
- **A small notification module instead of a toast library.** `client/src/components/notifications.tsx`
  holds one current notification in a module-level store (`notifyError(message)` sets it and starts
  a 4000 ms timer, replacing the open one and its timer; `useSyncExternalStore` reads it) and a
  `<Notifications />` component mounted once in `App.tsx`, outside `<main>` so it survives
  navigation. It renders the shadcn `Alert` (already in `components/ui/alert.tsx`, `role="alert"`,
  so it is announced) fixed at the top end (`fixed top-4 end-4`, `max-w-[min(36rem,calc(100vw-2rem))]`,
  text wraps), with the legacy error-soft colors through the theme tokens `destructive-soft` and
  `destructive-soft-foreground` (`design/shadcn-theme.css` maps them to `--bt-error-soft` and
  `--bt-error-on`; no hard-coded colors) and a
  `Button` "Dismiss" that clears it. Alternative considered: shadcn's `sonner` toaster - it stacks
  toasts and pauses the timer on hover, which legacy does not do, and adds a dependency for what is
  about forty lines.
- **Message formatting is a pure function** `httpFailureMessage({ url, status, statusText })` /
  network and parsing variants in `client/src/lib/api.ts`. The common case (an answered non-2xx
  request over HTTP/1.1, as in the test pod) is proven e2e. The reason-phrase fallback, the network
  failure and the parse failure cannot be produced through the pod without mocking our own server,
  so they are pinned by a client unit test (testing skill: a utility whose edges the pod cannot pin
  down), which adds Vitest to `client/` (`"test": "vitest run"`) and runs it in the
  `build-client` CI job.
- **Every failure path is wired in the first step.** `fetchApi` wraps `fetch` in `try`/`catch` (a
  rejected `fetch` is the network failure), and for a 2xx answer reads the body with
  `response.text()`: an empty body returns `undefined` for any 2xx status (the current code only
  special-cases `204` and would reject on `response.json()` for an empty `200`), otherwise it is
  parsed with `JSON.parse`, whose rejection is the parse failure. A rejected `response.text()` (the
  body broke off) is the network failure, as for legacy's XHR. Each failure path notifies once
  and throws. Step 1.2 only extracts the message building into a pure function and pins it with unit
  tests; it adds no behavior.
- **Response URL**: `response.url` of `fetch` is the absolute final URL, as `xhr.responseURL`. For
  a network failure (`fetch` rejects with a `TypeError`) the path as passed to `fetchApi` is used, as
  legacy uses `req.url`.

## Test port plan

No legacy test covers this item (FEATURES.md: "none in the legacy suite"). Target-only tests:

| Test (title) | File | Arrange |
| --- | --- | --- |
| "a failed API request shows the error notification" | `test/tests/app-shell.ui.test.ts` | `whilePaused("db", ...)` from `test/pod.ts`, open `/sources`; expected URL `new URL("/api/sources", pod.baseUrl).href` |
| "dismiss closes the error notification" | same | same |
| "the error notification closes on its own" | same | same; visible 3 s after appearing, gone by 4 s plus a 1 s margin |
| "the error notification fits a phone @phone" | same | same; `expectNoSidewaysScrolling(page)` |
| "successful requests show no notification" | same | default sources from the fixture's `cleanupDbRecords()` |
| "a failed request is not sent again when the window regains focus" | same | `whilePaused("db", ...)`, open `/sources`, wait for the notification to close, count `GET /api/sources` requests with `page.on("request")`, dispatch `visibilitychange` and `focus` on the page; the count stays the same and no notification is shown |
| reason-phrase fallback, network failure, parse failure, plain non-2xx | `client/src/lib/api.test.ts` (Vitest unit) | none |

The F03 test "a source list that cannot load shows the loader, then the header only" keeps all its
assertions; the notification does not change the page area.

## Risks / Trade-offs

- [Pausing the database takes about 5 s before the server answers 503] → the tests reuse F03's
  `untilGivenUp` timeout (15 s) for the first assertion only.
- [The auto-close test depends on wall-clock timing] → it asserts "still visible" well before 4 s
  and "gone" with a margin after, never exact timing.
- [Vitest in `client/` is new tooling] → it is the testing skill's documented setup; the CI change
  is one `npm test` line in the existing `build-client` job, no publish or deploy job is touched.

## Migration Plan

Client-only; nothing deploys until cutover (`DEPLOY_ENABLED`). Rollback is reverting the PRs.

## Observations

- Untested legacy behavior kept: failures of the gateway's `/oauth2/userinfo` also show the
  notification; the configuration request before start-up does not; one notification at a time,
  replaced by a newer one; no pause on hover; it survives navigation; HTTP/2 answers read
  `<status> OK` (Angular's `statusText || 'OK'`). In production (HTTP/2 behind the ingress) a 503
  therefore reads "... 503 OK"; the test pod speaks HTTP/1.1 and shows "503 Service Unavailable".
  Both are kept.
- Untested legacy behavior kept: a loaded or failed resource is not requested again when the window
  regains focus or the network reconnects (`HttpClient` and `httpResource` have no such refetch), so
  the target turns off TanStack Query's `refetchOnWindowFocus` and `refetchOnReconnect` defaults.
- Suspected legacy quirk kept: the network-failure message names the relative URL
  (`/api/sources`) while answered requests name the absolute URL.
- The notification adds to, and does not replace, each page's own failure state (F03's header-only
  Sources page stays as it is). Pages in later items whose legacy components also call
  `notifications.error(...)` show both, as legacy does.
- Decision under ambiguity: the request's error message for a 2xx answer with an empty body is no
  failure (legacy parses `''` as `null`); the target's `fetchApi` will treat an empty 2xx body (any
  2xx status, not only `204` as today) as `undefined` by reading `response.text()` and parsing only a
  non-empty body, instead of failing on `response.json()` (task 1.1).
- Left to later items: 429 retry before notifying (F58), `X-Timezone` header (F04/F58 as the backlog
  says), success notifications and component-specific error texts (their items).
