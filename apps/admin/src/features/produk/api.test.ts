import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createSupabaseMock,
  makeBuilder,
  resetSupabaseMock,
} from "../../../../../test/helpers/supabaseMock";

const supabaseMock = createSupabaseMock();
vi.mock("@deera/shared/lib/supabase", () => ({ supabase: supabaseMock }));

const uploadMediaMock = vi.fn();
vi.mock("@deera/shared/lib/mediaUpload", () => ({
  uploadMedia: (...args: any[]) => (uploadMediaMock as any)(...args),
}));

const api = await import("./api");
const { saveProduct, deleteProductCascade } = api;

function reply(data) {
  supabaseMock.functions.invoke.mockResolvedValueOnce({ data: { data }, error: null });
}

function rejects(result) {
  supabaseMock.from.mockReturnValueOnce(makeBuilder(result));
}

function lastCall() {
  const calls = supabaseMock.functions.invoke.mock.calls;
  const [name, { body }] = calls[calls.length - 1] as any[];
  return { name, ...body };
}

beforeEach(() => {
  resetSupabaseMock(supabaseMock);
  uploadMediaMock.mockReset();
});

describe("baca data produk lewat produk-crud", () => {
  it.each([
    ["fetchStokMap", [], "stock-summary", undefined, { A: { total: 3 } }],
    ["fetchSoldQtyMap", [], "sold-qty", undefined, { A: 2 }],
    ["fetchKodeBelumKePasar", [], "belum-ke-pasar", undefined, { A: ["cideng"] }],
    ["fetchProductBadges", [], "badges", { days: 30 }, { A: "terlaris" }],
    ["fetchProductBadges", [7], "badges", { days: 7 }, {}],
    ["fetchKolaseByKode", [], "kolase", undefined, { A: { image: "a", thumb: "a" } }],
    ["fetchProductPriceHistory", ["A"], "price-history", { kode: "A" }, [{ harga: 1 }]],
    ["fetchProductAchievements", ["A"], "achievements", { kode: "A" }, []],
    ["fetchProductBadgeReason", ["A"], "badge-reason", { kode: "A" }, null],
    ["fetchProductBadgeHistory", ["A"], "badge-history", { kode: "A" }, []],
    ["fetchStokWarnaByKode", ["A"], "stok-warna-by-kode", { kode: "A" }, { Midi: {} }],
    ["fetchSalesByKode", ["A"], "sales-by-kode", { kode: "A" }, { Midi: { total: 1 } }],
    ["fetchReturRows", ["A"], "retur-rows", { kode: "A" }, [{ id: "r1" }]],
    ["fetchReturRows", [], "retur-rows", { kode: null }, []],
    ["fetchDikirimByKode", ["A"], "dikirim-by-kode", { kode: "A" }, {}],
    ["fetchSalesDetailByKode", ["A"], "sales-detail", { kode: "A" }, [{ id: "s1" }]],
    ["fetchProducedByKode", ["A"], "produced-by-kode", { kode: "A" }, { Midi: 4 }],
    ["fetchStokWarnaRows", ["A", "Midi"], "stok-warna-rows", { kode: "A", size: "Midi" }, []],
  ])("%s(%j) -> aksi %s", async (fn, args, action, input, data) => {
    reply(data);
    await expect(api[fn](...args)).resolves.toEqual(data);
    expect(lastCall()).toEqual({ name: "produk-crud", action, input });
  });

  it("the cutting pattern comes with the rejects of finishing", async () => {
    reply({ expectedRows: [] });
    rejects({
      data: [
        { kode: "A", size: "Midi", warna: "HITAM", qty: 2 },
        { kode: "A", size: "Midi", warna: "PUTIH", qty: 1 },
      ],
      error: null,
    });
    await expect(api.fetchPolaBukuPotongan("A")).resolves.toEqual({
      expectedRows: [],
      rejectMap: { A: { Midi: { HITAM: 2, PUTIH: 1 } } },
    });
    expect(lastCall()).toEqual({
      name: "produk-crud",
      action: "pola-buku-potongan",
      input: { kode: "A" },
    });
  });

  it("there are no rejects before the table is on the server, other errors stop", async () => {
    rejects({ data: null, error: { code: "PGRST205" } });
    await expect(api.fetchRejects()).resolves.toEqual({});
    rejects({ data: null, error: { code: "500" } });
    await expect(api.fetchRejects("A")).rejects.toMatchObject({ code: "500" });
  });

  it("meneruskan pesan error dari server", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce({
      data: { error: "Sesi login sudah habis." },
      error: null,
    });
    await expect(api.fetchStokMap()).rejects.toThrow("Sesi login sudah habis.");
  });
});

