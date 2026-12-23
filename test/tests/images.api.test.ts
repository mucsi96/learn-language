// The stored example images (legacy `GET /api/image/{id}`). The study page
// shows them; these cover what the page cannot show: headers, failures and
// the storage boundary.
import fs from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { getAccessToken } from "../auth.ts";
import { pod } from "../pod.ts";
import { STORAGE_DIR, greenImage, uploadMockImage } from "../storage.ts";

async function getImage(id: string, { token }: { token?: string | null } = {}): Promise<Response> {
  const bearer = token === undefined ? await getAccessToken() : token;
  return fetch(`${pod.baseUrl}/api/image/${id}`, {
    headers: bearer === null ? {} : { Authorization: `Bearer ${bearer}` },
  });
}

test("Stored image", async () => {
  const id = uploadMockImage(greenImage);

  const response = await getImage(id);

  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("image/webp");
  expect(response.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
  expect(Buffer.from(await response.arrayBuffer())).toEqual(greenImage);
});

test("Missing image", async () => {
  const response = await getImage("0b6a4c1e-7d9f-4a53-9a4e-2f1c3b5d6e7f");

  expect(response.status).toBe(500);
});

test("Without a token", async () => {
  const id = uploadMockImage(greenImage);

  const response = await getImage(id, { token: null });

  expect(response.status).toBe(401);
});

test("Path traversal id is not served", async () => {
  const secret = Buffer.from("not an image of the images directory");
  const secretPath = path.join(STORAGE_DIR, "secret.webp");
  fs.mkdirSync(STORAGE_DIR, { recursive: true });
  fs.writeFileSync(secretPath, secret);
  try {
    const response = await getImage("..%2Fsecret");

    expect(response.status).not.toBe(200);
    expect(Buffer.from(await response.arrayBuffer()).includes(secret)).toBe(false);
  } finally {
    fs.rmSync(secretPath, { force: true });
  }
});
