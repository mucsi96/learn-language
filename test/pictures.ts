// Small solid-colour PNG pictures, encoded here so tests can tell them apart
// by the colour the browser shows.
import { crc32, deflateSync } from "node:zlib";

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

/** A PNG of one RGB colour, `width`×`height` pixels large. */
function solidPicture(red: number, green: number, blue: number, width = 16, height = 16): Picture {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bits per channel
  header[9] = 2; // RGB
  // Each row: filter type 0, then its pixels.
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: width }, () => [red, green, blue]).flat())]);
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(Buffer.concat(Array.from({ length: height }, () => row)))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  return { png, color: `rgb(${red}, ${green}, ${blue})` };
}

export const greenPicture = solidPicture(0, 160, 0);
export const yellowPicture = solidPicture(240, 200, 0);
export const redPicture = solidPicture(220, 0, 0);
export const bluePicture = solidPicture(0, 0, 220);
/** A picture as large as a photo, 800 pixels wide and 600 pixels high. */
export const largePicture = solidPicture(160, 0, 200, 800, 600);