describe("toggleProductDiscontinued", () => {
  it("mengirim kode dan status ke produk-crud", async () => {
    reply({ ok: true });
    await api.toggleProductDiscontinued("A", true);
    expect(lastCall()).toEqual({
      name: "produk-crud",
      action: "toggle-discontinued",
      input: { kode: "A", discontinued: true },
    });
  });

  it("mengaktifkan kembali mengirim discontinued false", async () => {
    reply({ ok: true });
    await api.toggleProductDiscontinued("A", false);
    expect(lastCall().input).toEqual({ kode: "A", discontinued: false });
  });
});

describe("applyKoreksiStok", () => {
  const rows = [{ warna: "HITAM", gudang: 5, cideng: 0, tegalgubug: 0, ngorder: 0 }];
  const changes = [{ warna: "HITAM", location: "gudang", from: 5, to: 3 }];

  it("changes kosong -> tidak memanggil server", async () => {
    await api.applyKoreksiStok({ kode: "A", size: "Midi", rows, changes: [] });
    expect(supabaseMock.functions.invoke).not.toHaveBeenCalled();
  });

  it("mengirim koreksi ke produk-crud", async () => {
    reply({ ok: true });
    await api.applyKoreksiStok({
      kode: "A",
      size: "Midi",
      rows,
      changes: changes as never,
      sumber: "benarkan-stok-massal",
    });
    expect(lastCall()).toEqual({
      name: "produk-crud",
      action: "koreksi-stok",
      input: {
        kode: "A",
        size: "Midi",
        rows,
        changes,
        sumber: "benarkan-stok-massal",
      },
    });
  });

  it("rows/sumber kosong -> nilai bawaan", async () => {
    reply({ ok: true });
    await api.applyKoreksiStok({ kode: "A", size: "Midi", rows: null, changes: changes as never });
    expect(lastCall().input).toEqual({
      kode: "A",
      size: "Midi",
      rows: [],
      changes,
      sumber: null,
    });
  });

  it("server gagal -> throw", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce({
      data: { error: "Perubahan stok tidak valid." },
      error: null,
    });
    await expect(
      api.applyKoreksiStok({ kode: "A", size: "Midi", rows, changes: changes as never }),
    ).rejects.toThrow("Perubahan stok tidak valid.");
  });
});

