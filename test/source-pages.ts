// The way from the Sources page to a page of a PDF source, and what is printed there.
import type { Locator, Page } from "@playwright/test";

export const pageContent = (page: Page) => page.getByRole("region", { name: "Page content", exact: true });
export const pageText = (page: Page, text: string) => pageContent(page).getByText(text, { exact: true });
export const loadingPage = (page: Page) => page.getByRole("status", { name: "Loading page", exact: true });

export const previousPage = (page: Page) => page.getByRole("link", { name: "Previous page", exact: true });
export const pageField = (page: Page) => page.getByRole("spinbutton", { name: "Page", exact: true });
export const nextPage = (page: Page) => page.getByRole("link", { name: "Next page", exact: true });
export const viewAllCards = (page: Page) => page.getByRole("link", { name: "View all cards", exact: true });

/** Enters `number` in the field "Page" and confirms it with Enter. */
export async function goToPage(page: Page, number: string): Promise<void> {
  await pageField(page).fill(number);
  await pageField(page).press("Enter");
}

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
