import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createSupabaseMock,
  makeBuilder,
  resetSupabaseMock,
} from "../../../../../test/helpers/supabaseMock";

const supabaseMock = createSupabaseMock();
vi.mock("@deera/shared/lib/supabase", () => ({ supabase: supabaseMock }));

const fetchSalesByKode = vi.fn();
const fetchDikirimByKode = vi.fn();
const fetchStokWarnaRows = vi.fn();
const applyKoreksiStok = vi.fn();
const fetchPolaBukuPotongan = vi.fn();
const fetchReturRows = vi.fn();
vi.mock("../produk/api", () => ({
  fetchReturRows: (...a) => fetchReturRows(...a),
  fetchPolaBukuPotongan: (...a) => fetchPolaBukuPotongan(...a),
  fetchSalesByKode: (...a) => fetchSalesByKode(...a),
  fetchDikirimByKode: (...a) => fetchDikirimByKode(...a),
  fetchStokWarnaRows: (...a) => fetchStokWarnaRows(...a),
  applyKoreksiStok: (...a) => applyKoreksiStok(...a),
}));

const { fetchBenarkanStokData, applyBenarkanStokMassal } = await import("./api");

beforeEach(() => {
  resetSupabaseMock(supabaseMock);
  fetchSalesByKode.mockReset();
  fetchDikirimByKode.mockReset();
  fetchStokWarnaRows.mockReset();
  applyKoreksiStok.mockReset();
  fetchPolaBukuPotongan.mockReset();
  fetchPolaBukuPotongan.mockResolvedValue({ expectedRows: [], soldMap: {}, dikirimMap: {} });
  fetchReturRows.mockReset();
  fetchReturRows.mockResolvedValue([]);
});

describe("fetchBenarkanStokData", () => {
  it("ambil produk, stok_warna, produksi_batch, lalu terjual & dikirim hanya utk kode yang punya produksi", async () => {
    const builders = {
      products: makeBuilder({
        data: [
          { kode: "A", variants: [{ size: "Midi" }] },
          { kode: "B", variants: [] },
        ],
        error: null,
      }),
      stok_warna: makeBuilder({
        data: [{ kode: "A", size: "Midi", warna: "HITAM", gudang: 3 }],
        error: null,
      }),
      produksi_batch: makeBuilder({
        data: [{ kode_produk: "A", sizes: [{ size: "Midi", warna: [{ qty: 4 }] }] }],
        error: null,
      }),
    };
    supabaseMock.from.mockImplementation((t) => builders[t]);
    fetchSalesByKode.mockResolvedValue({ Midi: { total: 2 } });
    fetchDikirimByKode.mockResolvedValue({});

    const data = await fetchBenarkanStokData();

    expect(builders.stok_warna.select).toHaveBeenCalledWith(expect.stringContaining("updated_at"));
    expect(builders.stok_warna.range).toHaveBeenCalledWith(0, 999);
    expect(builders.products.order).toHaveBeenCalledWith("kode");
    expect(builders.products.order).not.toHaveBeenCalledWith("id");
    expect(builders.stok_warna.order).toHaveBeenCalledWith("id");
    expect(builders.produksi_batch.order).toHaveBeenCalledWith("id");
    expect(fetchSalesByKode).toHaveBeenCalledTimes(1);
    expect(fetchSalesByKode).toHaveBeenCalledWith("A");
    expect(data.producedByKode).toEqual({ A: { Midi: 4 } });
    expect(data.salesByKode).toEqual({ A: { Midi: { total: 2 } } });
    expect(data.dikirimByKode).toEqual({ A: {} });
    expect(fetchPolaBukuPotongan).toHaveBeenCalledWith();
    expect(data.pola).toEqual({ expectedRows: [], soldMap: {}, dikirimMap: {} });
    expect(data.returByKode).toEqual({});
  });

  it("retur dijumlah per kode + ukuran", async () => {
    supabaseMock.from.mockImplementation(() => makeBuilder({ data: [], error: null }));
    fetchReturRows.mockResolvedValue([
      {
        id: "r1",
        items: [
          {
            kode: "A",
            size: "Midi",
            qty: null,
            warna: [
              { nama: "HITAM", qty: 2 },
              { nama: "PUTIH", qty: 1 },
            ],
          },
        ],
      },
      { id: "r2", items: [{ kode: "A", size: "Midi", qty: 1 }] },
    ]);

    const data = await fetchBenarkanStokData();

    expect(fetchReturRows).toHaveBeenCalledWith();
    expect(data.returByKode).toEqual({ A: { Midi: 4 } });
  });

  it("mengambil halaman berikutnya kalau satu halaman penuh (lebih dari 1000 baris)", async () => {
    const penuh = Array.from({ length: 1000 }, (_, i) => ({
      kode: "A",
      size: "Midi",
      warna: `W${i}`,
      gudang: 1,
    }));
    const stokBuilder = makeBuilder();
    let panggil = 0;
    stokBuilder.then = (res, rej) =>
      Promise.resolve({
        data: panggil++ === 0 ? penuh : [{ kode: "A", size: "Midi", warna: "X", gudang: 1 }],
        error: null,
      }).then(res, rej);
    supabaseMock.from.mockImplementation((t) =>
      t === "stok_warna" ? stokBuilder : makeBuilder({ data: [], error: null }),
    );

    const data = await fetchBenarkanStokData();

    expect(data.stokRows).toHaveLength(1001);
    expect(stokBuilder.range).toHaveBeenCalledWith(1000, 1999);
  });

  it("error dari supabase -> throw", async () => {
    supabaseMock.from.mockImplementation(() =>
      makeBuilder({ data: null, error: new Error("boom") }),
    );
    await expect(fetchBenarkanStokData()).rejects.toThrow("boom");
  });
});

