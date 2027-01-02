import { expect, test } from "../fixtures.ts";
import { openActions } from "../source-pages.ts";
import { chooseStories, collectionHeading, createOtherStories, storeGutesHaus, storyLink } from "../stories.ts";

test("the actions menu offers Stories", async ({ page }) => {
  await createOtherStories();
  await storeGutesHaus();

  const menu = await openActions(page, "Other stories");

  await expect(menu.getByRole("menuitem")).toHaveText(["Cards", "Stories", "Edit", "Delete"]);

  await chooseStories(menu);

  await expect(collectionHeading(page, "Other stories")).toBeVisible();
  await expect(storyLink(page, "Ein gutes Haus")).toBeVisible();
});
