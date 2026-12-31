// The way from the Sources page to a page of a PDF source, and what is printed there.
import type { Locator, Page } from "@playwright/test";

export const pageContent = (page: Page) => page.getByRole("region", { name: "Page content", exact: true });
export const pageText = (page: Page, text: string) => pageContent(page).getByText(text, { exact: true });

/** Opens the actions menu of the source named `name` on the Sources page shown. */
export async function openActionsMenu(page: Page, name: string): Promise<Locator> {
  await page.getByRole("button", { name: `Actions for ${name}`, exact: true }).click();
  return page.getByRole("menu");
}

/** Loads the Sources page and opens the actions menu of the source named `name`. */
export async function openActions(page: Page, name: string): Promise<Locator> {
  await page.goto("/sources");
  return openActionsMenu(page, name);
}

export const choosePages = (menu: Locator) => menu.getByRole("menuitem", { name: "Pages", exact: true }).click();

/** Loads the Sources page and chooses "Pages" in the actions menu of the source named `name`. */
export async function openPages(page: Page, name: string): Promise<void> {
  await choosePages(await openActions(page, name));
}
