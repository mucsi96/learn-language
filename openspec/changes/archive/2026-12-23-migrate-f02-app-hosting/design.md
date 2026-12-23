# Design

## Context

See proposal.md (Why) and `specs/app-hosting/spec.md` for the behavior. The walking skeleton
builds the client with Vite (`base: "./"`, hashed bundles under `client/dist/assets/`) and serves
`client/dist` in the test pod with a plain nginx (`test/nginx.conf`) behind Traefik
(`test/traefik-routes.yaml`). In production the build is published to Blob storage by
`.github/workflows/pipeline.yml` (bundles `public, max-age=31536000, immutable`, `index.html`
`no-store`) behind the platform gateway, exactly as the legacy pipeline does.

What the skeleton has today:

- The Traefik `document` router answers `GET`/`HEAD` of `/`, `/index.html` and every browser
  document request (`Sec-Fetch-Dest: document` or `Accept: text/html`) with `/index.html` and
  `Cache-Control: private, no-cache, no-store`. So index.html and SPA documents already satisfy
  the first two requirements; this change only ports their tests.
- `test/nginx.conf` sets no cache header on any file, so the bundles have no `immutable`.
- There is no `client/public/`, no manifest, no icons and no PWA head in `client/index.html`.

## Legacy reference

| Behavior | Legacy source |
| --- | --- |
| Static files matching `\.(js\|css\|png\|jpg\|jpeg\|gif\|ico\|svg\|woff\|woff2\|ttf\|eot)$` (case-insensitive): `expires 1y` (`Cache-Control: max-age=31536000` and `Expires`) plus `add_header Cache-Control "public, immutable"`, `try_files $uri =404` | `client/nginx.conf` |
| `location = /index.html { expires -1; }` and `location = /manifest.webmanifest { expires -1; }` → `Cache-Control: no-cache` (with a past `Expires`) | `client/nginx.conf` |
| `location = /` rewrites to `/index.html`; every other path `try_files $uri =404` | `client/nginx.conf` |
| Security headers `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `X-XSS-Protection: 1; mode=block`; gzip; kube-probe requests not logged; `stub_status` on 8033 | `client/nginx.conf` (test pod only, see Observations) |
| Test pod routing: `/api` → server; paths ending in `.<ext>` → client as is; every other path → `replacePath /index.html` (the SPA fallback) | `test/traefik-routes.yaml` |
| Manifest JSON (name "Learn Language", short_name "Learn", description, `id`/`start_url`/`scope` "/", `standalone`, `portrait`, `#6750A4` colors, 4 icons) | `client/public/manifest.webmanifest` |
| Icons and favicons copied as is to the build root (`assets: [{ glob: "**/*", input: "public" }]`) | `client/public/icons/*`, `client/public/favicon.png`, `client/public/favicon.ico`, `client/angular.json` |
| Document head: `<base href="/">`, `viewport` "width=device-width, initial-scale=1, viewport-fit=cover", `theme-color` "#6750A4", `mobile-web-app-capable` "yes", `apple-mobile-web-app-capable` "yes", `apple-mobile-web-app-title` "Learn Language", `apple-mobile-web-app-status-bar-style` "default", `<link rel="manifest" href="manifest.webmanifest">`, `<link rel="icon" type="image/png" href="favicon.png">`, `<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">` | `client/src/index.html` |
| Production publish: assets container `public, max-age=31536000, immutable` (manifest included, `application/manifest+json`), `$web/index.html` `no-store` | `.github/workflows/pipeline.yml` (step "Publish client assets then document") |

No tables or columns are involved.

## Goals / Non-Goals

**Goals:** the cache headers and the web manifest as specified, with the four legacy caching tests
ported.

**Non-Goals:** readiness and liveness probing (F60), a service worker (the legacy app has none),
production gateway or Blob publishing changes (the target pipeline already matches the legacy one).

## Target design

### Client

- `client/public/` (new; Vite copies it unchanged to the root of `client/dist`): copy
  byte for byte from the legacy `client/public/`: `manifest.webmanifest`, `favicon.png`,
  `favicon.ico`, `icons/app-icon.svg`, `icons/apple-touch-icon.png`, `icons/icon-192.png`,
  `icons/icon-512.png`, `icons/icon-maskable-192.png`, `icons/icon-maskable-512.png`.
- `client/index.html`: add the legacy head tags listed above (theme-color, the three
  `*-web-app-*` meta tags, the manifest, icon and apple-touch-icon links) and take the legacy
  viewport value (`width=device-width, initial-scale=1, viewport-fit=cover`). The links stay
  relative to `<base href="/">` so the built document links `manifest.webmanifest`, `favicon.png`
  and `icons/apple-touch-icon.png` as the legacy one does (if Vite rewrites them, the built
  references must still resolve to those root paths). `scripts/prepare-client.mjs` already moves
  these links to the asset origin and keeps the manifest's navigation fields on the app origin,
  so publishing needs no change.

### Test pod (`test/nginx.conf`)

It stands in for Blob storage, so it gets the legacy client server's cache rules:

