import { useSearchStore } from "@deera/shared/features/search/store";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TestRouter as MemoryRouter } from "../../../shared/testing/TestRouter";

vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));
vi.mock("../../../shared/components/AdminBottomNav", () => ({
  default: () => <div data-testid="bottom-nav" />,
}));
vi.mock("../../../shared/components/AdminSidebar", () => ({
  default: () => <div data-testid="sidebar" />,
}));

const toastMock = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
const pushToast = vi.hoisted(() => vi.fn());
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: toastMock,
  useToastStore: { getState: () => ({ push: pushToast }) },
}));

const mockUsePasarRestock = vi.fn();
const mockUseTargetSeriQty = vi.fn();
const mockUseCreateTransfer = vi.fn();
const createTransferFn = vi.fn();
vi.mock("../hooks", () => ({
  usePasarRestock: (...a) => mockUsePasarRestock(...a),
  useTargetSeriQty: (...a) => mockUseTargetSeriQty(...a),
  useCreateTransfer: (...a) => mockUseCreateTransfer(...a),
}));

const mockUseProducts = vi.fn();
vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: (...a) => mockUseProducts(...a),
}));

// getDefaultTargetMarket() asli bergantung hari ESOK dari tanggal sistem
// SAAT INI (bukan parameter yang bisa di-inject lewat PasarRestockPage) —
// tanpa ini, test yg mengandalkan default market jadi lulus/gagal
// tergantung hari apa test ini dijalankan. Default dikunci ke "cideng" di
// sini; export lain (marketLabel, MARKETS, dll) tetap pakai implementasi asli.
vi.mock("../utils", async () => {
  const actual = await vi.importActual<Record<string, unknown>>("../utils");
  return { ...actual, getDefaultTargetMarket: () => "cideng" };
});

vi.mock("../../ngorder-pack", () => ({
  NgorderPack: ({ children }) => <div data-testid="ngorder-pack">{children}</div>,
}));

import PasarRestockPage from "./PasarRestockPage";

const detail = (o = {}) => ({
  size: "Midi",
  warna: "HITAM",
  marketQty: 1,
  gudangQty: 10,
  otherQty: 0,
  otherMarket: "tegalgubug",
  total: 20,
  target: 3,
  butuh: 2,
  menipis: true,
  hampirHabis: false,
  ...o,
});
const RESTOCK = [
  {
    kode: "D-01-OSK",
    details: [detail({})],
    maxButuh: 2,
    anyHampirHabis: false,
    tanggal: "2026-02-01",
  },
  {
    kode: "D-06-HBS",
    details: [
      detail({ warna: "BIRU", marketQty: 0, total: 2, target: 2, butuh: 2, hampirHabis: true }),
    ],
    maxButuh: 2,
    anyHampirHabis: true,
    tanggal: "2026-01-01",
  },
];
const TIDAK = [
  {
    kode: "D-02-SFN",
    details: [{ size: "Gamis", warna: "MERAH", marketQty: 5 }],
    totalMarketQty: 5,
  },
];

function renderPage() {
  return render(
    <MemoryRouter>
      <PasarRestockPage />
    </MemoryRouter>,
  );
}

let targetByMarket;
let setTargetMock;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-08-23T12:00:00"));
  vi.clearAllMocks();
  mockUsePasarRestock.mockReturnValue({
    restockList: RESTOCK,
    tidakBergerakList: TIDAK,
    loading: false,
  });
  targetByMarket = { cideng: 2, tegalgubug: 3 };
  setTargetMock = vi.fn();
  mockUseTargetSeriQty.mockImplementation((market) => ({
    target: targetByMarket[market],
    setTarget: setTargetMock,
  }));
  mockUseCreateTransfer.mockReturnValue(createTransferFn);
  createTransferFn.mockResolvedValue({ id: "t1" });
  mockUseProducts.mockReturnValue({
    products: [{ kode: "D-01-OSK", image: "https://res.cloudinary.com/x/image/upload/v1/d01.png" }],
    loading: false,
  });
});

