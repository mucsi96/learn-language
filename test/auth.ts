// Identity: a real access token from the mock OIDC provider in the test pod,
// signed with its key and carrying the roles set in mock-oidc.json.
import { createHash, randomBytes } from "node:crypto";
import type { BrowserContext } from "@playwright/test";
import { pod } from "./pod.ts";

const issuer = `${pod.oidcUrl}/default`;
/** A client registered in mock-oidc.json; it decides the roles in the token. */
type OidcClient = { id: string; secret: string };

/** The owner, with the roles `readDecks` and `createDeck`. */
const owner: OidcClient = { id: "learn-language-e2e", secret: "learn-language-e2e-secret" };

/** A user with the role `createDeck` but not `readDecks`. */
export const withoutReadDecks: OidcClient = {
  id: "learn-language-e2e-without-read-decks",
  secret: "learn-language-e2e-without-read-decks-secret",
};
/** A user with the role `readDecks` but not `createDeck`. */
export const withoutCreateDeck: OidcClient = {
  id: "learn-language-e2e-without-create-deck",
  secret: "learn-language-e2e-without-create-deck-secret",
};
// Only compared by the mock; the helper never follows the redirect.
const redirectUri = "http://localhost/test";

/**
 * Runs the authorization code flow with PKCE, which the mock approves without
 * a login. The token has the roles mock-oidc.json gives `client`'s user,
 * by default the owner's.
 */
export async function getAccessToken(client: OidcClient = owner): Promise<string> {
  const verifier = randomBytes(32).toString("base64url");
  const authorize = new URL(`${issuer}/authorize`);
  authorize.search = new URLSearchParams({
    client_id: client.id,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid offline_access",
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    state: randomBytes(16).toString("hex"),
    nonce: randomBytes(16).toString("hex"),
  }).toString();
  const authorization = await fetch(authorize, { redirect: "manual" });
  const location = authorization.headers.get("location");
  const code = location && new URL(location).searchParams.get("code");
  if (!code) {
    throw new Error(`Mock OIDC authorize answered ${authorization.status} without a code`);
  }

  const tokens = await fetch(`${issuer}/token`, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: client.id,
      client_secret: client.secret,
      redirect_uri: redirectUri,
      code,
      code_verifier: verifier,
    }),
  });
  if (!tokens.ok) {
    throw new Error(`Mock OIDC token request failed: ${tokens.status}`);
  }
  const { access_token } = (await tokens.json()) as { access_token: string };
  return access_token;
}

const apiRoutes = "**/api/**";
const userInfoRoute = "**/oauth2/userinfo";

/**
 * Stands in for the gateway: adds a real token to every API request and
 * answers the profile, as the legacy suite's fixture does.
 */
export async function signIn(context: BrowserContext): Promise<void> {
  const token = await getAccessToken();
  await context.route(apiRoutes, (route) => {
    const request = route.request();
    return route.continue({
      headers: { ...request.headers(), authorization: `Bearer ${token}` },
    });
  });
  await context.route(userInfoRoute, (route) =>
    route.fulfill({
      json: { email: "test-user@example.com", additionalClaims: { name: "Test User" } },
    }),
  );
}

/** Removes the gateway stand-in, so the app is seen signed out. */
export async function signOut(context: BrowserContext): Promise<void> {
  await context.unroute(apiRoutes);
  await context.unroute(userInfoRoute);
}
