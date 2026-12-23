## Why

Migrate backlog item **F02 `app-hosting` (new)** from `openspec/migration/FEATURES.md` from the
legacy application, keeping its behavior: the app shell (`index.html`), SPA fallback documents and
the web manifest are served with `no-cache`, so every load picks up a new deployment, while the
content-hashed bundles are cached for a year as `immutable`.

## What Changes

- Ship the legacy web app manifest (`manifest.webmanifest`, same JSON) with its icons
  (`icons/icon-192.png`, `icon-512.png`, `icon-maskable-192.png`, `icon-maskable-512.png`,
  `apple-touch-icon.png`, `app-icon.svg`) and the favicons (`favicon.png`, `favicon.ico`), copied
  byte for byte from the legacy `client/public/`.
- Give the client document the legacy PWA head: `<link rel="manifest" href="manifest.webmanifest">`,
  favicon and apple-touch-icon links, and the `theme-color`, `mobile-web-app-capable` and
  `apple-mobile-web-app-*` meta tags.
- Serve the manifest with `Cache-Control: no-cache` and static assets (`.js`, `.css`, images and
  fonts) with a one-year, `public, immutable` cache, as the legacy client server does. `index.html`
  and SPA documents keep the `no-cache` header the gateway routes already give them.
- Port the four legacy caching tests.

## Capabilities

### New Capabilities

- `app-hosting`: how the client application is served over HTTP: cache headers of the app
  shell, SPA fallback documents, the web manifest and the hashed bundles, and the web manifest
  itself.

### Modified Capabilities

(none)

## Impact

- **Legacy sources**: `client/nginx.conf`, `client/public/manifest.webmanifest`,
  `client/public/icons/*`, `client/public/favicon.*`, `client/src/index.html`,
  `test/traefik-routes.yaml`, the client publish step of `.github/workflows/pipeline.yml`.
- **Legacy tests**: `test/tests/caching.spec.ts` › "serves index.html with no-cache so new
  deployments are picked up", "serves SPA fallback routes with no-cache", "serves web manifest with
  no-cache", "serves hashed bundles with long-lived immutable caching".
- **Target areas**: `client/public/` (new), `client/index.html`, `test/nginx.conf`,
  `test/tests/caching.api.test.ts` (new). No server, database or pipeline change.
