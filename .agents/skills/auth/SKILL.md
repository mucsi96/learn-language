---
name: auth
description: Learn Language's authentication model as production runs it today. Microsoft Entra ID sign-in through a per-app oauth2-proxy behind Traefik ForwardAuth, a server-side session cookie, a gateway-forwarded bearer token checked by the API (issuer, audience, `api-access` scope, `readDecks`/`createDeck` roles), CSRF expectations, separately authenticated machine routes and cluster-internal `/internal/*` endpoints. Use when adding or changing a route's access rules, anything the React client does about the signed-in user, the server's auth config, gateway exclusions or roles, or how e2e tests sign in. The Rust details are in `server-stack`, the test harness in `testing`.
---

# Authentication

Infrastructure is not in this repository. The p07 repository (`learn_language.tf`) provisions it from
the `mucsi96/k8s-modules` modules (`register_api`, `register_web`, `setup_app_forwardauth`,
`setup_app_base`), and the `mucsi96/k8s-helm-charts` charts route the requests (`oauth2-proxy-forwardauth`,
`rust-app`, `static-client-app`). This app adapts to that platform and doesn't change it. A
change that needs a new role, exclusion or secret is a p07 change and is listed in the proposal.

## Who holds what

| Party | Holds | Does |
| --- | --- | --- |
| Entra ID | the user's account and app assignments | issues ID, access and refresh tokens |
| Per-app oauth2-proxy (platform) | the Entra session and tokens, in Redis | signs in with a confidential Web client (code flow with PKCE), refreshes tokens, answers the ForwardAuth checks |
| Browser | only the `__Host-session` cookie (Secure, HttpOnly, SameSite=Lax, host-only, Path=/) | loads documents and calls `/api` on the app's own origin |
| Traefik | no state | asks the proxy before routing. Documents go to the static client, and `/api` goes to the server with `Authorization: Bearer <access token>` |
| Server | no session | verifies the bearer token on every request |

- Sessions are per app: each app hostname has its own proxy, Web registration and cookie secret, even
  though every app uses the same cookie name.
- The Web registration requires user assignment, so only assigned users can sign in. The proxy
  accepts any signed-in user, so roles in the access token are the authorization.
- The access token is a v2 token for the API registration (`api://<api-client-id>/api-access`): issuer
  `https://login.microsoftonline.com/<tenant>/v2.0`, audience the API's client ID, `scp` containing
  `api-access`, and `roles` with the user's app roles.

## Routes the gateway owns

- **Documents** (`/`, deep links): without a session the gateway starts the Entra login before any
  HTML is served, then returns to the requested URL. There is no public page and no sign-in screen in
  the app.
- **`/api/*`**: the gateway strips any caller-sent `Authorization` and identity headers. It adds the
  session's access token, or answers 401 (or 403) itself without a redirect. Responses get
  `Cache-Control: no-store`.
- **`/oauth2/*`**: the proxy owns `/oauth2/start`, `/oauth2/callback` (the registered redirect URI),
  `/oauth2/sign_in`, `/oauth2/sign_out`, `/oauth2/userinfo` and `/oauth2/static/*`. Don't add
  routes under `/oauth2`. `/oauth2/sign_out` ends only this app's session, not the Entra one, so
  opening a document afterwards can sign the user straight back in.
- **Static assets** are public and carry no credentials. Never put user data in them.
- **Paths outside `/api`** aren't routed from outside the cluster. They are cluster-internal (see
  below).

## The React client

- No OAuth or OIDC library, no MSAL, no token handling, no redirect logic. The browser never sees an
  access token. It calls relative `/api/...` URLs with cookies (same origin, the default) and no
  `Authorization` header.
