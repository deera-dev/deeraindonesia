import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TestRouter as MemoryRouter } from "../../../shared/testing/TestRouter";

const useProductsMock = vi.fn();
vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: (...a: any[]) => (useProductsMock as any)(...a),
}));
const toastMock = { success: vi.fn(), error: vi.fn() };
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: toastMock }));
vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));
vi.mock("../../../shared/components/AdminBottomNav", () => ({ default: () => <div /> }));
vi.mock("../../../shared/components/AdminSidebar", () => ({ default: () => <div /> }));

const stokState = { stokRows: [] as unknown[], loading: false };
const bukuState = { map: {} };
const saveFn = vi.fn();
const planFn = vi.fn();
const checkSemuaFn = vi.fn();
const session = {
  loc: null,
  counted: {},
  guideDismissed: true,
  setLoc: vi.fn(),
  markCounted: vi.fn(),
  resetCounted: vi.fn(),
  dismissGuide: vi.fn(),
};
vi.mock("../hooks", () => ({
  useStokWarnaAll: () => stokState,
  useJahitDikerjakan: () => ({ rows: [], loading: false }),
  useSaveStokOpname: () => saveFn,
  usePlanOpnameOverflow: () => planFn,
  useCheckStokSemua: () => checkSemuaFn,
  useStokOpnameSession: () => session,
  useBukuPotonganInfo: () => bukuState.map,
  useCycleCountDueList: () => ({ dueList: [], loading: false }),
}));
vi.mock("../../history/hooks", () => ({
  useHistoryByKode: () => ({ history: [], loading: false }),
}));
vi.mock("../../produk/hooks", () => ({
  useSalesDetailByKode: () => ({ data: [], isLoading: false }),
}));

const { default: StokOpnamePage } = await import("./StokOpnamePage");

const PRODUCTS = [
  {
    kode: "D-02-OSK",
    bahan: "Katun Jepang",
    created_at: "2026-01-01",
    variants: [{ size: "Midi" }],
    warna: ["HITAM", "MERAH"],
  },
  {
    kode: "D-01-OSK",
    created_at: "2026-03-01",
    variants: [{ size: "Midi" }],
    warna: ["HITAM"],
  },
];
const STOK = [
  { id: "r1", kode: "D-01-OSK", size: "Midi", warna: "HITAM", gudang: 5, cideng: 0, tegalgubug: 0 },
  { id: "r2", kode: "D-02-OSK", size: "Midi", warna: "HITAM", gudang: 2, cideng: 0, tegalgubug: 0 },
  { id: "r3", kode: "D-02-OSK", size: "Midi", warna: "MERAH", gudang: 1, cideng: 0, tegalgubug: 0 },
];

const renderPage = () =>
  render(
    <MemoryRouter>
      <StokOpnamePage />
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.clearAllMocks();
  useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false });
  stokState.stokRows = STOK;
  stokState.loading = false;
  Object.assign(session, { loc: null, counted: {}, guideDismissed: true });
  saveFn.mockResolvedValue({ count: 1 });
  planFn.mockResolvedValue({ overflow: false, sizes: [] });
  checkSemuaFn.mockResolvedValue({ over: [] });
});

