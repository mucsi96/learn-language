// Reads what the app shows, beyond what Playwright's assertions cover.
import { expect, type Locator, type Page } from "@playwright/test";

/**
 * One object per body row, keyed by the column headers, with each cell's
 * visible text. Found by role only: `columnheader`, then the rows that have
 * `cell`s. Use it with `expect.poll`, so the read retries until the list settles.
 * It never throws: `expect.poll` would fail at once instead of retrying, for
 * example when the headers are read while the list is still loading.
 */
export async function tableData(table: Locator): Promise<Record<string, string>[]> {
  const headers = (await table.getByRole("columnheader").allInnerTexts()).map((text) => text.trim());
  const rows = await table.getByRole("row").filter({ has: table.page().getByRole("cell") }).all();
  return Promise.all(
    rows.map(async (row) => {
      const cells = await row.getByRole("cell").allInnerTexts();
      return Object.fromEntries(cells.map((text, i) => [headers[i], text.trim()]));
    }),
  );
}

/**
 * The bytes an `<img>` shows from a `blob:` URL, once it has loaded. Legacy
 * `getImageContent`.
 */
export async function getImageContent(imageElement: Locator): Promise<Buffer> {
  await expect(imageElement).toBeVisible();
  await expect(imageElement).toHaveJSProperty("complete", true);
  await expect(imageElement).toHaveAttribute("src", /blob:/);

  const imageSrc = await imageElement.getAttribute("src");

  if (!imageSrc) {
    throw new Error("Image src attribute is null");
  }

  if (imageSrc.startsWith("blob:")) {
    // Use browser context to fetch blob and return as base64
    const base64Data = await imageElement.evaluate(async (el: HTMLImageElement) => {
      const response = await fetch(el.src);
      const blob = await response.blob();
      const arrayBuffer = await blob.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      let binary = "";
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]!);
      }
      return btoa(binary);
    });
    return Buffer.from(base64Data, "base64");
  } else {
    const response = await fetch(imageSrc);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.statusText}`);
    }
    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }
}

/** The average colour of an image's pixels, decoded in the page. Legacy `getImageColor`. */
export async function getImageColor(page: Page, data: Buffer): Promise<string> {
  const base64 = data.toString("base64");
  const mimeType = data[0] === 0xff ? "image/jpeg" : data[0] === 0x52 ? "image/webp" : "image/png";

  const { r, g, b, width, height } = await page.evaluate(
    async ({ base64, mimeType }) => {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Image failed to decode — likely corrupt"));
        img.src = `data:${mimeType};base64,${base64}`;
      });

      if (img.width === 0 || img.height === 0) {
        throw new Error(`Image has zero dimensions: ${img.width}x${img.height}`);
      }

      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, img.width, img.height).data;
      const totalPixels = img.width * img.height;
      let rSum = 0,
        gSum = 0,
        bSum = 0;
      for (let i = 0; i < imageData.length; i += 4) {
        rSum += imageData[i]!;
        gSum += imageData[i + 1]!;
        bSum += imageData[i + 2]!;
      }

      return {
        r: Math.round(rSum / totalPixels),
        g: Math.round(gSum / totalPixels),
        b: Math.round(bSum / totalPixels),
        width: img.width,
        height: img.height,
      };
    },
    { base64, mimeType },
  );

  if (width < 1 || height < 1) {
    throw new Error(`Image has invalid dimensions: ${width}x${height}`);
  }

  if (r > 180 && g > 180 && b < 120) return "yellow";
  if (r > 180 && g < 120) return "red";
  if (g > 80 && r < 120 && b < 120) return "green";
  if (b > 80 && r < 120 && g < 120) return "blue";
  throw new Error(`Unknown average color: rgb(${r}, ${g}, ${b}) in ${width}x${height} image`);
}

/** Checks that the page fits its viewport's width, so it doesn't scroll sideways. */
export async function expectNoSidewaysScrolling(page: Page): Promise<void> {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth))
    .toBeLessThanOrEqual(0);
}