- The signed-in user's display profile comes from `GET /oauth2/userinfo`. That JSON carries `email`
  (in this mode it is Entra's `preferred_username`), `preferredUsername` and
  `additionalClaims.name`. It is display data only. Never base an authorization decision on it in the
  client.
- No sign-in or sign-out controls, because sign-in is driven by the gateway. A legacy SPA
  registration (`spa-client-id`) still exists in p07 and is due for retirement. Don't use it.
- Don't store anything auth-related in `localStorage` or `sessionStorage`.
- Hiding UI that a role doesn't allow is a convenience. The server's role check is the rule.

## The server

The Rust implementation (`Auth::connect`, role extractors, 401 and 403 mapping, `SecFetchLayer`) is
specified in `server-stack` under "Authentication" and "CSRF". In terms of this model:

- Trust nothing about the caller except a token the server verifies itself: signature against the
  issuer's JWKS, issuer, audience, expiry and `nbf`, then the `api-access` scope and the route's role.
  Being behind the gateway is not a reason to skip any of it. Never read identity from
  `X-Auth-Request-*` or `X-Forwarded-*` headers.
- Roles come from the API registration in p07: `readDecks` for reads and `createDeck` for changes
  (the current app also uses `createDeck` for the API-token admin routes). One extractor per role. A
  new role is added in p07's `register_api` `roles` first, and users need a fresh sign-in to get it
  in their token.
- Config: in production `AZURE_KEYVAULT_ENDPOINT` is set and the server reads its app Key Vault
  through workload identity (service account `learn-language-api-workload-identity`, federated to the
  API registration). Secrets: `tenant-id` (gives the issuer), `api-client-id` (the audience), and
  `db-url`, `db-username` and `db-password`. Without `AZURE_KEYVAULT_ENDPOINT` it reads
  `OIDC_ISSUER` and `API_CLIENT_ID` from the environment (the test pod). The vault also holds
  `api-client-secret`, `spa-client-id`, `hostname` and `token-encryption-key`. Read a secret only
  when a feature needs it.
- **CSRF.** The session is a cookie and the gateway turns it into a bearer token, so a cross-site
  form or fetch would arrive authenticated. SameSite and CORS don't separate sibling apps on the same
  site, and OAuth callback state doesn't protect application mutations. The API rejects browser
  requests from another origin (`tower-sec-fetch`, see `server-stack`). There is no CSRF token, and
  the client sends nothing extra.

## Routes outside the session

Two kinds, both decided by the spec, never added as a shortcut:

- **Gateway exclusions.** An exact path and method that skips the session check, so the caller's own
  `Authorization` header reaches the server. They exist for clients without a browser session. p07
  lists them in `excluded_routes` of `learn_language_forward_auth`. Today: `POST /api/dictionary`
  (the KOReader dictionary plugin) and `GET /api/known-cards` (known-cards export). Both
  authenticate with the app's own API tokens: random, encrypted at rest with the
  `token-encryption-key` secret, each with one scope (`DICTIONARY` or `KNOWN_CARDS_EXPORT`), and
  created by a `createDeck` user. An excluded route authenticates in its own extractor and, when a
  browser extension calls it, is also exempted from the CSRF layer by exact path (`server-stack`). An
  exclusion is never a prefix and never makes a handler public. Adding or renaming one needs the p07
  change in the same rollout, or the route stays behind the session.
- **Cluster-internal endpoints** under `/internal/*` (for example `GET /internal/known-lemmas` for
  other apps in the cluster). They have no sign-in because only `/api` is routed from outside.
  Never serve them under `/api`, and never route `/internal` publicly.

## Tests

The test pod has no oauth2-proxy and no Redis. The shared chart's own suite covers the session
redirects, cookies and gateway policies. Here (details in `testing`):

- A mock OIDC provider (`test/mock-oidc.json`) issues real RS256 tokens for the fixed issuer
  `http://localhost:8153/default` and the audience `mock-api-client-id`. The scope comes from the
  container's `SCP` (`api-access`), and the roles come from `roles.owner` in `mock-oidc.json`. Add a
  role there when the first route needs it.
- `ui` tests stand in for the gateway: `signIn(context)` from `test/auth.ts` adds the bearer token to
  `/api/**` requests and answers `/oauth2/userinfo`. `signOut(context)` removes both. The browser
  never runs an OAuth flow.
- `api` tests send `getAccessToken()` themselves and cover what the stand-in hides: missing,
  malformed, wrongly signed or expired tokens (401), a missing scope or role (403), and cross-site
  requests.
- Never add a test-only bypass to the server. It always verifies a real token.

## Overrides

Where an installed skill suggests otherwise, this skill wins:

| Installed advice | Here instead |
| --- | --- |
| Browser OAuth (MSAL, `oidc-client`, auth-code with PKCE in the SPA), tokens in memory or storage, silent refresh | The gateway owns login and tokens. The client reads `/oauth2/userinfo` only |
| Session cookies, server-side sessions or login routes in the API | The API is stateless and verifies bearer tokens only |
| CSRF tokens or double-submit cookies | Fetch Metadata origin check (`server-stack` "CSRF") |
| Trusting a reverse proxy's identity headers | Verify the JWT in the server, always |
