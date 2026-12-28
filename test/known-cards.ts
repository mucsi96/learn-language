// Asks for the known cards export as a tool outside the app does.
import { pod } from "./pod.ts";

export const knownCardsUrl = `${pod.baseUrl}/api/known-cards`;

/**
 * Requests the export with the API token `token`, or without any token. Nothing
 * else is sent: neither a sign-in nor the headers only a browser adds.
 */
export function requestKnownCards({ token }: { token?: string } = {}): Promise<Response> {
  return fetch(knownCardsUrl, { headers: token === undefined ? {} : { authorization: `Bearer ${token}` } });
}
