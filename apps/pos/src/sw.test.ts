import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { beforeEach, describe, expect, it, vi } from "vitest";

const ORIGIN = "https://pos.test";
const SOURCE = readFileSync(path.resolve(__dirname, "../public/sw.js"), "utf8");

const keyOf = (req) => new URL(typeof req === "string" ? req : req.url, ORIGIN).href;

function makeCaches() {
  const stores = new Map();
  const open = async (name) => {
    if (!stores.has(name)) {
      const map = new Map();
      stores.set(name, {
        map,
        match: async (req) => map.get(keyOf(req))?.clone(),
        put: async (req, res) => void map.set(keyOf(req), res),
        delete: async (req) => map.delete(keyOf(req)),
        keys: async () => [...map.keys()].map((url) => ({ url })),
      });
    }
    return stores.get(name);
  };
  return {
    stores,
    open,
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
    match: async (req) => {
      for (const store of stores.values()) {
        const hit = await store.match(req);
        if (hit) return hit;
      }
      return undefined;
    },
  };
}

const html = (body) => new Response(body, { headers: { "content-type": "text/html" } });
const js = (body) => new Response(body, { headers: { "content-type": "text/javascript" } });

function load(routes) {
  const handlers = {};
  const caches = makeCaches();
  const fetch = vi.fn(async (req) => {
    const url = new URL(typeof req === "string" ? req : req.url, ORIGIN).pathname;
    const route = routes[url];
    if (route instanceof Error) throw route;
    if (!route) return html("<html>fallback</html>");
    return route();
  });
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (type, fn) => void (handlers[type] = fn),
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn(async () => {}) },
    registration: { showNotification: vi.fn() },
  };
  vm.runInNewContext(SOURCE, {
    self,
    caches,
    fetch,
    URL,
    Promise,
    setTimeout,
    clearTimeout,
    Set,
    Error,
  });
  return { handlers, caches, fetch, self };
}

async function fire(handler, extra = {}) {
  const waits = [];
  let response;
  handler({
    ...extra,
    waitUntil: (p) => waits.push(p as never),
    respondWith: (p) => (response = p),
  });
  const res = await response;
  await Promise.all(waits);
  return res;
}

const INDEX =
  '<script type="module" src="/assets/index-a1.js"></script><link rel="stylesheet" href="/assets/index-b2.css">';

function baseRoutes() {
  return {
    "/": () => html(INDEX),
    "/assets/index-a1.js": () => js('app;()=>import("./jspdf-e5.js")'),
    "/assets/jspdf-e5.js": () => js("pdf"),
    "/assets/index-b2.css": () =>
      new Response("@font-face{src:url(/assets/manrope-c3.woff2)}", {
        headers: { "content-type": "text/css" },
      }),
    "/assets/manrope-c3.woff2": () =>
      new Response("font", { headers: { "content-type": "font/woff2" } }),
    "/logo.png": () => new Response("logo", { headers: { "content-type": "image/png" } }),
    "/logo-deera.png": () => new Response("deera", { headers: { "content-type": "image/png" } }),
    "/qr-katalog.svg": () =>
      new Response("<svg/>", { headers: { "content-type": "image/svg+xml" } }),
  };
}

const shellKeys = (caches) =>
  [...caches.stores.get("deera-pos-shell-v1").map.keys()].map((u) => new URL(u).pathname).sort();

