// Reads what the app shows, beyond what Playwright's assertions cover.
import { expect, type Locator, type Page } from "@playwright/test";

/**
 * One object per body row, keyed by the column headers, with each cell's
 * visible text. Columns whose header has no text, such as a selection column,
 * are left out. Found by role only: `columnheader`, then the rows that have
 * `cell`s. Use it with `expect.poll`, so the read retries until the list settles.
 * It never throws: `expect.poll` would fail at once instead of retrying, for
 * example when the headers are read while the list is still loading.
 * All body cells are read in one call, so a table of hundreds of rows is read
 * well within one poll, and split into rows by the number of headers.
 */
export async function tableData(table: Locator): Promise<Record<string, string>[]> {
  const headers = (await table.getByRole("columnheader").allInnerTexts()).map((text) => text.trim());
  const cells = await table
    .getByRole("row")
    .filter({ has: table.page().getByRole("cell") })
    .getByRole("cell")
    .allInnerTexts();
  if (headers.length === 0) return [];
  return Array.from({ length: Math.ceil(cells.length / headers.length) }, (_, row) =>
    Object.fromEntries(
      cells
        .slice(row * headers.length, (row + 1) * headers.length)
        .flatMap((text, i) => (headers[i] ? [[headers[i], text.trim()]] : [])),
    ),
  );
}

/** The rows of `tableData`, from top to bottom, with only the columns `names`. */
export async function tableColumns(table: Locator, names: string[]): Promise<Record<string, string>[]> {
  const rows = await tableData(table);
  return rows.map((row) => Object.fromEntries(names.map((name) => [name, row[name]])));
}

/** The direction of every column header that shows one, by the header's name. */
export async function sortDirections(table: Locator): Promise<Record<string, string>> {
  const directions = await table
    .getByRole("columnheader")
    .evaluateAll((headers) =>
      headers.map((header) => [header.textContent.trim(), header.getAttribute("aria-sort")] as const),
    );
  return Object.fromEntries(directions.flatMap(([name, direction]) => (direction ? [[name, direction]] : [])));
}

/** Chooses the option in a filter that takes a single choice. */
export async function chooseOption(page: Page, filter: Locator, option: string): Promise<void> {
  await filter.click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

/** The visible text of an element, one entry per line. */
export async function textLines(container: Locator): Promise<string[]> {
  return lines(await container.innerText());
}

/** Visible text as its non-empty lines; paragraphs in `innerText` leave blank lines between them. */
function lines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * The fixed-offset time zone whose local hour is `hour` right now, and how many
 * hours its clock is ahead of UTC. Offsets from -12 to +14 cover every UTC hour.
 */
export function timeZoneWhereItIs(hour: number): { timezoneId: string; utcOffsetHours: number } {
  const ahead = (((hour - new Date().getUTCHours()) % 24) + 24) % 24;
  const utcOffsetHours = ahead > 14 ? ahead - 24 : ahead;
  // Etc zones name the offset with the opposite sign: Etc/GMT-2 is two hours ahead of UTC.
  const sign = utcOffsetHours > 0 ? "-" : "+";
  const timezoneId = utcOffsetHours === 0 ? "Etc/GMT" : `Etc/GMT${sign}${Math.abs(utcOffsetHours)}`;
  return { timezoneId, utcOffsetHours };
}

/** Goes to the address within the running app: loading it afresh would forget the list shown before. */
export async function goWithinApp(page: Page, path: string): Promise<void> {
  await page.evaluate((path) => {
    window.history.pushState(null, "", path);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, path);
}

/** Holds back what the page asks for from now on at addresses like `url`, until the returned function is called. */
export async function holdBack(page: Page, url: string): Promise<() => void> {
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route(url, async (route) => {
    await answering;
    await route.fallback();
  });
  return answer;
}

/** Holds back the cards the Cards page asks for from now on, until the returned function is called. */
export const holdBackCards = (page: Page) => holdBack(page, "**/api/cards?*");

/** Checks that the Cards page waits for the held back cards instead of showing an outdated list. */
export async function expectNoOutdatedList(page: Page): Promise<void> {
  await expect(page.getByRole("status", { name: "Loading cards", exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "Cards", exact: true })).toHaveCount(0);
}

/** The UI Events key value of each coloured key of a remote control. */
const remoteKeys = {
  Red: "ColorF0Red",
  Green: "ColorF1Green",
  Yellow: "ColorF2Yellow",
  Blue: "ColorF3Blue",
} as const;

/**
 * Presses a coloured key of a remote control. Playwright's keyboard has no such
 * keys, so the key is dispatched as the browser delivers it: a bubbling
 * `keydown` and `keyup` on the focused element.
 */
export async function pressRemoteKey(page: Page, color: keyof typeof remoteKeys): Promise<void> {
  await page.evaluate((key) => {
    const target = document.activeElement ?? document.body;
    for (const type of ["keydown", "keyup"]) {
      target.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }));
    }
  }, remoteKeys[color]);
}

