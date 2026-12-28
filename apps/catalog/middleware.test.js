import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@vercel/edge", () => ({ next: () => new Response(null, { headers: { "x-next": "1" } }) }));
const { default: middleware } = await import("./middleware.js");

const BOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const HUMAN = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1";
const rows = [
  {
    kode: "D-1-OSK",
    bahan: "Katun",
    image: "https://res.cloudinary.com/x/image/upload/v1/a.jpg",
  },
  {
    kode: "D-2-OSK",
    bahan: "Sifon <B>",
    image: "https://res.cloudinary.com/x/image/upload/v1/b.jpg",
  },
];

function req(path, ua) {
  return new Request(`https://deera.id${path}`, { headers: { "user-agent": ua } });
}

describe("middleware katalog", () => {
  beforeEach(() => {
    process.env.VITE_SUPABASE_URL = "https://x.supabase.co";
    process.env.VITE_SUPABASE_ANON_KEY = "key";
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => rows });
  });
  afterEach(() => vi.restoreAllMocks());

  it("pengunjung biasa diteruskan ke aplikasi", async () => {
    const res = await middleware(req("/catalog", HUMAN));
    expect(res.headers.get("x-next")).toBe("1");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("crawler di /catalog mendapat daftar produk + JSON-LD ItemList dengan tautan", async () => {
    const res = await middleware(req("/catalog", BOT));
    const html = await res.text();
    expect(html).toContain("<h1>");
    expect(html).toContain('href="https://deera.id/code/D-1-OSK"');
    expect(html).toContain('"@type":"ItemList"');
    expect(html).toContain("Sifon &lt;B&gt; (D-2-OSK)");
    expect(html).not.toContain("<B>");
    expect(html).toContain('<link rel="canonical" href="https://deera.id/catalog" />');
  });

  it("crawler membaca view products_public, bukan tabel products", async () => {
    await middleware(req("/catalog", BOT));
    const url = String(fetch.mock.calls[0][0]);
    expect(url).toContain("/rest/v1/products_public?");
    expect(url).not.toContain("/rest/v1/products?");
    expect(url).toContain("select=kode,bahan,image,variants&");
  });

  it("crawler di / juga mendapat versi katalog", async () => {
    const res = await middleware(req("/", BOT));
    expect(await res.text()).toContain("ItemList");
  });

  it("describes a product by garment, material, sizes and colours, with links to other models", async () => {
    globalThis.fetch = vi.fn(async (url) => ({
      ok: true,
      json: async () =>
        String(url).includes("kode=eq.")
          ? [
              {
                kode: "D-107-TEN",
                bahan: "TENCEL",
                image: rows[0].image,
                warna: ["Navy", "Olive", "_"],
                variants: [{ size: "Midi", ld: 110, pb: 130, harga: 150000 }],
              },
            ]
          : [...rows, { kode: "D-107-TEN", image: rows[0].image }],
    }));
    const html = await (await middleware(req("/code/D-107-TEN", BOT))).text();
    expect(html).toContain("<title>Grosir Gamis Midi Tencel D-107-TEN | Deera Indonesia</title>");
    expect(html).toContain('<link rel="canonical" href="https://deera.id/code/D-107-TEN" />');
    expect(html).toContain("Ukuran: Midi, LD 110 cm, PB 130 cm");
    expect(html).toContain("Warna dalam 1 seri: Navy, Olive<");
    expect(html).toContain('href="https://deera.id/code/D-1-OSK"');
    expect(html.match(/<a href="https:\/\/deera\.id\/code\/D-107-TEN"/g)).toBeNull();
    expect(html).toContain('"@type":"ItemPage"');
    expect(html).not.toMatch(/150000|price|offers/i);
  });

  it("falls through to the app when the product does not exist", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });
    const res = await middleware(req("/code/D-0-XXX", BOT));
    expect(res.headers.get("x-next")).toBe("1");
  });

  it("renders a market page with its address, hours and structured data", async () => {
    const html = await (await middleware(req("/pasar/tegalgubug", BOT))).text();
    expect(html).toContain("<title>Grosir Gamis Tegalgubug, Cirebon | Deera Indonesia</title>");
    expect(html).toContain('<link rel="canonical" href="https://deera.id/pasar/tegalgubug" />');
    expect(html).toContain("Buka: 04.00 – 14.00 WIB · Jumat");
    expect(html).toContain('"telephone":"+62811947254"');
    expect(html).toContain('href="https://deera.id/pasar/tasik-cideng"');
  });

  it("still renders a market page when the product list fails", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("down"));
    const html = await (await middleware(req("/pasar/tasik-cideng", BOT))).text();
    expect(html).toContain("<h1>Grosir Gamis di Pasar Tasik Cideng, Jakarta</h1>");
  });

  it("falls through to the app for an unknown market", async () => {
    const res = await middleware(req("/pasar/lain", BOT));
    expect(res.headers.get("x-next")).toBe("1");
  });

  it.each(["GPTBot/1.2", "ClaudeBot/1.0", "PerplexityBot/1.0", "Google-InspectionTool/1.0"])(
    "serves the crawler page to %s",
    async (ua) => {
      const res = await middleware(req("/catalog", ua));
      expect(await res.text()).toContain("ItemList");
    },
  );

  it("jatuh ke aplikasi bila data produk gagal diambil", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: false });
    const res = await middleware(req("/catalog", BOT));
    expect(res.headers.get("x-next")).toBe("1");
  });
});
