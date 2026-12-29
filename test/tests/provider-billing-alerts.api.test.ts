// The billing alerts' own check: learners without the needed permission.
import { expect, test } from "vitest";
import { getAccessTokenWithoutRoles } from "../auth.ts";
import { createBillingIssue } from "../db.ts";
import { pod } from "../pod.ts";

test("refuses learners who may neither read nor create decks", async () => {
  await createBillingIssue({ provider: "OPENAI", last: new Date("2026-03-05T13:30:00Z") });

  // As the app sends it from its own site.
  const response = await fetch(`${pod.baseUrl}/api/provider-billing-issues`, {
    headers: {
      authorization: `Bearer ${await getAccessTokenWithoutRoles()}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
  });

  expect(response.status).toBe(403);
  expect(await response.json()).toEqual({ error: "Forbidden" });
});
