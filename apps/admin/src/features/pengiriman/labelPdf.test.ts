import { readFileSync } from "node:fs";
import path from "node:path";
import { jsPDF } from "jspdf";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { downloadLabel, drawLabel } from "./labelPdf";
import type { Pengiriman } from "./schema";

const downloads: string[] = [];
vi.mock("jspdf", async (importOriginal) => {
  const { jsPDF: Real } = await importOriginal<typeof import("jspdf")>();
  function jsPDF(options: object) {
    const doc = new Real(options);
    doc.save = ((name: string) => downloads.push(name)) as never;
    return doc;
  }
  return { jsPDF };
});

const asset = (name: string) =>
  new Uint8Array(readFileSync(path.resolve(__dirname, `assets/label-${name}.png`)));
const images = { mark: asset("mark"), wordmark: asset("wordmark"), maryam: asset("maryam") };

const shipment = {
  id: "pg1",
  pengiriman_no: "KRM-20260824-123",
  nama_penerima: "Toko Contoh",
  no_telp_penerima: "6281200000000",
  alamat: "JL. CONTOH NO. 1, JAKARTA",
  nama_ekspedisi: "J&T Express",
  nama_pengirim: "DEERA",
} as Pengiriman;

function draw(overrides: Partial<Pengiriman> = {}) {
  const doc = new jsPDF({ unit: "mm", format: [100, 150] });
  const text = vi.spyOn(doc, "text");
  const image = vi.spyOn(doc, "addImage");
  drawLabel(doc, { ...shipment, ...overrides }, images);
  const placed = text.mock.calls.map(([value, x, y]) => ({ value: String(value), x, y }));
  return {
    doc,
    texts: placed.map((t) => t.value),
    at: (value: string) => placed.find((t) => t.value === value),
    images: image.mock.calls.map((call) => (call as unknown[])[6]),
  };
}

describe("drawLabel", () => {
  it("fills the Deera label from the shipment, on one 100 x 150 mm page", () => {
    const { doc, texts, images: drawn } = draw();
    expect(doc.getNumberOfPages()).toBe(1);
    expect(doc.internal.pageSize.getWidth()).toBeCloseTo(100);
    expect(doc.internal.pageSize.getHeight()).toBeCloseTo(150);
    expect(texts).toEqual(
      expect.arrayContaining([
        "LABEL PENGIRIMAN",
        "J&T EXPRESS",
        "TOKO CONTOH",
        "JL. CONTOH NO. 1, JAKARTA",
        "0812-0000-0000",
        "DEERA INDONESIA",
        "+62 811 947 254",
        "Scan untuk lihat",
        "Terima kasih telah berbelanja di Deera",
      ]),
    );
    expect(drawn).toEqual(["mark", "wordmark", "mark"]);
  });

  it("puts nothing of Deera on a Maryam shipment", () => {
    const { texts, images: drawn } = draw({ nama_pengirim: "MARYAM CIDENG" });
    expect(texts).toContain("MARYAM CIDENG");
    expect(texts.join(" ")).not.toMatch(/deera|811 947|scan|terima kasih/i);
    expect(drawn).toEqual(["maryam"]);
  });

  it("uses no logo for a sender typed by hand", () => {
    const { texts, images: drawn } = draw({ nama_pengirim: "IBU CONTOH" });
    expect(texts).toContain("IBU CONTOH");
    expect(texts.join(" ")).not.toMatch(/deera|maryam/i);
    expect(drawn).toEqual([]);
  });

  it("leaves out a missing address and phone and closes the gap", () => {
    const { texts, at } = draw({ alamat: null, no_telp_penerima: "" });
    expect(texts.join(" ")).not.toMatch(/null|undefined/);
    expect(at("PENGIRIM")?.y).toBeCloseTo(58.5);
  });

  it("keeps a very long address whole and above the QR code", () => {
    const alamat = Array.from({ length: 60 }, (_, i) => `JALAN${i}`).join(" ");
    const { texts, at } = draw({ alamat, nama_penerima: "TOKO CONTOH SEJAHTERA ".repeat(4) });
    for (let i = 0; i < 60; i += 1) expect(texts.join(" ")).toContain(`JALAN${i}`);
    expect(at("+62 811 947 254")?.y).toBeLessThan(100);
  });

  it("drops what the PDF font can't print", () => {
    const { texts } = draw({ nama_penerima: "Café “Ayu” – 1 😊" });
    expect(texts).toContain('CAFÉ "AYU" - 1');
  });
});

describe("downloadLabel", () => {
  const share = vi.fn();
  const setNavigator = (values: Record<string, unknown>) => {
    for (const [key, value] of Object.entries(values)) {
      Object.defineProperty(navigator, key, { configurable: true, value });
    }
  };

  beforeEach(() => {
    downloads.length = 0;
    share.mockReset().mockResolvedValue(undefined);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const name = /label-(\w+)/.exec(url)?.[1] as keyof typeof images;
        return { ok: true, arrayBuffer: async () => images[name].slice().buffer };
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    setNavigator({ standalone: undefined, share: undefined, canShare: undefined });
  });

  it("downloads straight away", async () => {
    setNavigator({ share, canShare: () => true });
    await expect(downloadLabel(shipment)).resolves.toBe("saved");
    expect(downloads).toEqual(["surat-jalan-KRM-20260824-123.pdf"]);
    expect(share).not.toHaveBeenCalled();
  });

  it("opens the share sheet in the installed iPhone app, which can't download", async () => {
    setNavigator({ standalone: true, share, canShare: () => true });
    await expect(downloadLabel(shipment)).resolves.toBe("saved");
    const [file] = share.mock.calls[0]![0].files;
    expect(file.name).toBe("surat-jalan-KRM-20260824-123.pdf");
    expect(file.type).toBe("application/pdf");
    expect(downloads).toEqual([]);
  });

  it.each([
    ["AbortError", "cancelled"],
    ["NotAllowedError", "press-again"],
  ])("tells %s apart in the share sheet", async (name, result) => {
    share.mockRejectedValue(Object.assign(new Error(name), { name }));
    setNavigator({ standalone: true, share, canShare: () => true });
    await expect(downloadLabel(shipment)).resolves.toBe(result);
  });
});
