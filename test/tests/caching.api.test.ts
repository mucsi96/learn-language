// Ported from the legacy test/tests/caching.spec.ts: cache headers are HTTP details no UI shows.
import { expect, test } from "vitest";
import { pod } from "../pod.ts";

const get = (path: string, headers?: Record<string, string>) => fetch(`${pod.baseUrl}${path}`, { headers });

test("serves index.html with no-cache so new deployments are picked up", async () => {
  const response = await get("/index.html");
  expect(response.headers.get("cache-control")).toContain("no-cache");
});

test("serves SPA fallback routes with no-cache", async () => {
  const response = await get("/");
  expect(response.headers.get("cache-control")).toContain("no-cache");
});

test("serves deep-link navigations with no-cache", async () => {
  const response = await get("/sources", { "Sec-Fetch-Dest": "document" });

  expect(response.headers.get("content-type")).toContain("text/html");
  expect(await response.text()).toContain('<div id="root">');
  expect(response.headers.get("cache-control")).toContain("no-cache");
});

test("serves hashed bundles with long-lived immutable caching", async () => {
  const indexHtml = await (await get("/index.html")).text();
  const bundlePaths = [...indexHtml.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(([, path]) => path);
  expect(bundlePaths.length).toBeGreaterThan(0);

  const responses = await Promise.all(bundlePaths.map((path) => get(`/${path}`)));
  responses.forEach((response) => {
    expect(response.headers.get("cache-control")).toContain("immutable");
    expect(response.headers.get("cache-control")).toContain("max-age=31536000");
  });
});

test("serves web manifest with no-cache", async () => {
  const response = await get("/manifest.webmanifest");
  expect(response.headers.get("cache-control")).toContain("no-cache");
});

test("serves the legacy web manifest", async () => {
  const response = await get("/manifest.webmanifest");

  expect(response.status).toBe(200);
  const manifest = (await response.json()) as { icons: { src: string }[] };
  expect(manifest).toEqual({
    name: "Learn Language",
    short_name: "Learn",
    description:
      "Spaced-repetition flashcards built from PDF sources with AI translations, audio, and contextual examples.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#6750A4",
    theme_color: "#6750A4",
    icons: [
      { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "icons/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  });

  const icons = await Promise.all(manifest.icons.map(({ src }) => get(`/${src}`)));
  icons.forEach((icon) => {
    expect(icon.status).toBe(200);
    expect(icon.headers.get("content-type")).toBe("image/png");
  });
});

test("links the manifest and icons from the document", async () => {
  const indexHtml = await (await get("/index.html")).text();
  const head = indexHtml.slice(0, indexHtml.indexOf("</head>"));

  expect(head).toContain('<link rel="manifest" href="manifest.webmanifest"');
  expect(head).toContain('<link rel="icon" type="image/png" href="favicon.png"');
  expect(head).toContain('<link rel="apple-touch-icon" href="icons/apple-touch-icon.png"');
  expect(head).toContain('<meta name="theme-color" content="#6750A4"');
  expect(head).toContain('<meta name="mobile-web-app-capable" content="yes"');
  expect(head).toContain('<meta name="apple-mobile-web-app-capable" content="yes"');
  expect(head).toContain('<meta name="apple-mobile-web-app-title" content="Learn Language"');
  expect(head).toContain('<meta name="apple-mobile-web-app-status-bar-style" content="default"');
  expect(head).toContain('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"');

  const linked = await Promise.all(
    ["/manifest.webmanifest", "/favicon.png", "/icons/apple-touch-icon.png"].map((path) => get(path)),
  );
  linked.forEach((response) => expect(response.status).toBe(200));
});
