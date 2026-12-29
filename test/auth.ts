// Identity: a real access token from the mock OIDC provider in the test pod,
// signed with its key and carrying the roles set in mock-oidc.json.
import { createHash, randomBytes } from "node:crypto";
import type { BrowserContext } from "@playwright/test";
import { pod } from "./pod.ts";

const issuer = `${pod.oidcUrl}/default`;
/** A client registered in mock-oidc.json; the mock grants roles per client. */
type Client = { id: string; secret: string };

/** The learner's usual sign-in: may read and create decks. */
const learner: Client = { id: "learn-language-e2e", secret: "learn-language-e2e-secret" };
/** A sign-in that may read decks but not create them. */
const reader: Client = { id: "learn-language-e2e-reader", secret: "learn-language-e2e-reader-secret" };
/** A sign-in that may create decks but not read them. */
const creator: Client = { id: "learn-language-e2e-creator", secret: "learn-language-e2e-creator-secret" };
// Only compared by the mock; the helper never follows the redirect.
const redirectUri = "http://localhost/test";

/** A valid access token with the learner's roles, set in mock-oidc.json. */
export function getAccessToken(): Promise<string> {
  return requestAccessToken(learner);
}

/**
 * The mock's users, as mock-oidc.json lists them: Anna is the usual learner,
 * Ben another one with the same roles. A token's `sub` is its user's name here.
 */
export type User = "owner" | "ben";
export const anna: User = "owner";
export const ben: User = "ben";

/**
 * A valid access token of `user`: the mock signs in one user at a time, so it
 * is switched to `user` and back to the usual learner before this returns.
 */
export async function getAccessTokenOf(user: User): Promise<string> {
  await setOidcUser(user);
  try {
    return await getAccessToken();
  } finally {
    await setOidcUser(anna);
  }
}

/** A valid access token that may read decks but not create them. */
export function getReaderAccessToken(): Promise<string> {
  return requestAccessToken(reader);
}

/** A valid access token that may create decks but not read them. */
export function getCreatorAccessToken(): Promise<string> {
  return requestAccessToken(creator);
}

/**
 * Runs the authorization code flow with PKCE, which the mock approves without
 * a login. The token has the roles mock-oidc.json gives the owner for `client`.
 */
async function requestAccessToken(client: Client): Promise<string> {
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

/**
 * A valid access token that carries no roles: the mock issues it in its
 * `missing_api_role` mode, which is switched back off before this returns.
 */
export async function getAccessTokenWithoutRoles(): Promise<string> {
  await setOidcMode("missing_api_role");
  try {
    return await getAccessToken();
  } finally {
    await setOidcMode("normal");
  }
}

function setOidcMode(mode: "normal" | "missing_api_role"): Promise<void> {
  return controlOidc("mode", { mode });
}

/** Makes `user` the one the mock signs in; tokens issued before stay valid. */
function setOidcUser(user: User): Promise<void> {
  return controlOidc("reset", { user, mode: "normal" });
}

/** Posts `settings` to the mock's control endpoint `/test/<endpoint>`. */
async function controlOidc(endpoint: string, settings: Record<string, string>): Promise<void> {
  const response = await fetch(`${pod.oidcUrl}/test/${endpoint}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(settings),
  });
  if (!response.ok) {
    throw new Error(`Mock OIDC ${endpoint} change failed: ${response.status}`);
  }
}

const apiRoutes = "**/api/**";
const userInfoRoute = "**/oauth2/userinfo";

/**
 * Stands in for the gateway: adds a real token to every API request and
 * answers the profile.
 */
export async function signIn(context: BrowserContext): Promise<void> {
  await sendTokenWithApiRequests(context, await getAccessToken());
  await answerUserInfo(context, {
    email: "test-user@example.com",
    additionalClaims: { name: "Test User" },
  });
}

/** The profile the gateway answers for the signed-in learner. */
export type UserInfo = {
  email?: string;
  preferredUsername?: string;
  /** `given_name` is the learner's first name, `name` their full name. */
  additionalClaims?: { given_name?: string; name?: string };
};

/**
 * Makes the gateway stand-in answer the profile with `userInfo`, replacing
 * any earlier answer.
 */
export async function answerUserInfo(context: BrowserContext, userInfo: UserInfo): Promise<void> {
  await context.unroute(userInfoRoute);
  await context.route(userInfoRoute, (route) => route.fulfill({ json: userInfo }));
}

/** Removes the gateway stand-in, so the app is seen signed out. */
export async function signOut(context: BrowserContext): Promise<void> {
  await context.unroute(apiRoutes);
  await context.unroute(userInfoRoute);
}

/** Stands in for the gateway of `user`: every API request carries their token. */
export async function signInAs(context: BrowserContext, user: User): Promise<void> {
  await sendTokenWithApiRequests(context, await getAccessTokenOf(user));
}

/**
 * Stands in for the gateway of a learner who may read decks but not create
 * them: every API request carries the reader's token.
 */
export async function signInAsReader(context: BrowserContext): Promise<void> {
  await sendTokenWithApiRequests(context, await getReaderAccessToken());
}

/**
 * Stands in for the gateway of a learner who is signed in but has no roles:
 * every API request carries a valid token without roles.
 */
export async function signInWithoutRoles(context: BrowserContext): Promise<void> {
  await sendTokenWithApiRequests(context, await getAccessTokenWithoutRoles());
}

/** Adds `token` to every API request, replacing any token added before. */
async function sendTokenWithApiRequests(context: BrowserContext, token: string): Promise<void> {
  await context.unroute(apiRoutes);
  await context.route(apiRoutes, (route) => {
    const request = route.request();
    return route.continue({
      headers: { ...request.headers(), authorization: `Bearer ${token}` },
    });
  });
}
