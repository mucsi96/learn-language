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
