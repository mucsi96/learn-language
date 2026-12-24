// The server's file storage: test/storage on the host is the server's
// STORAGE_DIRECTORY in the pod (test-pod.yaml). Legacy `test/utils.ts`.
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const STORAGE_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "storage");

/**
 * Removes the stored images, audio and content assets, as the legacy fixture does before every test,
 * and the uploaded source files.
 */
export function cleanupStorage(): void {
  for (const directory of ["content-assets", "images", "audio", "sources"]) {
    fs.rmSync(path.join(STORAGE_DIR, directory), { recursive: true, force: true });
  }
}

/** Stores the bytes as a new image and returns its id. */
export function uploadMockImage(imageData: Buffer): string {
  const imagesDir = path.join(STORAGE_DIR, "images");
  fs.mkdirSync(imagesDir, { recursive: true });

  const id = randomUUID();
  fs.writeFileSync(path.join(imagesDir, `${id}.webp`), imageData);

  return id;
}

/** The bytes of a stored file, by its path in the storage directory, or `undefined` when there is none. */
export function storedFile(relativePath: string): Buffer | undefined {
  const file = path.join(STORAGE_DIR, relativePath);
  return fs.existsSync(file) ? fs.readFileSync(file) : undefined;
}

// 10x10 PNGs of one colour each, the legacy test images.
export const yellowImage = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFklEQVR42mP8/5/hPwMRgHFUIX0VAgAYyB3tBFoR2wAAAABJRU5ErkJggg==",
  "base64",
);

export const redImage = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8AARIQB46hC+ioEAGX8E/cKr6qsAAAAAElFTkSuQmCC",
  "base64",
);

export const blueImage = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNkYPj/n4EIwDiqkL4KAVIQE/f1/NxEAAAAAElFTkSuQmCC",
  "base64",
);

export const greenImage = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFElEQVR42mNk+A+ERADGUYX0VQgAXAYT9xTSUocAAAAASUVORK5CYII=",
  "base64",
);
