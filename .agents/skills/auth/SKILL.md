---
name: auth
description: Authentication and roles. Use when setting a route's access, showing the signed-in user, adding a role, or adding a route outside the gateway session.
---

# Authentication

A per-app gateway owns sign-in: oauth2-proxy behind Traefik ForwardAuth, holding the Entra ID session.

- The browser holds only the `__Host-session` cookie.
- The server is stateless and checks a bearer token on every request.
- The platform is provisioned in the p07 repository (`learn_language.tf`). A new role, gateway exclusion or vault secret is a p07 change; list it in the proposal.

## Gateway routes

- **Documents**: the gateway signs the user in before serving any page.
- **`/api/*`**:
  - The gateway replaces the caller's `Authorization` and identity headers with `Bearer <access token>`.
  - It answers 401/403 itself, with no redirect.
  - Responses carry `Cache-Control: no-store`.
- **`/oauth2/*`** belongs to the proxy: `start`, `callback`, `sign_in`, `sign_out` (ends this app's session only), `userinfo`, `static`.
- **Static assets** are public, so they hold no user data.
- **Everything else** is reachable only inside the cluster.

## Access token

- Entra v2 token for `api://<api-client-id>/api-access`
- Issuer: `https://login.microsoftonline.com/<tenant>/v2.0`
- Audience: the API client ID
- `scp` contains `api-access`
- `roles`:
  - `readDecks` for reads
  - `createDeck` for changes, including API-token management
- To add a role, declare it in p07 `register_api` and grant it to the test user in `test/mock-oidc.json` (`roles.owner`). Users get it at their next sign-in.

## Server

- Verify tokens as described in `server-stack` "Authentication". Identity comes only from the verified token.
- CSRF protection follows `server-stack` "CSRF": `/api` accepts only same-origin Fetch Metadata, so a request without it is rejected too.
- Use one role extractor per role.
- Vault secrets beyond what `config.rs` reads: `token-encryption-key` (API tokens) and `hostname`.

## Client

- Call relative `/api/...` URLs; the session cookie goes with them.
- Read the signed-in user from `GET /oauth2/userinfo` (`email`, `preferredUsername`, `additionalClaims.name`), for display only.
- Sign-in, sign-out and tokens belong to the gateway. The client holds no token and needs no auth library or auth storage.
- Hiding UI by role is cosmetic; the server enforces roles.

## Routes outside the session

Add one only when a spec requires it.

- **Gateway exclusion**:
  - An exact method and path in p07 `excluded_routes`. Ship it together with the p07 change.
  - Exclusions:
    - `POST /api/dictionary` (KOReader dictionary plugin)
    - `GET /api/known-cards` (known-cards export)
  - These routes authenticate with the app's API tokens:
    - random, encrypted with `token-encryption-key`
    - one scope each (`DICTIONARY`, `KNOWN_CARDS_EXPORT`)
    - created by `createDeck` users
  - The route verifies the token in its own extractor, and its exact path is exempt from the CSRF layer.
- **`/internal/*`**: cluster-internal and served without sign-in, e.g. `GET /internal/known-lemmas`. These routes stay outside `/api`.

## Overrides

Where an installed skill suggests:

- browser OAuth or tokens in the client → the gateway and `/oauth2/userinfo`
- API sessions or login routes → stateless bearer verification
- CSRF tokens → the Fetch Metadata check
- trusting proxy identity headers → verifying the JWT
