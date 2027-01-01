// Pictures of one or two colours, encoded here so tests can tell them apart by
// the colours the browser shows, a photo, and what is on pictures of a page.
import { crc32, deflateSync } from "node:zlib";
import type { Page } from "@playwright/test";

/** A picture as tests store it: its PNG bytes and the colour it shows, as computed styles write colours. */
export type Picture = { png: Buffer; color: string };

/** A PNG chunk: length, type, data and the CRC of type and data. */
function chunk(type: string, data: Buffer): Buffer {
  const typeAndData = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([length, typeAndData, crc]);
}

type Rgb = [red: number, green: number, blue: number];

const red: Rgb = [220, 0, 0];
const green: Rgb = [0, 160, 0];
const blue: Rgb = [0, 0, 220];

/** A row of `width` pixels, each with the colour that `colorAt` gives it, as a PNG stores it: after the filter type 0. */
const pixelRow = (width: number, colorAt: (x: number) => Rgb) =>
  Buffer.from([0, ...Array.from({ length: width }, (_, x) => colorAt(x)).flat()]);

/** A PNG of these rows, each `width` pixels wide. */
function png(width: number, rows: Buffer[]): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(rows.length, 4);
  header[8] = 8; // bits per channel
  header[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(Buffer.concat(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** `count` times the same row. */
const repeated = (count: number, row: Buffer) => Array.from({ length: count }, () => row);

/** The width and height in pixels that the header of a PNG, given as base64, states. */
export function pngSize(base64: string): { width: number; height: number } {
  const png = Buffer.from(base64, "base64");
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

/** A PNG of one RGB colour, `width`×`height` pixels large. */
function solidPicture(color: Rgb, width = 16, height = 16): Picture {
  return { png: png(width, repeated(height, pixelRow(width, () => color))), color: `rgb(${color.join(", ")})` };
}

export const greenPicture = solidPicture(green);
export const yellowPicture = solidPicture([240, 200, 0]);
export const redPicture = solidPicture(red);
export const bluePicture = solidPicture(blue);
/** A picture as large as a photo, 800 pixels wide and 600 pixels high. */
export const largePicture = solidPicture([160, 0, 200], 800, 600);
/** A PNG, `width`×`height` pixels large: its upper half is red, its lower half blue. */
const redAndBlueHalves = (width: number, height: number) =>
  png(
    width,
    [red, blue].flatMap((color) => repeated(height / 2, pixelRow(width, () => color))),
  );
/** A picture as large as a scanned page, 800 pixels wide and 1200 pixels high: its upper half is red, its lower half blue. */
export const redAboveBlue = { png: redAndBlueHalves(800, 1200), upper: redPicture.color, lower: bluePicture.color };
/** The same four times as wide and high, as large as a page scanned in every detail. */
export const hugeRedAboveBlue = () => redAndBlueHalves(3200, 4800);

/** A picture as large as a page scanned in detail, 2000 pixels wide and 3000 pixels high. */
export const hugePicture = () => solidPicture([160, 0, 200], 2000, 3000);

/** A GIF of a single pixel, whose colour is `color`. */
function gif(color: Rgb): Buffer {
  return Buffer.concat([
    Buffer.from("GIF89a", "ascii"),
    // 1×1 pixels large, with a table of two colours, of which the second is unused.
    Buffer.from("01000100" + "800000", "hex"),
    Buffer.from([...color, 0, 0, 0]),
    // The picture at 0, 0 and its compressed data: the first colour once.
    Buffer.from("2c" + "00000000" + "01000100" + "00" + "02" + "024401" + "00" + "3b", "hex"),
  ]);
}

export const yellowGif = gif([240, 200, 0]);
export const greenGif = gif(green);

/** The picture `png` in another format, encoded by the browser of `page`. */
export async function encodedAs(page: Page, type: "image/jpeg" | "image/webp", png: Buffer): Promise<Buffer> {
  const encoded = await page.evaluate(
    async ({ type, data }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      canvas.getContext("2d")!.drawImage(image, 0, 0);
      return canvas.toDataURL(type).split(",")[1];
    },
    { type, data: png.toString("base64") },
  );
  return Buffer.from(encoded, "base64");
}

/** A photo as a phone takes it, a JPEG of 3000 pixels wide and 4000 pixels high. The browser of `page` encodes it. */
export const phonePhoto = (page: Page) => encodedAs(page, "image/jpeg", solidPicture([160, 0, 200], 3000, 4000).png);

/** The picture `data` as a file of `size` bytes. Browsers ignore what follows a picture. */
export const paddedTo = (size: number, data: Buffer) => Buffer.concat([data, Buffer.alloc(size - data.length)]);

/**
 * A JPEG as a phone stores a photo taken sideways: 1200 pixels wide and 800 pixels high, with the note to turn it by 90
 * degrees clockwise. Its left half is `upper` and its right half blue, so upright it is `upper` above blue. The browser
 * of `page` encodes it.
 */
export async function sidewaysPhoto(page: Page, upper: "red" | "green" = "green"): Promise<Buffer> {
  const left = { red, green }[upper];
  const upperBesideBlue = png(1200, repeated(800, pixelRow(1200, (x) => (x < 600 ? left : blue))));
  const jpeg = await encodedAs(page, "image/jpeg", upperBesideBlue);
  // An Exif segment that holds nothing but the orientation (tag 0x0112) 6.
  const exif = Buffer.from(
    "ffe1" + "0022" + "457869660000" + "4d4d002a00000008" + "0001" + "0112000300000001" + "00060000" + "00000000",
    "hex",
  );
  // It goes right after the marker every JPEG starts with.
  return Buffer.concat([jpeg.subarray(0, 2), exif, jpeg.subarray(2)]);
}

/**
 * The size in pixels of a PNG, given as base64, and in which of the colours red, blue and black something is printed on
 * it. The browser of `page` decodes it.
 */
export function pictureContent(page: Page, png: string): Promise<{ width: number; height: number; colors: string[] }> {
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const { naturalWidth: width, naturalHeight: height } = image;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No 2D canvas");
    context.drawImage(image, 0, 0);
    const { data: channels } = context.getImageData(0, 0, width, height);
    const colors = new Set<string>();
    for (let i = 0; i < channels.length; i += 4) {
      const [red, green, blue] = channels.slice(i, i + 3);
      // Only full ink, as the edges of the print are blended with the paper.
      if (green > 40) continue;
      if (red > 215 && blue < 40) colors.add("red");
      if (blue > 215 && red < 40) colors.add("blue");
      if (red < 40 && blue < 40) colors.add("black");
    }
    return { width, height, colors: [...colors] };
  }, png);
}

/**
 * The size in pixels of a picture that a model got, and its colours at `points`, given in shares of its width and height,
 * in the form computed styles report colours. The browser of `page` decodes it.
 */
export function requestPicture(
  page: Page,
  { mimeType, data }: { mimeType: string; data: string },
  points: { x: number; y: number }[],
): Promise<{ width: number; height: number; colors: string[] }> {
  return page.evaluate(
    async ({ url, points }) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      const { naturalWidth: width, naturalHeight: height } = image;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("No 2D canvas");
      context.drawImage(image, 0, 0);
      const colors = points.map(({ x, y }) => {
        const [red, green, blue] = context.getImageData(x * (width - 1), y * (height - 1), 1, 1).data;
        return `rgb(${red}, ${green}, ${blue})`;
      });
      return { width, height, colors };
    },
    { url: `data:${mimeType};base64,${data}`, points },
  );
}
