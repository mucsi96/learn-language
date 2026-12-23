# app-hosting Specification

## Purpose

How Learn Language's client application is served over HTTP: which responses browsers must
revalidate on every load so new deployments are picked up, which may be cached for a long time,
and the web app manifest that lets the app be installed.

## Requirements

### Requirement: App shell is served no-cache

The application's own client server (the test pod's gateway, standing in for the legacy one)
SHALL answer `GET /index.html` with the application's HTML document and a `Cache-Control` header
that contains `no-cache`, so a browser revalidates it on every load and picks up a new deployment.
Production asset publishing is out of this requirement: like legacy, it uploads `index.html` with
`no-store`, which forbids caching altogether and so also makes every load pick up a new deployment
(see design.md, Observations).

#### Scenario: serves index.html with no-cache so new deployments are picked up
- **WHEN** a client requests `GET /index.html`
- **THEN** the response's `cache-control` header contains `no-cache`

### Requirement: SPA fallback documents are served no-cache

On the application's own client server (the test pod's gateway), a document request for an
application route (the root `/` or a client-side route opened by the browser) SHALL answer the
application's `index.html` document with a `Cache-Control` header that contains `no-cache`.
In production, like legacy, the gateway serves the `index.html` published with `no-store` (see
"App shell is served no-cache").

#### Scenario: serves SPA fallback routes with no-cache
- **WHEN** a client requests `GET /`
- **THEN** the response's `cache-control` header contains `no-cache`

#### Scenario: serves deep-link navigations with no-cache
- **WHEN** a browser navigates to `GET /sources` (request header `Sec-Fetch-Dest: document`)
- **THEN** the response is the application's HTML document
- **AND** its `cache-control` header contains `no-cache`

### Requirement: Web manifest

The application SHALL serve a web app manifest at `/manifest.webmanifest`, linked from the
document with `<link rel="manifest" href="manifest.webmanifest">`, with exactly the legacy JSON:
name "Learn Language", short name "Learn", `id`, `start_url` and `scope` `/`, display
`standalone`, orientation `portrait`, theme and background color `#6750A4`, and four PNG icons.

#### Scenario: Manifest content
- **WHEN** a client requests `GET /manifest.webmanifest`
- **THEN** the response is JSON with `name` "Learn Language", `short_name` "Learn", `description`
  "Spaced-repetition flashcards built from PDF sources with AI translations, audio, and contextual
  examples.", `id` "/", `start_url` "/", `scope` "/", `display` "standalone", `orientation`
  "portrait", `background_color` "#6750A4" and `theme_color` "#6750A4"
- **AND** `icons` lists, in order, `icons/icon-192.png` (192x192, `any`), `icons/icon-512.png`
  (512x512, `any`), `icons/icon-maskable-192.png` (192x192, `maskable`) and
  `icons/icon-maskable-512.png` (512x512, `maskable`), each of type `image/png`
- **AND** every listed icon is served at its path

#### Scenario: Document links the manifest and icons
- **WHEN** a client requests `GET /index.html`
- **THEN** the document's head links `manifest.webmanifest` (`rel="manifest"`), `favicon.png`
  (`rel="icon"`, `type="image/png"`) and `icons/apple-touch-icon.png` (`rel="apple-touch-icon"`)
- **AND** it has the meta tags `theme-color` "#6750A4", `mobile-web-app-capable` "yes",
  `apple-mobile-web-app-capable` "yes", `apple-mobile-web-app-title` "Learn Language" and
  `apple-mobile-web-app-status-bar-style` "default"

### Requirement: Web manifest is served no-cache

The application's own client server (the test pod's, standing in for the legacy client nginx)
SHALL answer `GET /manifest.webmanifest` with a `Cache-Control` header that contains `no-cache`.
Production asset publishing is out of this requirement: like legacy, it uploads the manifest with
`public, max-age=31536000, immutable` (see design.md, Observations).

#### Scenario: serves web manifest with no-cache
- **WHEN** a client requests `GET /manifest.webmanifest`
- **THEN** the response's `cache-control` header contains `no-cache`

### Requirement: Hashed bundles are cached long and immutable

Every script and stylesheet the document references SHALL be answered with a `Cache-Control`
header that contains `immutable` and allows caching for one year (`max-age=31536000`). Static
images and fonts SHALL be cached the same way.

#### Scenario: serves hashed bundles with long-lived immutable caching
- **WHEN** a client reads `GET /index.html` and collects every `src` or `href` attribute value
  ending in `.js` or `.css`
- **THEN** there is at least one such path
- **AND** requesting each of them at `/<path>` answers a `cache-control` header that contains
  `immutable`
- **AND** that `cache-control` header contains `max-age=31536000`
