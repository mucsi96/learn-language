// The billing alerts' own check: learners with only some of the usual permissions.
import { expect, test } from "vitest";
import { getAccessTokenWithoutRoles, getCreatorAccessToken } from "../auth.ts";
import { createBillingIssue } from "../db.ts";
import { pod } from "../pod.ts";

test("refuses learners who may neither read nor create decks", async () => {
  await createBillingIssue({ provider: "OPENAI", last: new Date("2026-03-05T13:30:00Z") });

  const response = await requestBillingIssues(await getAccessTokenWithoutRoles());

  expect(response.status).toBe(403);
  expect(await response.json()).toEqual({ error: "Forbidden" });
});

test("a learner who may only create decks sees and resolves trouble", async () => {
  const occurrenceId = "0b9c1f6e-3d52-4c1a-9a57-6f0e2d8b4c31";
  await createBillingIssue({ provider: "OPENAI", occurrenceId, last: new Date("2026-03-05T13:30:00Z") });
  const token = await getCreatorAccessToken();

  const seen = await requestBillingIssues(token);

  expect(seen.status).toBe(200);
  expect(await seen.json()).toEqual({
    canResolve: true,
    issues: [expect.objectContaining({ occurrenceId, provider: "OpenAI" })],
  });

  const resolved = await requestBillingIssues(token, { method: "DELETE", path: `/${occurrenceId}` });

  expect(resolved.status).toBe(200);
  expect(await resolved.json()).toEqual({ canResolve: true, issues: [] });
  expect(await (await requestBillingIssues(token)).json()).toEqual({ canResolve: true, issues: [] });
});

/** Sends a request about the billing alerts as the app sends it from its own site. */
function requestBillingIssues(token: string, { method = "GET", path = "" } = {}): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/provider-billing-issues${path}`, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
  });
}
