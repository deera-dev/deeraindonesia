import { useSearchStore } from "@deera/shared/features/search/store";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TestRouter as MemoryRouter } from "../../../shared/testing/TestRouter";

const useProductsMock = vi.fn();
vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: (...a: any[]) => (useProductsMock as any)(...a),
}));
const toastMock = { success: vi.fn(), error: vi.fn() };
const pushToast = vi.fn();
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: toastMock,
  useToastStore: { getState: () => ({ push: pushToast }) },
}));
vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));
vi.mock("../../../shared/components/AdminBottomNav", () => ({ default: () => <div /> }));
vi.mock("../../../shared/components/AdminSidebar", () => ({ default: () => <div /> }));

const stokState = { stokRows: [] as unknown[], loading: false };
const bukuState = { map: {} };
const dueState = { list: [] as unknown[] };
const batch = { newPieces: [] as unknown[], refresh: vi.fn() };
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
  useNewPieces: () => batch,
  useCycleCountDueList: () => ({ dueList: dueState.list, loading: false }),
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
const row = (kode: string) => screen.getByText(kode).closest("article") as HTMLElement;
const listed = () =>
  [...document.querySelectorAll("article")].map((a) => a.textContent?.match(/D-\d+-[A-Z]+/)?.[0]);
const pickFilter = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  vi.clearAllMocks();
  useProductsMock.mockReturnValue({ products: PRODUCTS, loading: false });
  stokState.stokRows = STOK;
  stokState.loading = false;
  bukuState.map = { rows: {}, sizes: {}, kodes: {} };
  dueState.list = [];
  batch.newPieces = [];
  batch.refresh.mockImplementation(async () => batch.newPieces);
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
    expect(screen.getByRole("heading", { name: "Hitung di mana?" })).toBeInTheDocument();
    expect(screen.queryByText("D-01-OSK")).not.toBeInTheDocument();
  });

  it("chip Jatuh tempo menampilkan yang telat dihitung, bukan yang baru dikonfirmasi", () => {
    (session.loc as any) = "gudang";
    dueState.list = [
      { kode: "D-02-OSK", kategori: "A", lastCheckedAt: null, umur: Infinity, overdueBy: Infinity },
      { kode: "D-01-OSK", kategori: "C", lastCheckedAt: "x", umur: 95, overdueBy: 5 },
    ];
    const { unmount } = renderPage();
    pickFilter(/^Jatuh tempo\s*2$/);
    expect(listed()).toEqual(["D-02-OSK", "D-01-OSK"]);
    expect(row("D-02-OSK")).toHaveTextContent("Kategori A, belum pernah dihitung");
    expect(row("D-01-OSK")).toHaveTextContent("Kategori C, telat 5 hari");
    unmount();

    session.counted = { gudang: { "D-02-OSK": { at: new Date().toISOString(), selisih: 0 } } };
    renderPage();
    pickFilter(/^Jatuh tempo\s*1$/);
    expect(listed()).toEqual(["D-01-OSK"]);
  });

  it("jadwal dari Beranda membuka Gudang dan yang jatuh tempo, walau lokasi terakhir lain", async () => {
    (session.loc as any) = "cideng";
    useSearchStore.setState({ target: { page: "/stok/hitung", tab: "jadwal", open: "gudang" } });
    renderPage();
    expect(session.setLoc).toHaveBeenCalledWith("gudang");
    expect(await screen.findByRole("button", { name: /^Jatuh tempo/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("pencarian mencocokkan bahan, bukan nama produk dari data lama", () => {
    (session.loc as any) = "gudang";
    useProductsMock.mockReturnValue({
      products: PRODUCTS.map((p) => ({ ...p, nama: "Gamis Aisyah" })),
      loading: false,
    });
    renderPage();
    expect(screen.queryByText("Gamis Aisyah")).not.toBeInTheDocument();
    const search = screen.getByPlaceholderText("Cari kode atau bahan");
    fireEvent.change(search, { target: { value: "katun" } });
    expect(screen.getByText("D-02-OSK")).toBeInTheDocument();
    expect(screen.queryByText("D-01-OSK")).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: "aisyah" } });
    expect(screen.queryByText("D-02-OSK")).not.toBeInTheDocument();
  });

  it("memilih lokasi memanggil setLoc", () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /^Semua/ }));
    expect(session.setLoc).toHaveBeenCalledWith("semua");
    fireEvent.click(screen.getByRole("button", { name: /^Cideng/ }));
    expect(session.setLoc).toHaveBeenCalledWith("cideng");
  });

  it("Ganti lokasi membuka pilihan lokasi", () => {
    (session.loc as any) = "gudang";
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Ganti lokasi" }));
    const sheet = within(screen.getByRole("dialog", { name: "Hitung di mana?" }));
    fireEvent.click(sheet.getByRole("button", { name: /^Ngorder/ }));
    expect(session.setLoc).toHaveBeenCalledWith("ngorder");
  });

  it("dengan lokasi: mulai dari semua kode, terbaru dulu, angka catatan terlihat", () => {
    (session.loc as any) = "gudang";
    session.counted = { gudang: { "D-02-OSK": { selisih: 0 } } };
    renderPage();
    expect(listed()).toEqual(["D-01-OSK", "D-02-OSK"]);
    expect(screen.getByRole("button", { name: "Semua" })).toHaveAttribute("aria-pressed", "true");
    expect(row("D-02-OSK")).toHaveTextContent("✓ Sudah");
    expect(row("D-01-OSK")).toHaveTextContent("5 pcs di catatan");
    expect(row("D-02-OSK")).toHaveTextContent("3 pcs di catatan");
    expect(screen.getByText(/1 dari 2 kode/)).toBeInTheDocument();
  });

  describe("tombol Cocok", () => {
    beforeEach(() => {
      (session.loc as any) = "gudang";
      session.markCounted.mockResolvedValue(undefined);
    });

    it("satu tap menandai cocok, sama dengan simpan tanpa perubahan, stok tidak disentuh", async () => {
      renderPage();
      fireEvent.click(screen.getByRole("button", { name: "D-01-OSK cocok" }));
      await waitFor(() => expect(toastMock.success).toHaveBeenCalledWith("D-01-OSK cocok"));
      expect(session.markCounted).toHaveBeenCalledTimes(1);
      expect(session.markCounted).toHaveBeenCalledWith("gudang", "D-01-OSK", 0);
      expect(saveFn).not.toHaveBeenCalled();
      expect(planFn).not.toHaveBeenCalled();
    });

    it("gagal: pesan error, tidak dibilang cocok", async () => {
      session.markCounted.mockRejectedValueOnce(new Error("boom"));
      renderPage();
      fireEvent.click(screen.getByRole("button", { name: "D-01-OSK cocok" }));
      await waitFor(() => expect(toastMock.error).toHaveBeenCalled());
      expect(toastMock.success).not.toHaveBeenCalled();
    });

    const FRESH = [
      { kode: "D-01-OSK", batch_id: "b1", size: "Midi", warna: "HITAM", qty: 5, unchecked: 5 },
    ];

    it("produksi baru yang belum dicek kelihatan dan ikut beres waktu Cocok ditekan", async () => {
      batch.newPieces = FRESH;
      renderPage();
      expect(row("D-01-OSK")).toHaveTextContent("5 pcs produksi baru belum dicek");
      expect(row("D-02-OSK")).not.toHaveTextContent("belum dicek");
      fireEvent.click(screen.getByRole("button", { name: "D-01-OSK cocok" }));
      await waitFor(() => expect(session.markCounted).toHaveBeenCalled());
      expect(saveFn.mock.calls[0][0]).toMatchObject({
        changed: {},
        checked: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM" }],
      });
    });

    it("produksi yang baru dicatat di HP lain dilihat dulu, tidak langsung disimpan", async () => {
      batch.refresh.mockResolvedValue(FRESH);
      renderPage();
      fireEvent.click(screen.getByRole("button", { name: "D-01-OSK cocok" }));
      await waitFor(() => expect(toastMock.error).toHaveBeenCalled());
      expect(toastMock.error.mock.calls[0][0]).toContain("Cek lagi angkanya");
      expect(saveFn).not.toHaveBeenCalled();
      expect(session.markCounted).not.toHaveBeenCalled();
    });

    it("tanda belum dicek tidak muncul di pasar", () => {
      batch.newPieces = FRESH;
      (session.loc as any) = "cideng";
      renderPage();
      expect(screen.queryByText(/belum dicek/)).toBeNull();
    });

    it("tidak ada di Semua lokasi dan di kode yang sudah dihitung", () => {
      (session.loc as any) = "semua";
      const { unmount } = renderPage();
      expect(screen.queryByRole("button", { name: /cocok$/ })).toBeNull();
      unmount();
      (session.loc as any) = "gudang";
      session.counted = { gudang: { "D-01-OSK": { selisih: 0 } } };
      renderPage();
      pickFilter(/^Sudah/);
      expect(row("D-01-OSK")).toHaveTextContent("✓ Sudah");
      expect(screen.queryByRole("button", { name: /cocok$/ })).toBeNull();
    });
  });

  it("status sudah dihitung TIDAK lagi memakai 'selisih' stok lama", () => {
    (session.loc as any) = "gudang";
    session.counted = { gudang: { "D-01-OSK": { selisih: 0 }, "D-02-OSK": { selisih: -2 } } };
    renderPage();
    pickFilter(/^Sudah/);
    expect(screen.getAllByText("✓ Sudah")).toHaveLength(2);
    expect(screen.queryByText(/selisih|-2/i)).not.toBeInTheDocument();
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
    expect(row("D-01-OSK")).not.toHaveTextContent("beda");
    expect(row("D-02-OSK")).toHaveTextContent("Buku 10, beda -7");
    pickFilter(/^Beda buku\s*1$/);
    expect(screen.queryByText("D-01-OSK")).not.toBeInTheDocument();
    expect(screen.getByText("D-02-OSK")).toBeInTheDocument();
    bukuState.map = { rows: {}, sizes: {}, kodes: {} };
  });

  // Admin: "kita suka ga sadar ga ada kode B karena fisiknya udah ga ada
  // di gudang" — produk yg sistem catat ada stok tapi belum disentuh
  // sesi ini gampang terlewat krn admin cuma buka app utk barang yg
  // kelihatan fisiknya.
  describe("produk berisiko (sistem catat ada stok, belum dihitung sesi ini)", () => {
    const TANPA_STOK = { ...PRODUCTS[0], kode: "D-09-OSK", created_at: "2026-09-01" };

    beforeEach(() => {
      (session.loc as any) = "gudang";
      useProductsMock.mockReturnValue({ products: [TANPA_STOK, ...PRODUCTS], loading: false });
    });

    it("di Belum, yang masih ada stok di catatan ditaruh duluan, yang kosong di bawah", () => {
      renderPage();
      pickFilter(/^Belum/);
      expect(listed()).toEqual(["D-01-OSK", "D-02-OSK", "D-09-OSK"]);
      expect(
        screen.getByRole("heading", { name: "Masih ada stok di catatan" }).parentElement,
      ).toHaveTextContent("2");
      expect(
        screen.getByRole("heading", { name: "Kosong di catatan" }).parentElement,
      ).toHaveTextContent("1");
    });

    it("yang sudah dihitung hilang dari daftar Belum", () => {
      session.counted = { gudang: { "D-01-OSK": { selisih: 0 } } };
      renderPage();
      pickFilter(/^Belum/);
      expect(listed()).toEqual(["D-02-OSK", "D-09-OSK"]);
    });

    it("semua sudah dihitung: daftar Belum bilang selesai", () => {
      session.counted = {
        gudang: Object.fromEntries(
          ["D-01-OSK", "D-02-OSK", "D-09-OSK"].map((k) => [k, { selisih: 0 }]),
        ),
      };
      renderPage();
      pickFilter(/^Belum/);
      expect(screen.getByText("Semua kode di sini sudah dihitung.")).toBeInTheDocument();
    });

    it("lokasi yang memang kosong: tidak ada kelompok 'masih ada stok'", () => {
      (session.loc as any) = "tegalgubug";
      renderPage();
      pickFilter(/^Belum/);
      expect(screen.queryByText("Masih ada stok di catatan")).not.toBeInTheDocument();
      expect(listed()).toHaveLength(3);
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
    expect(row("D-01-OSK")).toHaveTextContent("Buku 7, beda -2");
    bukuState.map = { rows: {}, sizes: {}, kodes: {} };
  });

  it("pencarian kode", () => {
    (session.loc as any) = "gudang";
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/Cari kode/), { target: { value: "D-02" } });
    expect(screen.queryByText("D-01-OSK")).not.toBeInTheDocument();
    expect(screen.getByText("D-02-OSK")).toBeInTheDocument();
  });

  it("mencari kode yang sudah dihitung menawarkan semua kode", () => {
    (session.loc as any) = "gudang";
    session.counted = { gudang: { "D-02-OSK": { selisih: 0 } } };
    renderPage();
    pickFilter(/^Belum/);
    fireEvent.change(screen.getByPlaceholderText(/Cari kode/), { target: { value: "D-02" } });
    expect(screen.queryByText("D-02-OSK")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cari di semua kode" }));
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
    fireEvent.change(screen.getByLabelText("Jumlah HITAM, ukuran Midi"), {
      target: { value: "7" },
    });
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() => expect(saveFn).toHaveBeenCalled());
    const arg = saveFn.mock.calls[0][0];
    expect(arg.changed).toEqual({ r1: { gudang: 7 } });
    expect(session.markCounted).toHaveBeenCalledWith("gudang", "D-01-OSK", 2);
    await waitFor(() => expect(pushToast).toHaveBeenCalled());
    const [kind, msg, opts] = pushToast.mock.calls[0];
    expect([kind, msg]).toEqual(["success", "D-01-OSK tersimpan (stok +2)"]);
    expect(opts.action.label).toBe("Lihat riwayat");
    await waitFor(() =>
      expect(screen.queryByLabelText("Jumlah HITAM, ukuran Midi")).not.toBeInTheDocument(),
    );
  });

  it("riwayat selisih tidak menghalangi kode berikutnya, dibuka dari pesannya", async () => {
    (session.loc as any) = "gudang";
    renderPage();
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.change(screen.getByLabelText("Jumlah HITAM, ukuran Midi"), {
      target: { value: "7" },
    });
    fireEvent.click(screen.getByText("Simpan & Lanjut"));
    expect(await screen.findByRole("dialog", { name: "D-02-OSK" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: /Riwayat/ })).toBeNull();
    act(() => pushToast.mock.calls[0][2].action.onClick());
    expect(screen.getByRole("dialog", { name: "Riwayat D-01-OSK" })).toBeInTheDocument();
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
      fireEvent.change(screen.getByLabelText("Jumlah HITAM, ukuran Midi"), {
        target: { value: "4" },
      });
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
      expect(info).toHaveTextContent("Hitam: gudang 5 → 1");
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
      fireEvent.change(screen.getByLabelText("Jumlah HITAM, ukuran Midi"), {
        target: { value: "7" },
      });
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
      fireEvent.change(screen.getByLabelText("Jumlah HITAM, ukuran Midi"), {
        target: { value: "7" },
      });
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
    fireEvent.change(screen.getByLabelText("Jumlah HITAM, ukuran Midi"), {
      target: { value: "7" },
    });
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
    fireEvent.change(screen.getByLabelText("Jumlah HITAM, ukuran Midi"), {
      target: { value: "7" },
    });
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith(
        "Perhatian: Midi stok 9 + terjual 2 melebihi produksi 5 (lebih 6). Tetap disimpan, cek data produksi atau buku potongan.",
      ),
    );
    await waitFor(() => expect(saveFn).toHaveBeenCalled());
    expect(session.markCounted).toHaveBeenCalledWith("gudang", "D-01-OSK", 2);
    await waitFor(() =>
      expect(pushToast).toHaveBeenCalledWith("success", expect.any(String), expect.anything()),
    );
  });

  it("hitung Ngorder melebihi produksi: tetap tersimpan, hanya toast peringatan (sama seperti Gudang)", async () => {
    (session.loc as any) = "ngorder";
    checkSemuaFn.mockResolvedValue({
      over: [{ size: "Midi", produced: 5, sold: 2, total_after: 9, excess: 6 }],
    });
    renderPage();
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.change(screen.getByLabelText("Jumlah HITAM, ukuran Midi"), {
      target: { value: "7" },
    });
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith(
        "Perhatian: Midi stok 9 + terjual 2 melebihi produksi 5 (lebih 6). Tetap disimpan, cek data produksi atau buku potongan.",
      ),
    );
    await waitFor(() => expect(saveFn).toHaveBeenCalled());
    // selisih 7 (bukan 2 spt tes Gudang) karena fixture STOK tidak punya
    // nilai ngorder sebelumnya utk baris ini (default 0), beda dgn gudang:5.
    expect(session.markCounted).toHaveBeenCalledWith("ngorder", "D-01-OSK", 7);
    await waitFor(() =>
      expect(pushToast).toHaveBeenCalledWith("success", expect.any(String), expect.anything()),
    );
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
          "Perhatian: Midi stok 9 + terjual 2 melebihi produksi 5 (lebih 6). Tetap disimpan, cek data produksi atau buku potongan.",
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
    fireEvent.click(screen.getByRole("button", { name: "Menu lainnya" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Mulai sesi baru" }));
    expect(session.resetCounted).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Ya, mulai baru" }));
    expect(session.resetCounted).toHaveBeenCalledWith("gudang");
  });

  it("penanda belum masukin warna muncul di baris produk", () => {
    (session.loc as any) = "gudang";
    stokState.stokRows = [
      ...STOK,
      { id: "p9", kode: "D-02-OSK", size: "Midi", warna: "_", gudang: 4, cideng: 0, tegalgubug: 0 },
    ];
    renderPage();
    expect(screen.getByText("4 pcs belum ada warna")).toBeInTheDocument();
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
    expect(row("D-02-OSK").querySelector("img")).toHaveAttribute(
      "src",
      expect.stringContaining("res.cloudinary.com"),
    );
    expect(row("D-01-OSK").querySelector("img")).toBeNull();
  });

  it("pilihan lokasi menampilkan total pcs seluruh barang di lokasi itu", () => {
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
    expect(screen.getByRole("button", { name: "Gudang 15 pcs" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cideng 2 pcs" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "TegalGubug 5 pcs" })).toBeInTheDocument();
  });
});
