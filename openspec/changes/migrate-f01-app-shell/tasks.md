# Tasks

## 1. Header, profile menu, title and home welcome

- [x] 1.1 Port the shell tests and align the shell with legacy: `ProfileMenu` shows an empty avatar until the profile loads (placeholder icon removed), `HomePage` adds "Select a source to start learning:", `client/src/lib/title.ts` sets "Learn language" / "<page> | Learn language", unknown paths render an empty page area (the "Page not found" page is removed and its skeleton test replaced by "an unknown address keeps the shell"). Ports `test/tests/profile.spec.ts` › "title", "shows user initials in header", "shows user name in popup" into `test/tests/profile.ui.test.ts`; `test/tests/page-titles.spec.ts` › "home page title" into `test/tests/page-titles.ui.test.ts`; `test/tests/home-page.spec.ts` › "displays welcome message" into `test/tests/home-page.ui.test.ts`. Verify: these tests and `app-shell.ui.test.ts` pass against the test pod; PR shows legacy | new screenshots of the home page and the open profile menu at 1400x900 and 390x844.

## 2. Client telemetry and environment endpoint

- [x] 2.1 Add `GET /api/environment` (`server/src/environment.rs`, merged into the `api` router behind the `ApiAccess` extractor (valid token with the API scope, no role required), answering `{}`) with `test/tests/environment.api.test.ts` (no token → `401`, invalid token → `401`, owner token and `createDeck`-only token → `200`, no `clientLogUrl`, no `clientId`). Verify: the API test and `cargo test` pass.
- [ ] 2.2 Start Faro telemetry first in `client/src/main.tsx` via `client/src/lib/telemetry.ts` (`@grafana/faro-web-sdk`, URL `<origin>/_telemetry/collect`, app `learn-language-client` version `1.0.0`, all console levels, page-hide marker logs, `[boot]` info log) and add the legacy telemetry stub (`202 ok`) to `test/fixtures.ts`. Ports `test/tests/gateway-auth.spec.ts` › "Faro uses build-time configuration and the app origin" into `test/tests/gateway-auth.ui.test.ts`. Verify: the ported test and every existing UI test pass.
