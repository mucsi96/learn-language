## Why

Migrate backlog item **F99 `app-shell` (extend)** from `openspec/migration/FEATURES.md` - API error
notification - from the legacy application, keeping its behavior. In the legacy application every
failed API request shows a notification "An error occurred. " followed by the request's error
message, with a "Dismiss" button. The rewrite has no such notification yet: since F03 a Sources page
whose list fails to load shows only its header, without telling the user why.

## What Changes

- Every failed request the client makes to the server (`/api/...` and the gateway's
  `/oauth2/userinfo`) shows one notification with the text
  `An error occurred. Http failure response for <absolute request URL>: <status> <status text>`
  (for example `An error occurred. Http failure response for http://localhost:8170/api/sources: 503 Service Unavailable`),
  with the legacy fallbacks for a network failure and an unreadable success answer.
- The notification has a "Dismiss" button, closes on its own after 4 seconds, replaces a
  notification that is still open, sits at the top end of the screen and keeps showing while the
  user navigates.
- Failed requests are not retried and data is not requested again when the window regains focus
  or the network reconnects (as in legacy), so one failed request gives exactly one notification.
  The 429 retry stays with F58.
- The configuration request made before the app starts (`GET /api/environment`) stays outside it,
  as in legacy.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `app-shell`: adds the requirements "API error notification", "Requests are sent once", "API failure message" and "Notification display".

## Impact

- Legacy sources: `client/src/app/utils/error.interceptor.ts`, `client/src/app/app.config.ts`
  (interceptor order), `NotificationsService.error` of `@mucsi96/angular-material-theme` 1.12.0
  (snack bar, "Dismiss" action, 4000 ms, top/end, error colors) and Angular 22.3.4's
  `HttpErrorResponse` message format. No legacy E2E test covers it; the behavior was verified on
  the legacy test pod during the F03 plan (see design.md).
- Target: `client/src/lib/api.ts` (failure message, notification on every failed call),
  a new `client/src/components/notifications.tsx` mounted in `client/src/App.tsx`,
  `client/src/main.tsx` (queries not retried, no focus or reconnect refetch). Target-only UI tests in
  `test/tests/app-shell.ui.test.ts`. No server, schema or API change.