describe("POS service worker", () => {
  let sw;
  beforeEach(() => {
    sw = load(baseRoutes());
  });

  it("menyimpan halaman, skrip, potongan skrip yang dimuat belakangan, css, font, logo dan QR struk saat dipasang", async () => {
    await fire(sw.handlers.install);
    expect(shellKeys(sw.caches)).toEqual([
      "/",
      "/assets/index-a1.js",
      "/assets/index-b2.css",
      "/assets/jspdf-e5.js",
      "/assets/manrope-c3.woff2",
      "/logo-deera.png",
      "/logo.png",
      "/qr-katalog.svg",
    ]);
  });

  it("logo dan QR struk tetap tampil saat tidak ada sinyal", async () => {
    await fire(sw.handlers.install);
    sw.fetch.mockImplementation(async () => {
      throw new TypeError("Failed to fetch");
    });
    for (const [file, isi] of [
      ["/logo.png", "logo"],
      ["/logo-deera.png", "deera"],
      ["/qr-katalog.svg", "<svg/>"],
    ]) {
      const res = await fire(sw.handlers.fetch, {
        request: { method: "GET", url: `${ORIGIN}${file}`, mode: "no-cors" },
      });
      expect(await res.text()).toBe(isi);
    }
  });

  it("tidak menyimpan logo struk yang ternyata halaman html", async () => {
    const routes = baseRoutes();
    delete (routes as any)["/qr-katalog.svg"];
    sw = load(routes);
    await fire(sw.handlers.install);
    expect(shellKeys(sw.caches)).not.toContain("/qr-katalog.svg");
  });

  it("tidak menyimpan aset yang ternyata halaman html (file sudah hilang)", async () => {
    const routes = baseRoutes();
    delete (routes as any)["/assets/index-a1.js"];
    sw = load(routes);
    await fire(sw.handlers.install);
    expect(shellKeys(sw.caches)).not.toContain("/assets/index-a1.js");
  });

  it("membuka halaman dari simpanan saat tidak ada sinyal", async () => {
    await fire(sw.handlers.install);
    sw.fetch.mockImplementation(async () => {
      throw new TypeError("Failed to fetch");
    });
    const res = await fire(sw.handlers.fetch, {
      request: { method: "GET", url: `${ORIGIN}/laporan`, mode: "navigate" },
    });
    expect(await res.text()).toBe(INDEX);
  });

  it("memakai versi terbaru dari internet saat online dan membuang aset lama", async () => {
    await fire(sw.handlers.install);
    const NEW_INDEX = '<script type="module" src="/assets/index-z9.js"></script>';
    const routes = {
      ...baseRoutes(),
      "/": () => html(NEW_INDEX),
      "/assets/index-z9.js": () => js("baru"),
    };
    sw.fetch.mockImplementation(async (req) => {
      const p = new URL(typeof req === "string" ? req : req.url, ORIGIN).pathname;
      return routes[p]();
    });
    const res = await fire(sw.handlers.fetch, {
      request: { method: "GET", url: `${ORIGIN}/`, mode: "navigate" },
    });
    expect(await res.text()).toBe(NEW_INDEX);
    expect(shellKeys(sw.caches)).toEqual([
      "/",
      "/assets/index-z9.js",
      "/logo-deera.png",
      "/logo.png",
      "/qr-katalog.svg",
    ]);
  });

  it("mengambil aset dari simpanan tanpa ke internet", async () => {
    await fire(sw.handlers.install);
    sw.fetch.mockClear();
    const res = await fire(sw.handlers.fetch, {
      request: { method: "GET", url: `${ORIGIN}/assets/index-a1.js`, mode: "cors" },
    });
    expect(await res.text()).toContain("app");
    expect(sw.fetch).not.toHaveBeenCalled();
  });

  it("tidak ikut campur permintaan ke server lain atau yang bukan GET", () => {
    const respondWith = vi.fn();
    sw.handlers.fetch({
      request: { method: "GET", url: "https://abc.supabase.co/rest/v1/sales", mode: "cors" },
      respondWith,
    });
    sw.handlers.fetch({
      request: { method: "POST", url: `${ORIGIN}/assets/x.js`, mode: "cors" },
      respondWith,
    });
    sw.handlers.fetch({
      request: { method: "GET", url: `${ORIGIN}/version.json`, mode: "cors" },
      respondWith,
    });
    expect(respondWith).not.toHaveBeenCalled();
  });

  it("menghapus simpanan versi lama saat aktif", async () => {
    await sw.caches.open("deera-pos-shell-v0");
    await fire(sw.handlers.activate);
    expect(await sw.caches.keys()).not.toContain("deera-pos-shell-v0");
    expect(sw.self.clients.claim).toHaveBeenCalled();
  });
});