afterEach(() => {
  vi.useRealTimers();
});

function onlyCard(details, extra = {}) {
  mockUsePasarRestock.mockReturnValue({
    restockList: [{ kode: "D-53-LBR", details, maxButuh: 2, anyHampirHabis: false, ...extra }],
    tidakBergerakList: [],
    loading: false,
  });
}

const row = (kode) => screen.getByText(kode).closest("article") as HTMLElement;
const bar = () => screen.getByRole("status");
const createButton = () => screen.getByRole("button", { name: "Buat Transfer" });
const pick = (kode) => screen.getByRole("button", { name: new RegExp(`^Bawa ${kode}`) });

describe("PasarRestockPage", () => {
  it("renders judul & market picker", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Persiapan Pasar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cideng" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Tegalgubug" })).toBeInTheDocument();
  });

  it("satu baris per produk: jumlah yang dibawa per warna dan peringatan stok", () => {
    renderPage();
    expect(row("D-01-OSK")).toHaveTextContent("Bawa 2 pcs");
    expect(row("D-01-OSK")).toHaveTextContent("Midi: Hitam 2");
    expect(row("D-06-HBS")).toHaveTextContent("Stok hampir habis: Biru");
  });

  it("lembar warna memuat angka tiap lokasi dan catatan bawa balik", async () => {
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "Ubah warna D-06-HBS" }));
    const sheet = screen.getByRole("dialog", { name: "D-06-HBS" });
    expect(sheet).toHaveTextContent("Midi, Biru");
    expect(sheet).toHaveTextContent("Cideng 0, Gudang 10, Tegalgubug 0");
    expect(sheet).toHaveTextContent("bawa balik ke gudang dulu");
  });

  it("transfer yang masih menunggu disebut di baris dan di lembar warna", async () => {
    onlyCard([detail({ pendingQty: 1 })]);
    renderPage();
    expect(row("D-53-LBR")).toHaveTextContent("1 pcs sudah ada di transfer lain");
    await userEvent.click(screen.getByRole("button", { name: "Ubah warna D-53-LBR" }));
    expect(screen.getByText(/1 pcs sudah di transfer lain ke Cideng/)).toBeInTheDocument();
  });

  it("menampilkan tanda Baru kalau produksi masih dalam window PRODUK_BARU_DAYS, tidak kalau sudah lama/tidak ada tanggal", () => {
    const day = (ago) => {
      const d = new Date();
      d.setDate(d.getDate() - ago);
      return d.toISOString().slice(0, 10);
    };
    const card = { details: [detail({})], maxButuh: 2, anyHampirHabis: false };
    mockUsePasarRestock.mockReturnValue({
      restockList: [
        { kode: "D-10-NEW", ...card, tanggal: day(1) },
        { kode: "D-11-OLD", ...card, tanggal: day(30) },
        { kode: "D-12-NOTGL", ...card },
      ],
      tidakBergerakList: [],
      loading: false,
    });
    renderPage();
    expect(row("D-10-NEW")).toHaveTextContent("Baru");
    expect(row("D-11-OLD")).not.toHaveTextContent("Baru");
    expect(row("D-12-NOTGL")).not.toHaveTextContent("Baru");
  });

  it("menampilkan foto produk kalau ada, tidak render <img> kalau produk tidak punya foto", () => {
    renderPage();
    expect(row("D-01-OSK").querySelector("img")).toHaveAttribute(
      "src",
      expect.stringContaining("d01.png"),
    );
    expect(row("D-06-HBS").querySelector("img")).toBeNull();
  });

  // Admin: "bikin pusing, balikin lagi aja sortnya ya atau buat fitur sort
  // tapi defaultnya adalah berdasarkan produk terbaru".
  describe("sort kartu restock (Terbaru default, Mendesak opsional)", () => {
    const card = (kode, tanggal, o = {}) => ({
      kode,
      details: [detail({})],
      maxButuh: 1,
      anyHampirHabis: false,
      tanggal,
      ...o,
    });
    const order = () =>
      [...screen.getByRole("region", { name: "Perlu dibawa" }).querySelectorAll("article")].map(
        (c) => c.textContent,
      );

    beforeEach(() => {
      mockUsePasarRestock.mockReturnValue({
        restockList: [
          card("D-20-LAMA", "2020-01-01"),
          card("D-21-BARU", "2020-01-20"),
          card("D-22-MENDESAK", "2020-01-05", { maxButuh: 9, anyHampirHabis: true }),
        ],
        tidakBergerakList: [],
        loading: false,
      });
    });

    it("default Terbaru: tanggal produksi paling baru duluan", () => {
      renderPage();
      expect(screen.getByRole("button", { name: "Terbaru" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(screen.getByRole("button", { name: "Mendesak" })).toHaveAttribute(
        "aria-pressed",
        "false",
      );
      expect(order()[0]).toContain("D-21-BARU");
      expect(order()[1]).toContain("D-22-MENDESAK");
      expect(order()[2]).toContain("D-20-LAMA");
    });

    it("klik Mendesak: hampir habis & butuh terbesar duluan", async () => {
      renderPage();
      await userEvent.click(screen.getByRole("button", { name: "Mendesak" }));
      expect(order()[0]).toContain("D-22-MENDESAK");
      expect(screen.getByRole("button", { name: "Mendesak" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });
  });

  describe("foto produk -> buka lightbox full size", () => {
    it("tombol Lihat foto membuka PhotoLightbox dgn foto resolusi lebih besar", async () => {
      renderPage();
      await userEvent.click(screen.getByRole("button", { name: "Ubah warna D-01-OSK" }));
      await userEvent.click(screen.getByRole("button", { name: "Lihat foto D-01-OSK" }));
      const lightboxImg = screen.getByAltText("Foto");
      expect(lightboxImg).toHaveAttribute("src", expect.stringContaining("d01.png"));
      expect(lightboxImg.getAttribute("src")).toContain("w_1400");
      const lightbox = within(lightboxImg.parentElement!);
      await userEvent.click(lightbox.getByRole("button", { name: "Tutup" }));
      expect(screen.queryByAltText("Foto")).toBeNull();
      expect(screen.getByRole("dialog", { name: "D-01-OSK" })).toBeInTheDocument();
    });

    it("produk tanpa foto: tidak ada tombol lihat foto", async () => {
      renderPage();
      await userEvent.click(screen.getByRole("button", { name: "Ubah warna D-06-HBS" }));
      expect(screen.queryByRole("button", { name: "Lihat foto D-06-HBS" })).toBeNull();
    });
  });

  it("produk tidak bergerak dilipat dan bisa dibuka", async () => {
    renderPage();
    expect(screen.queryByText("D-02-SFN")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /Tidak bergerak/ }));
    expect(row("D-02-SFN")).toHaveTextContent("Gamis Merah 5");
  });

  it("ganti market memanggil usePasarRestock dengan pasar baru & target pasar itu", async () => {
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "Tegalgubug" }));
    expect(mockUsePasarRestock).toHaveBeenLastCalledWith("tegalgubug", 3);
  });

  it("shows loading state", () => {
    mockUsePasarRestock.mockReturnValue({ restockList: [], tidakBergerakList: [], loading: true });
    renderPage();
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("shows empty state kalau backend mengembalikan daftar kosong", () => {
    mockUsePasarRestock.mockReturnValue({ restockList: [], tidakBergerakList: [], loading: false });
    renderPage();
    expect(screen.getByText(/masih aman/)).toBeInTheDocument();
    expect(screen.getByText(/masih bergerak/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Buat Transfer" })).toBeNull();
  });

  describe("target minimal seri (editable, default beda per pasar)", () => {
    async function openTarget() {
      await userEvent.click(screen.getByRole("button", { name: "Menu lainnya" }));
      await userEvent.click(screen.getByRole("menuitem", { name: /Ubah target minimal/ }));
    }

    it("default cideng=2 ditampilkan di daftar dan di isian", async () => {
      renderPage();
      expect(screen.getByText(/target 2 per warna$/)).toBeInTheDocument();
      await openTarget();
      expect(screen.getByLabelText("Jumlah target Cideng")).toHaveValue("2");
    });

    it("tegalgubug default=3 saat pasar itu dipilih", async () => {
      renderPage();
      await userEvent.click(screen.getByRole("button", { name: "Tegalgubug" }));
      await openTarget();
      expect(screen.getByLabelText("Jumlah target Tegalgubug")).toHaveValue("3");
    });

    it("mengubah angka memanggil setTarget dari hook, kosong jadi 1", async () => {
      renderPage();
      await openTarget();
      const input = screen.getByLabelText("Jumlah target Cideng");
      fireEvent.change(input, { target: { value: "5" } });
      expect(setTargetMock).toHaveBeenLastCalledWith(5);
      fireEvent.change(input, { target: { value: "" } });
      expect(setTargetMock).toHaveBeenLastCalledWith(1);
    });
  });

  describe("pilih produk -> Buat Transfer", () => {
    const FIVE = ["HITAM", "NAVY", "MAROON", "OLIVE", "BIRU"].map((warna) => detail({ warna }));

    it("tombol Buat Transfer selalu kelihatan, mati sebelum ada yang dipilih", () => {
      renderPage();
      expect(createButton()).toBeDisabled();
    });

    it("satu tap membawa semua warna produk itu, tap lagi membatalkan", async () => {
      onlyCard(FIVE);
      renderPage();
      expect(row("D-53-LBR")).toHaveTextContent("Midi: Hitam 2, Navy 2, Maroon 2, +2 warna");
      await userEvent.click(pick("D-53-LBR"));
      expect(pick("D-53-LBR")).toHaveAttribute("aria-pressed", "true");
      expect(bar()).toHaveTextContent("1 produk10 pcs");
      await userEvent.click(createButton());
      expect(createTransferFn).toHaveBeenCalledWith({
        fromLocation: "gudang",
        toLocation: "cideng",
        notes: "Restock pasar Cideng (Persiapan Pasar)",
        items: ["HITAM", "NAVY", "MAROON", "OLIVE", "BIRU"].map((warna) => ({
          kode: "D-53-LBR",
          size: "Midi",
          warna,
          qty: 2,
        })),
      });
    });

    it("tap kedua membatalkan produk itu", async () => {
      onlyCard(FIVE);
      renderPage();
      await userEvent.click(pick("D-53-LBR"));
      await userEvent.click(pick("D-53-LBR"));
      expect(createButton()).toBeDisabled();
    });

    it("angka di baris, di bar, dan yang dikirim ikut daftar terbaru", async () => {
      onlyCard([detail({ warna: "HITAM" }), detail({ warna: "PUTIH" })]);
      const { rerender } = renderPage();
      await userEvent.click(pick("D-53-LBR"));
      expect(bar()).toHaveTextContent("1 produk4 pcs");
      onlyCard([
        detail({ warna: "HITAM", butuh: 5, gudangQty: 3 }),
        detail({ warna: "PUTIH", butuh: 1 }),
      ]);
      rerender(
        <MemoryRouter>
          <PasarRestockPage />
        </MemoryRouter>,
      );
      expect(row("D-53-LBR")).toHaveTextContent("Bawa 4 pcs");
      expect(row("D-53-LBR")).toHaveTextContent("Midi: Hitam 3, Putih 1");
      expect(bar()).toHaveTextContent("1 produk4 pcs");
      await userEvent.click(createButton());
      expect(createTransferFn.mock.calls[0][0].items).toEqual([
        { kode: "D-53-LBR", size: "Midi", warna: "HITAM", qty: 3 },
        { kode: "D-53-LBR", size: "Midi", warna: "PUTIH", qty: 1 },
      ]);
    });

    it("produk yang hilang dari daftar tidak ikut dihitung atau dikirim", async () => {
      const { rerender } = renderPage();
      await userEvent.click(screen.getByText("Pilih semua"));
      onlyCard([detail({})]);
      rerender(
        <MemoryRouter>
          <PasarRestockPage />
        </MemoryRouter>,
      );
      expect(bar()).toHaveTextContent("Belum ada pilihan");
      expect(createButton()).toBeDisabled();
    });

    it("warna bisa dikurangi satu-satu lewat Ubah warna", async () => {
      onlyCard([detail({ warna: "HITAM" }), detail({ warna: "PUTIH", butuh: 1 })]);
      renderPage();
      await userEvent.click(pick("D-53-LBR"));
      await userEvent.click(screen.getByRole("button", { name: "Ubah warna D-53-LBR" }));
      await userEvent.click(screen.getByRole("checkbox", { name: /HITAM/ }));
      await userEvent.click(screen.getByRole("button", { name: "Selesai" }));
      expect(row("D-53-LBR")).toHaveTextContent("Bawa 1 pcs");
      await userEvent.click(createButton());
      expect(createTransferFn.mock.calls[0][0].items).toEqual([
        { kode: "D-53-LBR", size: "Midi", warna: "PUTIH", qty: 1 },
      ]);
    });

    it("warna 'Cukup' (butuh=0) tidak punya checkbox dan tidak ikut dibawa", async () => {
      onlyCard([detail({ butuh: 0, menipis: false }), detail({ warna: "PUTIH", butuh: 1 })]);
      renderPage();
      expect(row("D-53-LBR")).toHaveTextContent("Bawa 1 pcs");
      await userEvent.click(screen.getByRole("button", { name: "Ubah warna D-53-LBR" }));
      expect(screen.getAllByRole("checkbox").length).toBe(1);
      expect(screen.getByRole("dialog")).toHaveTextContent("Cukup");
    });

    it("berhasil -> pesan dengan jalan langsung ke transfernya, pilihan kosong lagi", async () => {
      renderPage();
      await userEvent.click(pick("D-01-OSK"));
      await userEvent.click(createButton());
      expect(createTransferFn).toHaveBeenCalledWith(
        expect.objectContaining({
          fromLocation: "gudang",
          toLocation: "cideng",
          items: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 2 }],
        }),
      );
      const [kind, msg, opts] = pushToast.mock.calls[0];
      expect(kind).toBe("success");
      expect(msg).toContain("2 pcs");
      expect(opts.action.label).toBe("Buka transfer");
      opts.action.onClick();
      expect(useSearchStore.getState().target).toEqual({
        page: "/stok/transfer",
        tab: "pending",
        open: "t1",
      });
      expect(createButton()).toBeDisabled();
    });

    it("Pilih semua mencentang semua warna butuh>0 dari kedua kartu, tap lagi membatalkan", async () => {
      renderPage();
      await userEvent.click(screen.getByText("Pilih semua"));
      expect(bar()).toHaveTextContent("2 produk4 pcs");
      await userEvent.click(screen.getByText("Batal semua"));
      expect(createButton()).toBeDisabled();
    });

    it("gagal membuat transfer -> toast.error, bukan toast.success, pilihan tetap ada", async () => {
      createTransferFn.mockRejectedValueOnce(new Error("gagal jaringan"));
      renderPage();
      await userEvent.click(pick("D-01-OSK"));
      await userEvent.click(createButton());
      expect(toastMock.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal membuat transfer"),
      );
      expect(pushToast).not.toHaveBeenCalled();
      expect(bar()).toHaveTextContent("1 produk2 pcs");
    });

    it("ganti pasar mengosongkan pilihan sebelumnya", async () => {
      renderPage();
      await userEvent.click(pick("D-01-OSK"));
      expect(createButton()).toBeEnabled();
      await userEvent.click(screen.getByRole("button", { name: "Tegalgubug" }));
      expect(createButton()).toBeDisabled();
    });

    // Admin: "kok bisa ke transfer 2? sedangkan di gudang cuma ada 1? kalau
    // sesuai behavior kan harusnya cuma ambil dari gudang": transfer
    // SELALU dari Gudang, qty tidak boleh lebih dari stok Gudang yang ada.
    describe("qty transfer di-cap ke stok Gudang yang benar-benar ada (bugfix)", () => {
      it("Gudang kurang dari butuh -> tetap bisa dibawa, qty yg dikirim di-cap + catatan", async () => {
        onlyCard([detail({ warna: "UNGU", butuh: 2, gudangQty: 1 })]);
        renderPage();
        expect(row("D-53-LBR")).toHaveTextContent("Gudang kurang: Ungu 1 dari 2");
        await userEvent.click(screen.getByRole("button", { name: "Ubah warna D-53-LBR" }));
        expect(
          screen.getByText(/Gudang cuma ada 1, bisa kirim 1 dari butuh 2/),
        ).toBeInTheDocument();
        await userEvent.click(screen.getByRole("checkbox"));
        await userEvent.click(screen.getByRole("button", { name: "Selesai" }));
        await userEvent.click(createButton());
        expect(createTransferFn).toHaveBeenCalledWith(
          expect.objectContaining({
            items: [{ kode: "D-53-LBR", size: "Midi", warna: "UNGU", qty: 1 }],
          }),
        );
      });

      it("Gudang 0 -> produknya tidak bisa dipilih, alasannya tertulis", async () => {
        onlyCard([detail({ warna: "UNGU", butuh: 2, gudangQty: 0 })]);
        renderPage();
        expect(screen.queryByRole("button", { name: /^Bawa/ })).toBeNull();
        expect(row("D-53-LBR")).toHaveTextContent("Gudang kosong");
        await userEvent.click(screen.getByRole("button", { name: "Lihat warna D-53-LBR" }));
        const sheet = within(screen.getByRole("dialog"));
        expect(sheet.queryAllByRole("checkbox").length).toBe(0);
        expect(sheet.getByText(/Gudang kosong/)).toBeInTheDocument();
      });

      it("Pilih semua ikut meng-cap qty & melewati baris yang Gudang-nya 0", async () => {
        onlyCard([
          detail({ warna: "UNGU", butuh: 2, gudangQty: 1 }),
          detail({ warna: "HITAM", butuh: 2, gudangQty: 0 }),
        ]);
        renderPage();
        await userEvent.click(screen.getByText("Pilih semua"));
        await userEvent.click(createButton());
        expect(createTransferFn).toHaveBeenCalledWith(
          expect.objectContaining({
            items: [{ kode: "D-53-LBR", size: "Midi", warna: "UNGU", qty: 1 }],
          }),
        );
      });
    });
  });
});

describe("Ngorder", () => {
  it("shows the trip list in place of the market's, and back again", async () => {
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "Ngorder" }));
    expect(screen.getByTestId("ngorder-pack")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Perlu dibawa" })).not.toBeInTheDocument();
    expect(mockUsePasarRestock.mock.lastCall?.[0]).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Tegalgubug" }));
    expect(screen.queryByTestId("ngorder-pack")).not.toBeInTheDocument();
  });

  it("opens straight away from the search or a trip", async () => {
    renderPage();
    act(() => useSearchStore.getState().setTarget({ page: "/stok/pasar", tab: "ngorder" }));
    expect(await screen.findByTestId("ngorder-pack")).toBeInTheDocument();
  });
});
