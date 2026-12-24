// Cache headers and the install manifest are HTTP details no screen shows.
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

/** The start page's `<base href>`, against which its references resolve. */
function baseOf(html: string): URL {
  return appUrl(/<base\s[^>]*href="([^"]*)"/i.exec(html)?.[1] ?? "/");
}

/** The `href`s of the start page's `<link>` tags with the given `rel`. */
function linkHrefs(html: string, rel: string): string[] {
  return [...html.matchAll(/<link\b[^>]*>/gi)]
    .map((match) => match[0])
    .filter((tag) => new RegExp(`\\brel="${rel}"`, "i").test(tag))
    .map((tag) => /\bhref="([^"]+)"/i.exec(tag)?.[1])
    .filter((href): href is string => Boolean(href));
}

/** The script and style addresses the start page references. */
function scriptsAndStyles(html: string): URL[] {
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/gi)].map((match) => match[1]);
  return [...scripts, ...linkHrefs(html, "stylesheet")].map((path) => new URL(path, baseOf(html)));
}

/** The install manifest's address, as the start page links it. */
async function manifestUrl(): Promise<URL> {
  const html = await (await fetch(appUrl("/index.html"))).text();
  const [href] = linkHrefs(html, "manifest");
  if (!href) throw new Error("The start page links no install manifest");
  return new URL(href, baseOf(html));
}

interface ManifestIcon {
  src: string;
  sizes: string;
  type?: string;
  purpose?: string;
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

  test("install manifest is served as no-cache", async () => {
    const response = await fetch(await manifestUrl());

    expect(response.status).toBe(200);
    expect(cacheDirectives(response)).toContain("no-cache");
  });

  test("missing asset is not cached as immutable", async () => {
    const response = await fetch(appUrl("/assets/missing-0000000000.js"));

    expect(response.status).toBe(404);
    expect(cacheDirectives(response)).not.toContain("immutable");
  });
});

describe("installable app", () => {
  test("offers the app for installation as Learn Language", async () => {
    const url = await manifestUrl();
    const response = await fetch(url);
    expect(response.status).toBe(200);
    const manifest = await response.json();

    expect(manifest.name).toBe("Learn Language");
    expect(manifest.short_name).toBe("Learn");
    expect(manifest.description).toBe(
      "Spaced-repetition flashcards built from PDF sources with AI translations, audio, and contextual examples.",
    );
    expect(new URL(manifest.start_url, url).pathname).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.orientation).toBe("portrait");

    const icons: ManifestIcon[] = manifest.icons;
    const offered = (purpose: string) =>
      icons
        .filter((icon) => (icon.purpose ?? "any").split(/\s+/).includes(purpose))
        .map((icon) => icon.sizes)
        .sort();
    expect(offered("any")).toEqual(["192x192", "512x512"]);
    expect(offered("maskable")).toEqual(["192x192", "512x512"]);

    for (const icon of icons) {
      const image = await fetch(new URL(icon.src, url));

      expect(image.status, icon.src).toBe(200);
      expect(image.headers.get("content-type"), icon.src).toBe("image/png");
    }
  });
});