/**
 * Checks that the page fits its viewport's width, so it doesn't scroll
 * sideways, neither as a whole nor in its main area, which scrolls by itself on
 * the study page. An open dialog hides the main area from assistive technology.
 */
export async function expectNoSidewaysScrolling(page: Page): Promise<void> {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth))
    .toBeLessThanOrEqual(0);
  await expect
    .poll(() => page.getByRole("main", { includeHidden: true }).evaluate((main) => main.scrollWidth - main.clientWidth))
    .toBeLessThanOrEqual(0);
}

/** Checks that neither the open dialog nor a part of it that scrolls does so sideways. */
export async function expectNoSidewaysScrollingIn(dialog: Locator): Promise<void> {
  await expect
    .poll(() =>
      dialog.evaluate((element) =>
        [element, ...element.querySelectorAll("*")]
          .filter((part) => getComputedStyle(part).overflowX !== "visible")
          // Text only for assistive technology is clipped to a single pixel.
          .filter((part) => part.clientWidth > 1 && part.scrollWidth > part.clientWidth)
          .map((part) => part.textContent),
      ),
    )
    .toEqual([]);
}

/** Checks that each of `elements` is shown between the left and right edges of the screen. */
export async function expectWithinScreenWidth(page: Page, elements: Locator[]): Promise<void> {
  for (const element of elements) {
    await expect(element).toBeVisible();
    const { left, right } = await edges(element);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
}

/**
 * Checks that all of `texts` can be read at the same moment: each is fully
 * opaque and nothing covers its centre. Playwright's own visibility also holds
 * for text that is transparent or behind something else.
 */
export async function expectReadableTogether(texts: Locator[]): Promise<void> {
  await expect
    .poll(async () => (await Promise.all(texts.map(isReadable))).every(Boolean))
    .toBe(true);
}

/** Whether the one element `text` finds is opaque, as are all around it, and on top at its centre. */
async function isReadable(text: Locator): Promise<boolean> {
  return text.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    const onTop = document.elementFromPoint(left + width / 2, top + height / 2);
    const opaque = (part: Element | null): boolean =>
      part === null || (getComputedStyle(part).opacity === "1" && opaque(part.parentElement));
    return element.contains(onTop) && opaque(element);
  });
}

/** Checks that the page is exactly as wide and as high as the screen, and has not scrolled. */
export async function expectPageFillsScreen(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const { scrollWidth, scrollHeight } = document.documentElement;
        return { width: scrollWidth, height: scrollHeight, scrolledX: window.scrollX, scrolledY: window.scrollY };
      }),
    )
    .toEqual({ ...page.viewportSize(), scrolledX: 0, scrolledY: 0 });
}

/** Where `locator` is on the page, with its right and bottom edges. */
export async function edges(locator: Locator) {
  const { x, y, width, height } = (await locator.boundingBox())!;
  return { left: x, top: y, right: x + width, bottom: y + height, width };
}

/** How high `locator` is in proportion to its width. */
export async function heightToWidth(locator: Locator): Promise<number> {
  const { top, bottom, width } = await edges(locator);
  return (bottom - top) / width;
}

