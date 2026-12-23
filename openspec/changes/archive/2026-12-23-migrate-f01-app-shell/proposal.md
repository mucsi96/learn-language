# Proposal

## Why

Migrate backlog item **F01 `app-shell` (new)** from `openspec/migration/FEATURES.md` from the legacy
application, keeping its behavior: the header that links home, the profile menu with the signed-in
user's initials and name, the document title, the home page welcome, client telemetry (Faro) to the
app origin and the `/api/environment` endpoint without client auth fields. The walking
skeleton already renders most of the shell; this change pins it to the legacy behavior, adds what is
missing (telemetry, the environment endpoint) and ports the legacy tests that prove it.

## What Changes

- The header shows a "Learn language" link to `/` and a "Profile menu" button showing the user's
  initials; the menu shows the user's name. The name comes from the gateway's `/oauth2/userinfo`
  (name claim, else preferred username, else email). Before the profile loads the button is empty
  (legacy), replacing the skeleton's placeholder icon.
- The document title is "Learn language" on the home page and "<page title> | Learn language" on
  pages that have their own title (used by later items).
- The home page shows the heading "Welcome to Learn Language" and the line
  "Select a source to start learning:".
- Unknown paths keep the shell and show an empty page area, as the legacy app does, replacing the
  skeleton's "Page not found" page.
- The client starts Faro telemetry at boot, before anything else, sending to
  `<app origin>/_telemetry/collect` with the build-time app name `learn-language-client`.
- New endpoint `GET /api/environment` returning a JSON object that never contains
  `clientLogUrl` or `clientId`. Its configuration fields are added by the later items that read them.
  Unlike legacy (`permitAll`), it requires an access token like every other API route: the
  exemption only existed to serve the MSAL sign-in settings, which the gateway migration removed.

## Capabilities

### New Capabilities

- `app-shell`: the frame every page shares (header, home link, profile menu, document title, home
  welcome), client telemetry and the client environment endpoint.

### Modified Capabilities

None.

## Impact

- Legacy sources: `client/src/app/app.component.html`, `client/src/app/header/`,
  `client/src/app/user-profile.service.ts`, `client/src/app/utils/faro.ts`,
  `client/src/app/utils/app-title.strategy.ts`, `client/src/main.ts`, `client/src/app/home/`,
  `server/.../controller/EnvironmentController.java`, `server/.../config/SecurityConfiguration.java`
  (the endpoint is `permitAll`; the target does not keep that), `test/fixtures.ts` (telemetry stub).
- Legacy tests: `test/tests/profile.spec.ts` › "title", "shows user initials in header",
  "shows user name in popup"; `test/tests/page-titles.spec.ts` › "home page title";
  `test/tests/gateway-auth.spec.ts` › "Faro uses build-time configuration and the app origin";
  `test/tests/home-page.spec.ts` › "displays welcome message".
- Target: `client/src/App.tsx`, `client/src/profile/ProfileMenu.tsx`, `client/src/home/HomePage.tsx`,
  new `client/src/lib/telemetry.ts`, `client/src/main.tsx`, `client/package.json`
  (`@grafana/faro-web-sdk`); `server/src/lib.rs`, new `server/src/environment.rs`;
  `test/fixtures.ts` and new ported test files in `test/tests/`.
- No database changes. No deployment changes.