describe("saveProduct", () => {
  // Tulis-DB (products/stok_warna/product_history/rename warna) sekarang
  // atomik lewat Edge Function produk-crud -> RPC save_product (lihat
  // supabase/migrations/20261120_save_product_delete_product_cascade.sql
  // utk test SQL-nya langsung: insert/edit/rename/orphan-cleanup/guard "_"
  // semua sudah diverifikasi di level RPC). Test di sini fokus ke logika
  // yang TETAP di JS: upload media & bentuk payload yang dikirim.
  it("insert produk baru (mainImage/detail bertipe url) -> kirim action 'save' dgn payload yg benar, tanpa upload", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce({
      data: { data: { kode: "D-50-OSK" } },
      error: null,
    });

    await saveProduct({
      isEdit: false,
      originalKode: undefined,
      finalKode: "D-50-OSK",
      fields: { bahan: "Ceruti", hpp: "75.000" },
      mainImage: { type: "url", url: "main.jpg" },
      detailImages: [{ type: "url", url: "d1.jpg" }],
      warna: ["HITAM", "MERAH"],
      activeSet: new Set(["Midi", "Gamis"]),
      hargaMap: { Midi: "150000", Gamis: "180000" },
    } as never);

    expect(uploadMediaMock).not.toHaveBeenCalled();
    expect(supabaseMock.functions.invoke).toHaveBeenCalledWith("produk-crud", {
      body: {
        action: "save",
        input: expect.objectContaining({
          isEdit: false,
          originalKode: null,
          finalKode: "D-50-OSK",
          image: "main.jpg",
          detail: ["d1.jpg"],
          bahan: "Ceruti",
          hpp: 75000,
          warna: ["HITAM", "MERAH"],
          variants: [
            { size: "Midi", ld: 110, pb: 130, harga: 150000 },
            { size: "Gamis", ld: 110, pb: 140, harga: 180000 },
          ],
          warnaRenames: [],
        }),
      },
    });
    expect(lastCall().input).not.toHaveProperty("nama");
  });

  it("seri_warna: null saat seriWarnaImage tidak diberikan (undefined)", async () => {
    const result = await saveProduct({
      isEdit: false,
      finalKode: "D-51-OSK",
      fields: { bahan: "Ceruti", hpp: "50000" },
      mainImage: null,
      detailImages: [],
      warna: [],
      activeSet: new Set(["Midi"]),
      hargaMap: { Midi: "100000" },
    } as never);

    expect(result.seri_warna).toBeNull();
    expect(uploadMediaMock).not.toHaveBeenCalled();
  });

  it("seri_warna: memakai URL langsung saat seriWarnaImage bertipe url (tanpa upload)", async () => {
    const result = await saveProduct({
      isEdit: false,
      finalKode: "D-52-OSK",
      fields: { bahan: "Ceruti", hpp: "50000" },
      mainImage: null,
      seriWarnaImage: { type: "url", url: "seri-warna-existing.jpg" },
      detailImages: [],
      warna: [],
      activeSet: new Set(["Midi"]),
      hargaMap: { Midi: "100000" },
    } as never);

    expect(result.seri_warna).toBe("seri-warna-existing.jpg");
    expect(uploadMediaMock).not.toHaveBeenCalled();
    expect(supabaseMock.functions.invoke).toHaveBeenCalledWith(
      "produk-crud",
      expect.objectContaining({
        body: expect.objectContaining({
          input: expect.objectContaining({ seriWarna: "seri-warna-existing.jpg" }),
        }),
      }),
    );
  });

  it("seri_warna: upload file ke Cloudinary saat seriWarnaImage bertipe file", async () => {
    uploadMediaMock.mockResolvedValue({ url: "seri-warna-uploaded.jpg" });

    const result = await saveProduct({
      isEdit: false,
      finalKode: "D-53-OSK",
      fields: { bahan: "Ceruti", hpp: "50000" },
      mainImage: null,
      seriWarnaImage: { type: "file", file: { name: "seri.png" } as never },
      detailImages: [],
      warna: [],
      activeSet: new Set(["Midi"]),
      hargaMap: { Midi: "100000" },
    } as never);

    expect(uploadMediaMock).toHaveBeenCalledWith({ name: "seri.png" }, { kind: "image" });
    expect(result.seri_warna).toBe("seri-warna-uploaded.jpg");
  });

  it("insert produk baru: upload file utk mainImage & detailImages, fallback harga kosong & hpp tidak valid, warna kosong -> []", async () => {
    uploadMediaMock.mockResolvedValue({ url: "uploaded.jpg" });

    const result = await saveProduct({
      isEdit: false,
      finalKode: "D-60-OSK",
      fields: { bahan: " Katun ", hpp: "abc" },
      mainImage: { type: "file", file: { name: "main.png" } as never },
      detailImages: [
        { type: "file", file: { name: "d1.png" } as never },
        { type: "url", url: "d2.jpg" },
      ],
      warna: [],
      activeSet: new Set(["Midi", "Gamis Jumbo"]),
      hargaMap: { Midi: "150000" },
    } as never);

    expect(uploadMediaMock).toHaveBeenCalledWith({ name: "main.png" }, { kind: "image" });
    expect(uploadMediaMock).toHaveBeenCalledWith({ name: "d1.png" }, { kind: "image" });
    expect(result.image).toBe("uploaded.jpg");
    expect(result.detail).toEqual(["uploaded.jpg", "d2.jpg"]);
    expect(result).not.toHaveProperty("nama");
    expect(result.bahan).toBe("Katun");
    expect(result.hpp).toBe(0);
    expect(result.warna).toEqual([]);
    expect(result.variants).toEqual([
      { size: "Midi", ld: 110, pb: 130, harga: 150000 },
      { size: "Gamis Jumbo", ld: 120, pb: 140, harga: 0 },
    ]);
  });

  it("update produk (isEdit=true) -> isEdit/originalKode/warnaRenames diteruskan apa adanya ke Edge Function", async () => {
    await saveProduct({
      isEdit: true,
      originalKode: "D-10-OSK",
      finalKode: "D-10-OSK",
      fields: { bahan: "Bahan", hpp: "100000" },
      mainImage: null,
      detailImages: [],
      warna: ["HITAM"],
      warnaRenames: [{ from: "HITAMLAMA", to: "HITAM" }],
      activeSet: new Set(["Midi"]),
      hargaMap: { Midi: "150000" },
    } as never);

    expect(supabaseMock.functions.invoke).toHaveBeenCalledWith("produk-crud", {
      body: {
        action: "save",
        input: expect.objectContaining({
          isEdit: true,
          originalKode: "D-10-OSK",
          finalKode: "D-10-OSK",
          warna: ["HITAM"],
          warnaRenames: [{ from: "HITAMLAMA", to: "HITAM" }],
        }),
      },
    });
  });

  it("Edge Function balikin error di level network -> melempar error", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce({
      data: null,
      error: new Error("network gagal"),
    });

    await expect(
      saveProduct({
        isEdit: false,
        finalKode: "D-70-OSK",
        fields: { bahan: "Y", hpp: "1000" },
        mainImage: null,
        detailImages: [],
        warna: [],
        activeSet: new Set(["Midi"]),
        hargaMap: { Midi: "1000" },
      } as never),
    ).rejects.toThrow("network gagal");
  });

  it("Edge Function balikin {error} di body (RPC melempar exception) -> melempar error dgn pesannya", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce({
      data: { error: "Kode produk wajib diisi" },
      error: null,
    });

    await expect(
      saveProduct({
        isEdit: false,
        finalKode: "D-71-OSK",
        fields: { bahan: "Y", hpp: "1000" },
        mainImage: null,
        detailImages: [],
        warna: [],
        activeSet: new Set(["Midi"]),
        hargaMap: { Midi: "1000" },
      } as never),
    ).rejects.toThrow("Kode produk wajib diisi");
  });

  it("upload video saat videoFile bertipe file", async () => {
    uploadMediaMock.mockResolvedValue({ url: "video.mp4" });

    const result = await saveProduct({
      isEdit: false,
      finalKode: "D-80-OSK",
      fields: { bahan: "Ceruti", hpp: "100000" },
      mainImage: null,
      videoFile: { type: "file", file: { name: "vid.mp4" } as never },
      detailImages: [],
      warna: [],
      activeSet: new Set(["Midi"]),
      hargaMap: { Midi: "200000" },
    } as never);

    expect(uploadMediaMock).toHaveBeenCalledWith({ name: "vid.mp4" }, { kind: "video" });
    expect(result.video).toBe("video.mp4");
  });

  it("simpan video url langsung tanpa upload saat videoFile bertipe url", async () => {
    const result = await saveProduct({
      isEdit: false,
      finalKode: "D-81-OSK",
      fields: { bahan: "Ceruti", hpp: "100000" },
      mainImage: null,
      videoFile: { type: "url", url: "https://res.cloudinary.com/x/vid.mp4" },
      detailImages: [],
      warna: [],
      activeSet: new Set(["Midi"]),
      hargaMap: { Midi: "200000" },
    } as never);

    expect(result.video).toBe("https://res.cloudinary.com/x/vid.mp4");
  });

  it("video null saat videoFile tidak diberikan", async () => {
    const result = await saveProduct({
      isEdit: false,
      finalKode: "D-82-OSK",
      fields: { bahan: "Ceruti", hpp: "100000" },
      mainImage: null,
      detailImages: [],
      warna: [],
      activeSet: new Set(["Midi"]),
      hargaMap: { Midi: "200000" },
    } as never);

    expect(result.video).toBeNull();
  });

  it("default warnaRenames=[] saat tidak diberikan", async () => {
    await saveProduct({
      isEdit: true,
      originalKode: "D-94-OSK",
      finalKode: "D-94-OSK",
      fields: { bahan: "Ceruti", hpp: "100000" },
      mainImage: null,
      detailImages: [],
      warna: ["HITAM"],
      activeSet: new Set(["Midi"]),
      hargaMap: { Midi: "150000" },
    } as never);

    expect(supabaseMock.functions.invoke).toHaveBeenCalledWith(
      "produk-crud",
      expect.objectContaining({
        body: expect.objectContaining({
          input: expect.objectContaining({ warnaRenames: [] }),
        }),
      }),
    );
  });
});