/**
 * Makes the device keep `areas` of the screen for itself, in pixels from each
 * edge, as for a status bar, a camera cutout or a home bar. It lasts for the
 * test, whatever page or screen size follows.
 */
export async function keepScreenAreas(
  page: Page,
  areas: { top?: number; right?: number; bottom?: number; left?: number },
): Promise<void> {
  const devTools = await page.context().newCDPSession(page);
  await devTools.send("Emulation.setSafeAreaInsetsOverride", {
    insets: { top: 0, right: 0, bottom: 0, left: 0, ...areas },
  });
}

/**
 * The colour the theme variable `name` (such as `--primary`) resolves to in
 * the page, in the form computed styles report colours.
 */
export async function themeColor(page: Page, name: string): Promise<string> {
  return page.evaluate((variable) => {
    const probe = document.createElement("div");
    probe.style.backgroundColor = `var(${variable})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  }, name);
}

/**
 * The colour of the picture `img` as the browser decoded it, in the form
 * computed styles report colours: at its centre, or at the point `at`, given in
 * shares of its width and height. Waits until the picture is loaded.
 */
export async function pictureColor(img: Locator, at = { x: 0.5, y: 0.5 }): Promise<string> {
  await expect
    .poll(() => img.evaluate((picture: HTMLImageElement) => picture.complete && picture.naturalWidth > 0))
    .toBe(true);
  return img.evaluate((picture: HTMLImageElement, at) => {
    const canvas = document.createElement("canvas");
    canvas.width = picture.naturalWidth;
    canvas.height = picture.naturalHeight;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No 2D canvas");
    context.drawImage(picture, 0, 0);
    const [red, green, blue] = context.getImageData(canvas.width * at.x, canvas.height * at.y, 1, 1).data;
    return `rgb(${red}, ${green}, ${blue})`;
  }, at);
}

/**
 * The red, green and blue channels (0-1) of a colour as computed styles report
 * it: `rgb(r, g, b)` or, for a colour mixed in sRGB, `color(srgb r g b)`.
 */
function channels(color: string): [number, number, number] {
  const rgb = color.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
  if (rgb) return [Number(rgb[1]) / 255, Number(rgb[2]) / 255, Number(rgb[3]) / 255];
  const srgb = color.match(/^color\(srgb\s+([\d.e-]+)\s+([\d.e-]+)\s+([\d.e-]+)/);
  if (srgb) return [Number(srgb[1]), Number(srgb[2]), Number(srgb[3])];
  throw new Error(`Unsupported colour: ${color}`);
}

/** The hue of a computed colour, in degrees from 0 (red) to 360. */
export function hueOf(color: string): number {
  const [red, green, blue] = channels(color);
  const max = Math.max(red, green, blue);
  const delta = max - Math.min(red, green, blue);
  if (delta === 0) return 0;
  const sector =
    max === red ? ((green - blue) / delta + 6) % 6 : max === green ? (blue - red) / delta + 2 : (red - green) / delta + 4;
  return sector * 60;
}

/** The HSL saturation of a computed colour, in percent. */
export function saturationOf(color: string): number {
  const [red, green, blue] = channels(color);
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  if (max === min) return 0;
  return ((max - min) / (1 - Math.abs(2 * lightness - 1))) * 100;
}

/** Checks that `counts` are on one line, each to the right of the one before. */
export async function expectLeftToRight(counts: Locator): Promise<void> {
  const places = await Promise.all((await counts.all()).map(edges));
  for (const [i, place] of places.slice(1).entries()) {
    expect(place.top).toBe(places[i].top);
    expect(place.left).toBeGreaterThanOrEqual(places[i].right);
  }
}

/** Selects the first `words` in `field`, as a learner would with the mouse. */
export async function selectWords(field: Locator, words: string): Promise<void> {
  await expect(field).toHaveValue(new RegExp(words));
  await field.evaluate((input: HTMLTextAreaElement, words) => {
    const start = input.value.indexOf(words);
    input.focus();
    input.setSelectionRange(start, start + words.length);
  }, words);
}