describe("applyBenarkanStokMassal", () => {
  const ITEM = { id: "A|Midi", kode: "A", nama: "Gamis A", size: "Midi", stok: 10, target: 6 };
  const ROWS = [
    { warna: "HITAM", gudang: 10, cideng: 0, tegalgubug: 0, ngorder: 0, updated_at: "2026-10-01" },
  ];

  it("cek ulang stok, hitung rencana dari data terbaru, simpan lewat applyKoreksiStok dgn sumber massal", async () => {
    fetchStokWarnaRows.mockResolvedValue(ROWS);
    const onProgress = vi.fn();

    const hasil = await applyBenarkanStokMassal([ITEM], onProgress);

    expect(applyKoreksiStok).toHaveBeenCalledWith({
      kode: "A",
      size: "Midi",
      rows: ROWS,
      changes: [{ warna: "HITAM", location: "gudang", from: 10, to: 6 }],
      productMeta: { nama: "Gamis A" },
      sumber: "benarkan-stok-massal",
    });
    expect(hasil).toEqual([
      { id: "A|Midi", kode: "A", size: "Midi", status: "berhasil", dari: 10, ke: 6 },
    ]);
    expect(onProgress).toHaveBeenCalledWith(1, 1);
  });

  it("memakai pola Buku Potongan dari item (targetWarna) saat menghitung ulang rencana", async () => {
    const rows = [
      { warna: "HITAM", gudang: 5, cideng: 0, tegalgubug: 0, ngorder: 0, updated_at: "2026-10-01" },
      { warna: "PUTIH", gudang: 5, cideng: 0, tegalgubug: 0, ngorder: 0, updated_at: "2026-10-01" },
    ];
    fetchStokWarnaRows.mockResolvedValue(rows);

    await applyBenarkanStokMassal([{ ...ITEM, targetWarna: { HITAM: 5, PUTIH: 1 } }]);

    expect(applyKoreksiStok).toHaveBeenCalledWith(
      expect.objectContaining({
        changes: [{ warna: "PUTIH", location: "gudang", from: 5, to: 1 }],
      }),
    );
  });

  it("hanyaGudang: hanya potong gudang, sisa tidak diambil dari pasar", async () => {
    fetchStokWarnaRows.mockResolvedValue([
      { warna: "HITAM", gudang: 2, cideng: 8, tegalgubug: 0, ngorder: 0, updated_at: "2026-10-01" },
    ]);
    const hasil = await applyBenarkanStokMassal([ITEM], undefined, { hanyaGudang: true });
    expect(applyKoreksiStok).toHaveBeenCalledWith(
      expect.objectContaining({
        changes: [{ warna: "HITAM", location: "gudang", from: 2, to: 0 }],
      }),
    );
    expect(hasil[0]).toMatchObject({ status: "berhasil", dari: 10, ke: 8 });
  });

  it("stok sudah berubah sejak dicek -> dilewati, tidak disimpan", async () => {
    fetchStokWarnaRows.mockResolvedValue([{ ...ROWS[0], gudang: 8 }]);
    const hasil = await applyBenarkanStokMassal([ITEM]);
    expect(applyKoreksiStok).not.toHaveBeenCalled();
    expect(hasil[0]).toMatchObject({ status: "berubah", stokSekarang: 8 });
  });

  it("satu gagal tidak menghentikan yang lain", async () => {
    fetchStokWarnaRows.mockResolvedValue(ROWS);
    applyKoreksiStok.mockRejectedValueOnce(new Error("boom")).mockResolvedValueOnce();
    const hasil = await applyBenarkanStokMassal([ITEM, { ...ITEM, id: "B|Midi", kode: "B" }]);
    expect(hasil.map((h) => h.status)).toEqual(["gagal", "berhasil"]);
    expect(hasil[0].pesan).toBe("boom");
  });

  it("tidak ada stok yang bisa dikurangi -> status kosong", async () => {
    fetchStokWarnaRows.mockResolvedValue([]);
    const hasil = await applyBenarkanStokMassal([{ ...ITEM, stok: 0, target: 0 }]);
    expect(hasil[0].status).toBe("kosong");
    expect(applyKoreksiStok).not.toHaveBeenCalled();
  });
});