// RPC mengembalikan per UKURAN -- { [size]: { gudang, cideng, tegalgubug,
// total } } -- admin: "1 kode ada beberapa yang punya lebih dari 1 ukuran,
// jangan digabung, terpisah stoknya". fetchSalesByKode/fetchDikirimByKode
// meneruskan apa adanya, TIDAK menjumlahkan ukuran jadi 1 angka lagi.

describe("deleteProductCascade", () => {
  // Cascade delete (produksi_batch/expected_stok/hpp_template/stok_warna/
  // products) + audit log sekarang atomik lewat Edge Function produk-crud
  // -> RPC delete_product_cascade (sudah diverifikasi langsung di DB saat
  // nulis migrationnya). Di sini cuma tes JS-nya manggil dgn action/input
  // yang benar & meneruskan error.
  it("mengirim action 'delete' dengan kode yang benar", async () => {
    await deleteProductCascade("D-01-OSK");

    expect(supabaseMock.functions.invoke).toHaveBeenCalledWith("produk-crud", {
      body: { action: "delete", input: { kode: "D-01-OSK", sumber: null } },
    });
  });

  it("meneruskan sumber kalau diberikan (dipakai produksi-record)", async () => {
    await deleteProductCascade("D-01-OSK", "produksi");

    expect(supabaseMock.functions.invoke).toHaveBeenCalledWith("produk-crud", {
      body: { action: "delete", input: { kode: "D-01-OSK", sumber: "produksi" } },
    });
  });

  it("Edge Function balikin error di level network -> melempar error", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce({
      data: null,
      error: new Error("network gagal"),
    });

    await expect(deleteProductCascade("D-02-OSK")).rejects.toThrow("network gagal");
  });

  it("Edge Function balikin {error} di body -> melempar error dgn pesannya", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce({
      data: { error: "Produk tidak ditemukan" },
      error: null,
    });

    await expect(deleteProductCascade("D-03-OSK")).rejects.toThrow("Produk tidak ditemukan");
  });
});

// Admin: "fitur sold out atau barang udah ga ready lagi dan udah ga
// bakal ada lagi ... kalau button ini diklik, produk tersebut
// dihilangkan aja dari list produk active, tapi nanti bisa tetap
// dilihat" -- beda dari "HABIS" (badge stok=0, otomatis, bisa pulih),
// ini status manual permanen, produk TIDAK dihapus.
