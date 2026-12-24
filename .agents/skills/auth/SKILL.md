---
name: auth
description: Authentication and authorization. Use when changing route access, roles, the signed-in user in the client, auth config, gateway exclusions, or how tests sign in.
---

# Authentication

## Platform

- Provisioned in the p07 repository (`learn_language.tf`) with `mucsi96/k8s-modules`; routed by `mucsi96/k8s-helm-charts`.
- New roles, exclusions or secrets are p07 changes. List them in the proposal.

## Who holds what

- **Entra ID**: accounts, app assignments, tokens
- **oauth2-proxy (per app)**: Entra session and tokens in Redis; Traefik ForwardAuth
- **Browser**: only the `__Host-session` cookie (Secure, HttpOnly, SameSite=Lax, host-only)
- **Traefik**: asks the proxy, then routes documents to the client and `/api` to the server with `Authorization: Bearer <access token>`
- **Server**: stateless; verifies the bearer token on every request

## Token

- Entra v2 access token for `api://<api-client-id>/api-access`
- Issuer `https://login.microsoftonline.com/<tenant>/v2.0`
- Audience: API client ID
- `scp` contains `api-access`
- `roles`: `readDecks` (reads), `createDeck` (changes, API-token management)
- Only assigned users can sign in; roles authorize.

## Gateway routes

- **Documents**: no session → Entra login. There is no sign-in page in the app.
- **`/api/*`**:
  - Caller `Authorization` and identity headers stripped
  - Session token added
  - 401/403 without redirect
  - `Cache-Control: no-store`
- **`/oauth2/*`**: proxy only (`start`, `callback`, `sign_in`, `sign_out`, `userinfo`, `static`). Add no routes here.
- `/oauth2/sign_out` ends only this app's session.
- **Static assets**: public; never put user data in them.
- **Outside `/api`**: cluster-internal only.

## Client

- No OAuth/OIDC library, no MSAL, no tokens, no redirects
- Relative `/api/...` calls, no `Authorization` header
- Profile from `GET /oauth2/userinfo` (`email`, `preferredUsername`, `additionalClaims.name`), for display only
- No sign-in or sign-out controls
- Don't use the `spa-client-id` registration.
- Nothing auth-related in `localStorage` or `sessionStorage`
- Hiding UI by role is cosmetic; the server enforces roles.

## Server

- Implementation: `server-stack` ("Authentication", "CSRF")
- Verify signature (JWKS), issuer, audience, expiry, `nbf`, scope and role. The gateway is no excuse to skip any of these.
- Never trust `X-Auth-Request-*` or `X-Forwarded-*` headers.
- One extractor per role. A new role goes into p07 `register_api` first, and users must sign in again.
- Deployed config:
  - `AZURE_KEYVAULT_ENDPOINT`, workload identity (`learn-language-api-workload-identity`)
  - Secrets: `tenant-id`, `api-client-id`, `db-url`, `db-username`, `db-password`
- Test pod: `OIDC_ISSUER`, `API_CLIENT_ID` env vars
- Read other vault secrets (`token-encryption-key`, ...) only when a feature needs them.
- CSRF: reject cross-origin browser requests with `tower-sec-fetch`; no CSRF token.

## Routes without a session

- Only when a spec requires it.
- **Gateway exclusions** (exact method and path, in p07 `excluded_routes`):
  - `POST /api/dictionary`: KOReader dictionary plugin
  - `GET /api/known-cards`: known-cards export
  - App API tokens: random, encrypted with `token-encryption-key`, one scope each (`DICTIONARY`, `KNOWN_CARDS_EXPORT`), created by `createDeck` users
  - Authenticated by the route's own extractor; CSRF-exempt by exact path when a browser extension calls it
  - Never a prefix. Ship together with the p07 change.
- **`/internal/*`**: cluster-internal, no sign-in (e.g. `GET /internal/known-lemmas`). Never under `/api`, never public.

## Tests

- No oauth2-proxy in the test pod.
- Mock OIDC (`test/mock-oidc.json`) issues real RS256 tokens:
  - Issuer `http://localhost:8153/default`
  - Audience `mock-api-client-id`
  - `SCP` = `api-access`
  - Roles in `roles.owner`
- `ui` tests: `signIn(context)` / `signOut(context)` from `test/auth.ts` stand in for the gateway (bearer token on `/api/**`, `/oauth2/userinfo`).
- `api` tests: `getAccessToken()`; cover 401 (missing, malformed, bad signature, expired), 403 (scope, role) and cross-site requests.
- No test-only bypass in the server.

## Overrides

- Browser OAuth, tokens in the browser, silent refresh → gateway plus `/oauth2/userinfo`
- API sessions or login routes → stateless bearer verification
- CSRF tokens or double-submit cookies → Fetch Metadata check
- Trusting proxy identity headers → always verify the JWT