```nginx
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
    add_header Cache-Control "public, max-age=31536000, immutable";
    try_files $uri =404;
}

location = /manifest.webmanifest {
    add_header Cache-Control "no-cache";
    try_files $uri =404;
}
```

One header with the same value the production Blob upload sets, instead of the legacy pair
(`expires 1y` plus `public, immutable`): the caching meaning is identical and the test pod then
matches production. `/index.html` and `/` keep going through the Traefik `document` router, whose
`private, no-cache, no-store` already contains `no-cache`; the nginx `location /` stays. No
change to `test/traefik-routes.yaml` or `test/test-pod.yaml` (the pod mounts `test/nginx.conf`
already).

### Tests

`test/tests/caching.api.test.ts` (Vitest, Node): caching headers are "HTTP details the UI hides",
which the testing skill puts in `api` tests. Each test calls `fetch` on `${pod.baseUrl}<path>`
and asserts `response.headers.get("cache-control")` with `toContain`, exactly as the legacy
`response.headers()['cache-control']` assertion. No database data is needed (`api-setup.ts` still
resets state). `fetch` sends `Accept: */*` like Playwright's `request`, so `/manifest.webmanifest`
and the bundles reach nginx through the `client` router, and `/` and `/index.html` the
`document` router.

## Test port plan

| Legacy test (`test/tests/caching.spec.ts`) | Target test | Notes |
| --- | --- | --- |
| "serves index.html with no-cache so new deployments are picked up" | `test/tests/caching.api.test.ts` | `fetch(${pod.baseUrl}/index.html)`; `toContain("no-cache")` |
| "serves SPA fallback routes with no-cache" | same file | `fetch(${pod.baseUrl}/)`; `toContain("no-cache")` |
| "serves web manifest with no-cache" | same file | `fetch(${pod.baseUrl}/manifest.webmanifest)`; `toContain("no-cache")` |
| "serves hashed bundles with long-lived immutable caching" | same file | same regex `/(?:src\|href)="([^"]+\.(?:js\|css))"/g` on the `/index.html` text, `expect(bundlePaths.length).toBeGreaterThan(0)`, `fetch(${pod.baseUrl}/${path})` for each, every header `toContain("immutable")`, plus an added `toContain("max-age=31536000")` on each so a shortened lifetime cannot pass (stricter than legacy, never looser) |

Added tests for the spec's untested scenarios, in the same file: "serves deep-link navigations
with no-cache" (`/sources` with `Sec-Fetch-Dest: document`: `text/html` body containing
`<div id="root">`, `no-cache`), "serves the legacy web manifest" (exact manifest JSON with
`toEqual`, each icon answers `200`) and "links the manifest and icons from the document" (the
head tags of the spec, read from the `/index.html` text). No data helpers are needed.

## Observations

- **Production manifest caching differs from the tested behavior (kept).** The legacy pipeline
  uploads `manifest.webmanifest` to the assets container with `public, max-age=31536000,
  immutable`, and `prepare-client.mjs` points the document's manifest link at the asset origin,
  so in production the manifest is cached for a year, while the legacy client nginx (used only by
  the test pod) serves `/manifest.webmanifest` `no-cache` and the test asserts that. The target
  pipeline publishes it exactly as the legacy pipeline does; this change does not touch it. The
  spec's "Web manifest is served no-cache" requirement is therefore scoped to the application's
  own client server (the test pod) and states the production publishing explicitly, so the SHALL
  matches what is deployed. Changing the production upload policy would be a behavior change, not
  a port, and is left to the owner after cutover.
- **SPA fallback scope.** The legacy test pod rewrites every extension-less path to
  `/index.html` whatever the request's `Accept`; the target's Traefik routes (mirroring the
  production gateway) do so only for document requests (`Sec-Fetch-Dest: document` or
  `Accept: text/html`) and `/`, `/index.html`. Browsers always send those headers on navigation,
  so users see no difference; a non-browser `GET /sources` with `Accept: */*` answers `404` in
  the target. The legacy test only requests `/`. Kept as the skeleton has it.
- **Header shape.** Legacy nginx sends two `Cache-Control` headers for static files
  (`max-age=31536000` and `public, immutable`) plus `Expires`, and `no-cache` plus a past `Expires`
  for index.html and the manifest. The target sends one combined header and no `Expires`; the
  directives are the same.
- **`index.html` header value.** In the legacy test pod `/` and `/index.html` answer nginx's
  `no-cache`; in the target test pod they answer the Traefik document route's
  `private, no-cache, no-store` (production publishes `index.html` `no-store` behind the gateway,
  in both). Both test pods' values contain `no-cache`.
- **Untested legacy client-server details left out:** the security headers, gzip, the kube-probe
  log filter and `stub_status` of the legacy nginx exist only in the test pod (production serves
  the client from Blob storage behind the gateway), so they are not user-observable and are not
  ported.
- **Hard-coded colors.** The manifest and `theme-color` keep the legacy `#6750A4` byte for byte
  (installed-app data, not styling), even though the target UI takes its colors from DESIGN.md.
- **Static images cached immutable.** Like legacy, the extension rule also gives the unhashed
  icons and favicons a one-year immutable cache. Kept.
- **Left to later items:** readiness and liveness probes (F60).