describe("StokOpnamePage (hitung per produk)", () => {
  it("judul halaman memakai nama baru Hitung Stok", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Hitung Stok" })).toBeInTheDocument();
  });

  it("menu titik tiga berisi cocokkan stok dan pindahkan stok lokasi", () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Menu lainnya" }));
    expect(
      screen.getByRole("menuitem", { name: "Cocokkan stok semua produk" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Pindahkan stok lokasi" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Jadwal Hitung Stok" })).not.toBeInTheDocument();
  });

  it("tanpa lokasi: minta pilih lokasi dan tidak menampilkan daftar produk", () => {
    renderPage();
    expect(screen.getByText("Pilih lokasi.")).toBeInTheDocument();
    expect(screen.queryByText("D-01-OSK")).not.toBeInTheDocument();
  });

  it("dengan lokasi terpilih, menu membuka Jadwal Hitung Stok lalu bisa kembali", () => {
    (session.loc as any) = "gudang";
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Menu lainnya" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Jadwal Hitung Stok" }));
    fireEvent.click(screen.getByRole("button", { name: "Menu lainnya" }));
    expect(screen.getByRole("menuitem", { name: "Kembali ke hitung" })).toBeInTheDocument();
  });

  it("pencarian mencocokkan bahan, bukan nama produk dari data lama", () => {
    (session.loc as any) = "gudang";
    useProductsMock.mockReturnValue({
      products: PRODUCTS.map((p) => ({ ...p, nama: "Gamis Aisyah" })),
      loading: false,
    });
    renderPage();
    expect(screen.queryByText("Gamis Aisyah")).not.toBeInTheDocument();
    const search = screen.getByPlaceholderText("Cari kode atau bahan...");
    fireEvent.change(search, { target: { value: "katun" } });
    expect(screen.getByText("D-02-OSK")).toBeInTheDocument();
    expect(screen.queryByText("D-01-OSK")).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: "aisyah" } });
    expect(screen.queryByText("D-02-OSK")).not.toBeInTheDocument();
  });

  it("pilih Semua di dropdown memanggil setLoc('semua')", () => {
    renderPage();
    fireEvent.change(screen.getByRole("combobox", { name: "Lokasi" }), {
      target: { value: "semua" },
    });
    expect(session.setLoc).toHaveBeenCalledWith("semua");
  });

  it("memilih lokasi di dropdown memanggil setLoc", () => {
    renderPage();
    fireEvent.change(screen.getByRole("combobox", { name: "Lokasi" }), {
      target: { value: "cideng" },
    });
    expect(session.setLoc).toHaveBeenCalledWith("cideng");
  });

  it("dengan lokasi: daftar produk terbaru dulu, total di lokasi itu, status belum", () => {
    (session.loc as any) = "gudang";
    renderPage();
    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("D-01-OSK");
    expect(items[0]).toHaveTextContent("stok 5 pcs");
    expect(items[1]).toHaveTextContent("D-02-OSK");
    expect(items[1]).toHaveTextContent("stok 3 pcs");
    expect(items[0]).toHaveTextContent("Belum dihitung");
  });

  it("status sudah dihitung TIDAK lagi memakai 'selisih' stok lama", () => {
    (session.loc as any) = "gudang";
    session.counted = { gudang: { "D-01-OSK": { selisih: 0 }, "D-02-OSK": { selisih: -2 } } };
    renderPage();
    expect(screen.getAllByText("✓ Sudah dihitung")).toHaveLength(2);
    expect(screen.queryByText(/⚠ Selisih/)).not.toBeInTheDocument();
  });

  it("badge & filter Beda buku membandingkan total semua lokasi dengan buku potongan", () => {
    (session.loc as any) = "gudang";
    bukuState.map = {
      rows: {},
      sizes: {},
      kodes: {
        "D-01-OSK": { expected: 5, sold: 0, seharusnya: 5 },
        "D-02-OSK": { expected: 10, sold: 0, seharusnya: 10 },
      },
    };
    renderPage();
    expect(screen.getByText("✓ cocok buku")).toBeInTheDocument();
    expect(screen.getByText(/⚠ beda buku -7/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Beda buku"));
    expect(screen.queryByText("D-01-OSK")).not.toBeInTheDocument();
    expect(screen.getByText("D-02-OSK")).toBeInTheDocument();
    bukuState.map = { rows: {}, sizes: {}, kodes: {} };
  });

  // Admin: "kita suka ga sadar ga ada kode B karena fisiknya udah ga ada
  // di gudang" — produk yg sistem catat ada stok tapi belum disentuh
  // sesi ini gampang terlewat krn admin cuma buka app utk barang yg
  // kelihatan fisiknya.
  describe("produk berisiko (sistem catat ada stok, belum dihitung sesi ini)", () => {
    it("tampil banner & filter dgn jumlah yg benar", () => {
      (session.loc as any) = "gudang";
      session.counted = {};
      renderPage();
      expect(
        screen.getByText(/2 produk tercatat masih ada stok di Gudang tapi belum dihitung/),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /^⚠ Ada stok, belum dihitung\s*2$/ }),
      ).toBeInTheDocument();
    });

    it("hilang begitu semua sudah dihitung", () => {
      (session.loc as any) = "gudang";
      session.counted = { gudang: { "D-01-OSK": { selisih: 0 }, "D-02-OSK": { selisih: 0 } } };
      renderPage();
      expect(screen.queryByText(/produk tercatat masih ada stok/)).not.toBeInTheDocument();
      expect(screen.getByText("⚠ Ada stok, belum dihitung")).toBeInTheDocument();
    });

    it("klik banner -> pindah ke filter berisiko & banner-nya sendiri hilang", () => {
      (session.loc as any) = "gudang";
      session.counted = {};
      renderPage();
      fireEvent.click(screen.getByText(/produk tercatat masih ada stok/));
      expect(screen.queryByText(/produk tercatat masih ada stok/)).not.toBeInTheDocument();
      expect(screen.getByText("D-01-OSK")).toBeInTheDocument();
      expect(screen.getByText("D-02-OSK")).toBeInTheDocument();
    });

    it("filter berisiko hanya tampilkan produk yg belum dihitung TAPI ada stok di lokasi ini", () => {
      (session.loc as any) = "gudang";
      session.counted = { gudang: { "D-01-OSK": { selisih: 0 } } };
      renderPage();
      fireEvent.click(screen.getByText(/⚠ Ada stok, belum dihitung/));
      expect(screen.queryByText("D-01-OSK")).not.toBeInTheDocument();
      expect(screen.getByText("D-02-OSK")).toBeInTheDocument();
    });

    it("produk yg belum dihitung tapi stok di lokasi ini memang 0 -> tidak ikut dihitung berisiko", () => {
      (session.loc as any) = "tegalgubug";
      session.counted = {};
      renderPage();
      expect(screen.queryByText(/produk tercatat masih ada stok/)).not.toBeInTheDocument();
      expect(screen.getByText("⚠ Ada stok, belum dihitung")).toBeInTheDocument();
    });
  });

  it("menampilkan info buku potongan per produk", () => {
    (session.loc as any) = "gudang";
    bukuState.map = {
      rows: {},
      sizes: {},
      kodes: { "D-01-OSK": { expected: 12, sold: 5, seharusnya: 7 } },
    };
    renderPage();
    expect(screen.getByText(/Buku potongan: seharusnya 7 pcs/)).toBeInTheDocument();
    bukuState.map = { rows: {}, sizes: {}, kodes: {} };
  });

  it("pencarian kode", () => {
    (session.loc as any) = "gudang";
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/Cari kode/), { target: { value: "D-02" } });
    expect(screen.queryByText("D-01-OSK")).not.toBeInTheDocument();
    expect(screen.getByText("D-02-OSK")).toBeInTheDocument();
  });

  it("produk baru tanpa stok tetap tampil di lokasi apa pun", () => {
    (session.loc as any) = "tegalgubug";
    renderPage();
    expect(screen.getByText("D-01-OSK")).toBeInTheDocument();
    expect(screen.getByText("D-02-OSK")).toBeInTheDocument();
  });

  it("tap produk → isi → simpan menyimpan & menandai sudah dihitung", async () => {
    (session.loc as any) = "gudang";
    renderPage();
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.change(screen.getByLabelText("HITAM, ukuran Midi"), { target: { value: "7" } });
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() => expect(saveFn).toHaveBeenCalled());
    const arg = saveFn.mock.calls[0][0];
    expect(arg.changed).toEqual({ r1: { gudang: 7 } });
    expect(session.markCounted).toHaveBeenCalledWith("gudang", "D-01-OSK", 2);
    expect(toastMock.success).toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.queryByLabelText("HITAM, ukuran Midi")).not.toBeInTheDocument(),
    );
  });

  describe("stok pasar melebihi produksi (rencana dari backend)", () => {
    const PLAN = {
      overflow: true,
      sizes: [
        {
          size: "Midi",
          produced: 5,
          total_after: 9,
          excess: 4,
          take_total: 4,
          unresolved: 0,
          adjustments: [{ warna: "HITAM", gudang_from: 5, gudang_to: 1, take: 4 }],
        },
      ],
    };

    async function isiPasar({ simpan = true } = {}) {
      (session.loc as any) = "cideng";
      renderPage();
      fireEvent.click(screen.getByText("D-01-OSK"));
      fireEvent.change(screen.getByLabelText("HITAM, ukuran Midi"), { target: { value: "4" } });
      if (simpan) fireEvent.click(screen.getByText("Simpan"));
    }

    it("tanpa kelebihan: langsung simpan, tidak ada info gudang", async () => {
      await isiPasar();
      await waitFor(() => expect(saveFn).toHaveBeenCalled());
      expect(planFn).toHaveBeenCalledWith({
        kode: "D-01-OSK",
        loc: "cideng",
        changes: [{ size: "Midi", warna: "HITAM", next: 4 }],
      });
      expect(screen.queryByTestId("overflow-info")).not.toBeInTheDocument();
      expect(saveFn.mock.calls[0][0].changed).toEqual({ r1: { cideng: 4 } });
    });

    it("kelebihan: info gudang berkurang tampil sebelum simpan & otomatis dipotong saat simpan", async () => {
      planFn.mockResolvedValue(PLAN);
      await isiPasar({ simpan: false });
      const info = await screen.findByTestId("overflow-info");
      expect(info).toHaveTextContent("Stok Gudang otomatis berkurang 4 pcs");
      expect(info).toHaveTextContent("gudang 5 → 1");
      expect(saveFn).not.toHaveBeenCalled();
      fireEvent.click(screen.getByText("Simpan"));
      expect(await screen.findByText("Kurangi stok gudang?")).toBeInTheDocument();
      expect(saveFn).not.toHaveBeenCalled();
      fireEvent.click(screen.getByText("Ya, lanjut"));
      await waitFor(() => expect(saveFn).toHaveBeenCalled());
      expect(saveFn.mock.calls[0][0].changed).toEqual({ r1: { cideng: 4, gudang: 1 } });
      expect(toastMock.success).toHaveBeenCalledWith(expect.stringContaining("dikurangi 4 pcs"));
    });

    it("batal di konfirmasi: tidak menyimpan", async () => {
      planFn.mockResolvedValue(PLAN);
      await isiPasar();
      await screen.findByText("Kurangi stok gudang?");
      fireEvent.click(screen.getByText("Batal", { selector: "button" }));
      await waitFor(() =>
        expect(screen.queryByText("Kurangi stok gudang?")).not.toBeInTheDocument(),
      );
      expect(saveFn).not.toHaveBeenCalled();
      expect(session.markCounted).not.toHaveBeenCalled();
    });

    it("di gudang tidak pernah minta rencana kelebihan", async () => {
      (session.loc as any) = "gudang";
      renderPage();
      fireEvent.click(screen.getByText("D-01-OSK"));
      fireEvent.change(screen.getByLabelText("HITAM, ukuran Midi"), { target: { value: "7" } });
      fireEvent.click(screen.getByText("Simpan"));
      await waitFor(() => expect(saveFn).toHaveBeenCalled());
      expect(planFn).not.toHaveBeenCalled();
    });

    // Ngorder = stok tersendiri, sama seperti Gudang — TIDAK PERNAH minta
    // rencana ambil dari lokasi lain ("stok gudang ya stok gudang").
    it("di ngorder tidak pernah minta rencana kelebihan (sama seperti gudang)", async () => {
      (session.loc as any) = "ngorder";
      renderPage();
      fireEvent.click(screen.getByText("D-01-OSK"));
      fireEvent.change(screen.getByLabelText("HITAM, ukuran Midi"), { target: { value: "7" } });
      fireEvent.click(screen.getByText("Simpan"));
      await waitFor(() => expect(saveFn).toHaveBeenCalled());
      expect(planFn).not.toHaveBeenCalled();
      expect(saveFn.mock.calls[0][0].changed).toEqual({ r1: { ngorder: 7 } });
    });
  });

  it("tanpa perubahan: tidak memanggil simpan ke database, tetap menandai sudah", async () => {
    (session.loc as any) = "gudang";
    renderPage();
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() => expect(session.markCounted).toHaveBeenCalledWith("gudang", "D-01-OSK", 0));
    expect(saveFn).not.toHaveBeenCalled();
  });

  it("gagal simpan → toast error, produk tidak ditandai", async () => {
    (session.loc as any) = "gudang";
    saveFn.mockRejectedValue(new Error("boom"));
    renderPage();
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.change(screen.getByLabelText("HITAM, ukuran Midi"), { target: { value: "7" } });
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith(
        "Gagal menyimpan hitungan. Coba lagi. Kalau masih gagal, hubungi admin.",
      ),
    );
    expect(session.markCounted).not.toHaveBeenCalled();
  });

  // Stok Opname (hitung per lokasi, termasuk Gudang) TIDAK PERNAH diblokir
  // simpannya karena "melebihi produksi" — itu angka turunan (produksi_batch
  // + buku potongan), sedangkan hitungan fisik admin adalah kebenaran
  // lapangan. Hasil cek ulang di sini hanya dipakai utk peringatan.
  it("hitung Gudang melebihi produksi: tetap tersimpan, hanya toast peringatan (bukan ditolak)", async () => {
    (session.loc as any) = "gudang";
    checkSemuaFn.mockResolvedValue({
      over: [{ size: "Midi", produced: 5, sold: 2, total_after: 9, excess: 6 }],
    });
    renderPage();
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.change(screen.getByLabelText("HITAM, ukuran Midi"), { target: { value: "7" } });
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith(
        "Perhatian: Midi stok 9 + terjual 2 melebihi produksi 5 (lebih 6). Tetap disimpan — cek data produksi/buku potongan.",
      ),
    );
    await waitFor(() => expect(saveFn).toHaveBeenCalled());
    expect(session.markCounted).toHaveBeenCalledWith("gudang", "D-01-OSK", 2);
    expect(toastMock.success).toHaveBeenCalled();
  });

  it("hitung Ngorder melebihi produksi: tetap tersimpan, hanya toast peringatan (sama seperti Gudang)", async () => {
    (session.loc as any) = "ngorder";
    checkSemuaFn.mockResolvedValue({
      over: [{ size: "Midi", produced: 5, sold: 2, total_after: 9, excess: 6 }],
    });
    renderPage();
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.change(screen.getByLabelText("HITAM, ukuran Midi"), { target: { value: "7" } });
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith(
        "Perhatian: Midi stok 9 + terjual 2 melebihi produksi 5 (lebih 6). Tetap disimpan — cek data produksi/buku potongan.",
      ),
    );
    await waitFor(() => expect(saveFn).toHaveBeenCalled());
    // selisih 7 (bukan 2 spt tes Gudang) karena fixture STOK tidak punya
    // nilai ngorder sebelumnya utk baris ini (default 0), beda dgn gudang:5.
    expect(session.markCounted).toHaveBeenCalledWith("ngorder", "D-01-OSK", 7);
    expect(toastMock.success).toHaveBeenCalled();
  });

  // Stok Opname TIDAK PERNAH diblokir simpannya oleh perbandingan ke
  // produksi/buku potongan — itu angka turunan, bisa saja belum lengkap,
  // sedangkan hasil hitung fisik admin adalah kebenaran lapangan. Kalau
  // hasil cek fresh (sinkron, tepat sebelum nulis ke DB) bilang "melebihi
  // produksi", admin cuma dikasih peringatan — data tetap disimpan.
  describe("Semua Lokasi — cek ulang fresh sebelum simpan (tetap simpan, hanya peringatan)", () => {
    it("melebihi produksi: tetap tersimpan, hanya toast peringatan (bukan ditolak)", async () => {
      checkSemuaFn.mockResolvedValueOnce({ over: [] }).mockResolvedValueOnce({
        over: [{ size: "Midi", produced: 5, sold: 2, total_after: 9, excess: 6 }],
      });
      (session.loc as any) = "semua";
      renderPage();
      fireEvent.click(screen.getByText("D-01-OSK"));
      fireEvent.change(screen.getByLabelText("HITAM, Midi, Gudang"), { target: { value: "7" } });
      await waitFor(() => expect(screen.getByText("Simpan")).not.toBeDisabled());
      fireEvent.click(screen.getByText("Simpan"));
      await waitFor(() =>
        expect(toastMock.error).toHaveBeenCalledWith(
          "Perhatian: Midi stok 9 + terjual 2 melebihi produksi 5 (lebih 6). Tetap disimpan — cek data produksi/buku potongan.",
        ),
      );
      await waitFor(() => expect(saveFn).toHaveBeenCalled());
      expect(session.markCounted).toHaveBeenCalledWith("semua", "D-01-OSK", 0);
    });

    it("lolos & tersimpan kalau hasil cek server terbaru TIDAK melebihi produksi", async () => {
      checkSemuaFn.mockResolvedValue({ over: [] });
      (session.loc as any) = "semua";
      renderPage();
      fireEvent.click(screen.getByText("D-01-OSK"));
      fireEvent.change(screen.getByLabelText("HITAM, Midi, Gudang"), { target: { value: "7" } });
      await waitFor(() => expect(screen.getByText("Simpan")).not.toBeDisabled());
      fireEvent.click(screen.getByText("Simpan"));
      await waitFor(() => expect(saveFn).toHaveBeenCalled());
      expect(toastMock.success).toHaveBeenCalledWith("D-01-OSK tersimpan (semua lokasi)");
      expect(session.markCounted).toHaveBeenCalledWith("semua", "D-01-OSK", 0);
    });
  });

  it("tidak ada kartu panduan panjang", () => {
    session.guideDismissed = false;
    renderPage();
    expect(screen.queryByText(/Cara pakai/)).not.toBeInTheDocument();
  });

  it("Mulai sesi baru meminta konfirmasi lalu reset penanda lokasi itu", () => {
    (session.loc as any) = "gudang";
    session.counted = { gudang: { "D-01-OSK": { selisih: 0 } } };
    renderPage();
    fireEvent.click(screen.getByText("Mulai sesi baru"));
    fireEvent.click(within(screen.getByText(/Reset penanda/).parentElement!).getByText("Ya"));
    expect(session.resetCounted).toHaveBeenCalledWith("gudang");
  });

  it("penanda belum masukin warna muncul di baris produk", () => {
    (session.loc as any) = "gudang";
    stokState.stokRows = [
      ...STOK,
      { id: "p9", kode: "D-02-OSK", size: "Midi", warna: "_", gudang: 4, cideng: 0, tegalgubug: 0 },
    ];
    renderPage();
    expect(screen.getByText("⚠ 4 pcs belum masukin warna")).toBeInTheDocument();
  });

  it("menampilkan foto produk kalau ada, placeholder kalau tidak", () => {
    (session.loc as any) = "gudang";
    useProductsMock.mockReturnValue({
      products: [
        {
          ...PRODUCTS[0],
          kode: "D-02-OSK",
          image: "https://res.cloudinary.com/demo/image/upload/foo.jpg",
        },
        { ...PRODUCTS[1], kode: "D-01-OSK", image: null },
      ],
      loading: false,
    });
    renderPage();
    const withImage = screen.getByText("D-02-OSK").closest("li");
    const withoutImage = screen.getByText("D-01-OSK").closest("li");
    expect(within(withImage as never).getByRole("img", { name: "D-02-OSK" })).toHaveAttribute(
      "src",
      expect.stringContaining("res.cloudinary.com"),
    );
    expect(within(withoutImage as never).queryByRole("img")).not.toBeInTheDocument();
    expect(within(withoutImage as never).getByText("—")).toBeInTheDocument();
  });

  it("dropdown lokasi menampilkan total pcs seluruh barang di lokasi itu", () => {
    stokState.stokRows = [
      {
        id: "z1",
        kode: "D-01-OSK",
        size: "Midi",
        warna: "HITAM",
        gudang: 5,
        cideng: 2,
        tegalgubug: 1,
      },
      {
        id: "z2",
        kode: "D-02-OSK",
        size: "Midi",
        warna: "_",
        gudang: 10,
        cideng: 0,
        tegalgubug: 4,
      },
    ];
    renderPage();
    expect(screen.getByTestId("total-gudang")).toHaveTextContent("15 pcs");
    expect(screen.getByTestId("total-cideng")).toHaveTextContent("2 pcs");
    expect(screen.getByTestId("total-tegalgubug")).toHaveTextContent("5 pcs");
  });
});
