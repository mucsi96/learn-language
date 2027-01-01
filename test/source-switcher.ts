// The header's source switcher, which leads from the page of one source to that of another.
import type { Page } from "@playwright/test";

/** The header's source switcher button named `name`. */
export const switcher = (page: Page, name: string) =>
  page.getByRole("banner").getByRole("button", { name, exact: true });
/** The switcher's menu entry named `name`. */
export const entry = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });
/** What stands in for the switcher until the sources are known. */
export const placeholder = (page: Page) =>
  page.getByRole("banner").getByRole("status", { name: "Loading sources", exact: true });

/** Opens the switcher of the source named `current` and chooses the source named `chosen`. */
export async function switchTo(page: Page, current: string, chosen: string): Promise<void> {
  await switcher(page, current).click();
  await entry(page, chosen).click();
}
