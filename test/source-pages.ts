// The way from the Sources page to a page of a PDF source, and what is printed there.
import { expect, type FileChooser, type Locator, type Page } from "@playwright/test";

export const pageContent = (page: Page) => page.getByRole("region", { name: "Page content", exact: true });
export const pageText = (page: Page, text: string) => pageContent(page).getByText(text, { exact: true });
export const loadingPage = (page: Page) => page.getByRole("status", { name: "Loading page", exact: true });

/** The choice of the kind of cards made from the page, for sources that have several. */
export const cardTypeChoice = (page: Page) => page.getByRole("combobox", { name: "Card type", exact: true });

/** Checks that the choice "Card type" shows `cardType`. */
export const expectChosen = (page: Page, cardType: string) =>
  expect(cardTypeChoice(page).getByRole("option", { selected: true })).toHaveText(cardType);

/** Checks that the choice "Card type" shows `cardType` and cannot be changed. */
export async function expectLocked(page: Page, cardType: string): Promise<void> {
  await expectChosen(page, cardType);
  await expect(cardTypeChoice(page)).toBeDisabled();
}

/** Checks that the choice "Card type" shows `cardType` and can be changed. */
export async function expectUnlocked(page: Page, cardType: string): Promise<void> {
  await expectChosen(page, cardType);
  await expect(cardTypeChoice(page)).toBeEnabled();
}

/** The choice of the source's PDF, whose value is a file name. */
export const documentChoice = (page: Page) => page.getByRole("combobox", { name: "Document", exact: true });
export const previousPage = (page: Page) => page.getByRole("link", { name: "Previous page", exact: true });
export const pageField = (page: Page) => page.getByRole("spinbutton", { name: "Page", exact: true });
export const nextPage = (page: Page) => page.getByRole("link", { name: "Next page", exact: true });
export const viewAllCards = (page: Page) => page.getByRole("link", { name: "View all cards", exact: true });
export const addPdfButton = (page: Page) => page.getByRole("button", { name: "Add PDF document", exact: true });

/** Clicks "Add PDF" and gives the browser's file choice it opens. */
export async function openPdfChoice(page: Page): Promise<FileChooser> {
  const choosing = page.waitForEvent("filechooser");
  await addPdfButton(page).click();
  return choosing;
}

/** Clicks "Add PDF" and picks the file `pdf` named `fileName`. */
export async function pickPdf(page: Page, fileName: string, pdf: Buffer): Promise<void> {
  const choice = await openPdfChoice(page);
  await choice.setFiles({ name: fileName, mimeType: "application/pdf", buffer: pdf });
}

/** Enters `number` in the field "Page" and confirms it with Enter. */
export async function goToPage(page: Page, number: string): Promise<void> {
  await pageField(page).fill(number);
  await pageField(page).press("Enter");
}

/** How far down the window is scrolled, in pixels. */
export const scrolledDown = (page: Page) => page.evaluate(() => window.scrollY);

/** Scrolls down by 400 pixels, as with the mouse wheel. */
export async function scrollDown(page: Page): Promise<void> {
  await page.mouse.wheel(0, 400);
  await expect.poll(() => scrolledDown(page)).toBe(400);
}

/** Presses `key` on `control` after scrolling down by 400 pixels, which may leave it out of view. */
export async function scrollDownAndPress(page: Page, control: Locator, key: string): Promise<void> {
  await control.focus();
  await scrollDown(page);
  // Pressed on the page: pressing it on the control would scroll back to it.
  await page.keyboard.press(key);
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

/** Waits for a page of the source and for the name of the source, as selecting is offered only from then on. */
export async function expectPageOf(page: Page, sourceName: string): Promise<void> {
  await expect(page.getByRole("heading", { level: 1, name: sourceName, exact: true })).toBeVisible();
  await expect(pageContent(page)).toBeVisible();
}

/** Goes to the Sources page without loading the app anew. */
export async function goToSources(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Profile menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Sources", exact: true }).click();
}

/** Goes to the Sources page without loading the app anew and chooses "Pages" for the source named `name`. */
export async function goToPagesOf(page: Page, name: string): Promise<void> {
  await goToSources(page);
  await choosePages(await openActionsMenu(page, name));
  await expectPageOf(page, name);
}
