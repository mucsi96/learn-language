import type { Page } from "@playwright/test";
import { expect, test } from "../fixtures.ts";

// The home page's one data request is the learner's profile.
const profileRequest = "**/oauth2/userinfo";

test("a failed request is reported", async ({ context, page }) => {
  await context.route(profileRequest, (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await page.goto("/");

  await expect(notifications(page).getByRole("listitem")).toHaveText(
    /^An error occurred\.\s*Service unavailable$/,
  );
});

const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ });
