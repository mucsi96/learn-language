// Cache headers are HTTP details no screen shows.
import { describe, expect, test } from "vitest";
import { pod } from "../pod.ts";

const appUrl = (path: string) => new URL(path, `${pod.baseUrl}/`);

/** Cache-Control's directives, lower-cased, without their values. */
function cacheDirectives(response: Response): string[] {
  return (response.headers.get("cache-control") ?? "")
    .split(",")
    .map((directive) => directive.split("=")[0].trim().toLowerCase())
    .filter(Boolean);
}

/** The script and style addresses the start page references, resolved against its `<base href>`. */
function scriptsAndStyles(html: string): URL[] {
  const base = /<base\s[^>]*href="([^"]*)"/i.exec(html)?.[1] ?? "/";
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/gi)].map((match) => match[1]);
  const styles = [...html.matchAll(/<link\b[^>]*>/gi)]
    .map((match) => match[0])
    .filter((tag) => /\brel="stylesheet"/i.test(tag))
    .map((tag) => /\bhref="([^"]+)"/i.exec(tag)?.[1])
    .filter((href): href is string => Boolean(href));
  return [...scripts, ...styles].map((path) => new URL(path, appUrl(base)));
}

describe("fresh app after a release", () => {
  test("start page is served as no-cache", async () => {
    const response = await fetch(appUrl("/index.html"));

    expect(response.status).toBe(200);
    expect(cacheDirectives(response)).toContain("no-cache");
  });

  test("home page address is served as no-cache", async () => {
    const response = await fetch(appUrl("/"), { headers: { accept: "text/html" } });

    expect(response.status).toBe(200);
    expect(cacheDirectives(response)).toContain("no-cache");
  });

  test("referenced scripts and styles are immutable", async () => {
    const html = await (await fetch(appUrl("/index.html"))).text();
    const assets = scriptsAndStyles(html);
    expect(assets.length).toBeGreaterThan(0);

    for (const asset of assets) {
      const response = await fetch(asset);

      expect(response.status, asset.pathname).toBe(200);
      expect(cacheDirectives(response), asset.pathname).toContain("immutable");
    }
  });

  test("missing asset is not cached as immutable", async () => {
    const response = await fetch(appUrl("/assets/missing-0000000000.js"));

    expect(response.status).toBe(404);
    expect(cacheDirectives(response)).not.toContain("immutable");
  });
});
