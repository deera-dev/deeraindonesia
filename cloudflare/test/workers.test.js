import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { APPS, ROOT_DIR } from "../apps.js";
import admin from "../workers/admin.js";
import catalog, { withVisitorPlace } from "../workers/catalog.js";
import { SECURITY_HEADERS } from "../workers/responses.js";
import www from "../workers/www.js";

const BOT = { "user-agent": "Googlebot" };
const PHONE = { "user-agent": "iPhone Safari" };
const rows = [{ kode: "D-1-OSK", bahan: "Katun", image: "https://x/upload/a.jpg", variants: [] }];
const env = { ASSETS: { fetch: vi.fn(async () => new Response("app")) } };

function request(url, init) {
  return new Request(url, init);
}

function repoFile(file) {
  return readFileSync(path.join(ROOT_DIR, file), "utf8");
}

beforeEach(() => {
  env.ASSETS.fetch.mockClear();
  vi.stubEnv("VITE_SUPABASE_URL", "https://x.supabase.co");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "key");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(rows)),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("catalog worker", () => {
  it("gives visitors the app", async () => {
    const res = await catalog.fetch(request("https://deera.id/catalog", { headers: PHONE }), env);
    expect(await res.text()).toBe("app");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("gives bots the product list, with the security headers", async () => {
    const res = await catalog.fetch(request("https://deera.id/catalog", { headers: BOT }), env);
    expect(await res.text()).toContain("/code/D-1-OSK");
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      expect(res.headers.get(name)).toBe(value);
    }
    expect(res.headers.get("x-robots-tag")).toBeNull();
  });

  it("keeps every address except deera.id out of search results", async () => {
    const res = await catalog.fetch(
      request("https://catalog-dev.deera.id/catalog", { headers: BOT }),
      env,
    );
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
  });

  it("falls back to the app for a product that does not exist or a broken address", async () => {
    fetch.mockImplementation(async () => Response.json([]));
    for (const url of ["https://deera.id/code/NOPE", "https://deera.id/code/%E0%A4%A"]) {
      expect(await (await catalog.fetch(request(url, { headers: BOT }), env)).text()).toBe("app");
    }
  });

  it("serves the sitemap", async () => {
    const res = await catalog.fetch(request("https://deera.id/sitemap.xml"), env);
    expect(await res.text()).toContain("<loc>https://deera.id/code/D-1-OSK</loc>");
  });

  it("tells the visit tracker the place Cloudflare saw, not one the visitor sent", async () => {
    const visit = request("https://deera.id/api/track", {
      method: "POST",
      body: JSON.stringify({ path: "/catalog" }),
      headers: { "x-vercel-ip-city": "Fake", "x-vercel-ip-country-region": "Fake" },
    });
    Object.defineProperty(visit, "cf", { value: { country: "ID", city: "Surabaya" } });
    fetch.mockImplementation(async () => new Response(null, { status: 204 }));
    expect((await catalog.fetch(visit, env)).status).toBe(204);
    const sent = JSON.parse(fetch.mock.calls[0][1].body);
    expect(sent).toMatchObject({
      p_path: "/catalog",
      p_geo_country: "ID",
      p_geo_region: null,
      p_geo_city: "Surabaya",
    });
  });

  it("passes places with letters that headers cannot hold", () => {
    const visit = request("https://deera.id/");
    Object.defineProperty(visit, "cf", { value: { city: "Kraków" } });
    expect(withVisitorPlace(visit).headers.get("x-vercel-ip-city")).toBe("Krak%C3%B3w");
  });

  it("runs before the assets on every address the bots read on Vercel", () => {
    const { assets } = JSON.parse(repoFile("cloudflare/catalog.jsonc"));
    expect(assets.run_worker_first).toEqual(
      expect.arrayContaining(["/", "/catalog", "/code/*", "/pasar/*", "/api/*", "/sitemap.xml"]),
    );
  });
});

describe("admin worker", () => {
  it("reads a place from a Google Maps link", async () => {
    const link = "https://www.google.com/maps/place/Toko+A/@-6.2,106.8,17z";
    fetch.mockImplementation(async () =>
      Object.defineProperty(new Response(""), "url", { value: link }),
    );
    const res = await admin.fetch(
      request("https://admin.deera.id/api/resolve-maps-link", {
        method: "POST",
        body: JSON.stringify({ url: "https://maps.app.goo.gl/abc" }),
      }),
      env,
    );
    expect(await res.json()).toEqual({ nama: "Toko A", lat: -6.2, lng: 106.8, mapsUrl: link });
    expect(res.headers.get("x-frame-options")).toBe("DENY");
  });

  it("gives everything else to the app", async () => {
    const res = await admin.fetch(request("https://admin.deera.id/api/other"), env);
    expect(await res.text()).toBe("app");
  });
});

describe("www worker", () => {
  it("sends www to deera.id with the same path and query", () => {
    const res = www.fetch(request("http://www.deera.id/code/D-1-OSK?src=wa"));
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe("https://deera.id/code/D-1-OSK?src=wa");
  });
});

describe("headers", () => {
  it.each(Object.keys(APPS))("are the same on Cloudflare and Vercel for %s", (app) => {
    const { headers } = JSON.parse(repoFile(`apps/${app}/vercel.json`));
    const file = repoFile("cloudflare/_headers");
    for (const { key, value } of headers[0].headers) {
      expect(file).toContain(`  ${key}: ${value}\n`);
      expect(SECURITY_HEADERS[key]).toBe(value);
    }
  });
});
