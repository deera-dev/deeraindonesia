import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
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
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: toastMock }));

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

describe("PasarRestockPage", () => {
  it("renders judul & market picker", () => {
    renderPage();
    expect(screen.getByText("Persiapan Pasar")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cideng" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tegalgubug" })).toBeInTheDocument();
  });

  it("menampilkan kartu restock apa adanya dari backend", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: "Cideng" }));
    const section = screen.getByText("Perlu Direstock").closest("section");
    expect(section).toHaveTextContent("D-01-OSK");
    expect(section).toHaveTextContent("Menipis · butuh 2");
    expect(section).toHaveTextContent("Midi · HITAM");
    expect(section).toHaveTextContent("Hampir Habis · bawa 2");
    expect(section).toHaveTextContent("bawa balik ke gudang dulu");
  });

  it("menampilkan catatan kalau sebagian/semua kebutuhan sudah dalam transfer pending", async () => {
    mockUsePasarRestock.mockReturnValue({
      restockList: [
        {
          kode: "D-09-XYZ",
          details: [detail({ pendingQty: 1 })],
          maxButuh: 2,
          anyHampirHabis: false,
        },
      ],
      tidakBergerakList: [],
      loading: false,
    });
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: "Cideng" }));
    expect(screen.getByText(/1 pcs sudah di transfer pending ke Cideng/)).toBeInTheDocument();
  });

  it("judul Persiapan Pasar dengan penjelasan satu kalimat", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Persiapan Pasar" })).toBeInTheDocument();
    expect(screen.getByText(/stok menipis dan produk tidak bergerak/)).toBeInTheDocument();
  });

  it("menampilkan tanda Baru kalau produksi masih dalam window PRODUK_BARU_DAYS, tidak kalau sudah lama/tidak ada tanggal", async () => {
    const now = new Date();
    const recent = new Date(now);
    recent.setDate(recent.getDate() - 1);
    const old = new Date(now);
    old.setDate(old.getDate() - 30);
    mockUsePasarRestock.mockReturnValue({
      restockList: [
        {
          kode: "D-10-NEW",
          details: [detail({})],
          maxButuh: 2,
          anyHampirHabis: false,
          tanggal: recent.toISOString().slice(0, 10),
        },
        {
          kode: "D-11-OLD",
          details: [detail({})],
          maxButuh: 2,
          anyHampirHabis: false,
          tanggal: old.toISOString().slice(0, 10),
        },
        { kode: "D-12-NOTGL", details: [detail({})], maxButuh: 2, anyHampirHabis: false },
      ],
      tidakBergerakList: [],
      loading: false,
    });
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: "Cideng" }));
    const cardBaru = screen.getByText("D-10-NEW").closest("div.bg-aurum-surface");
    expect(cardBaru).toHaveTextContent("Baru");
    const cardLama = screen.getByText("D-11-OLD").closest("div.bg-aurum-surface");
    expect(cardLama).not.toHaveTextContent("Baru");
    const cardNoTanggal = screen.getByText("D-12-NOTGL").closest("div.bg-aurum-surface");
    expect(cardNoTanggal).not.toHaveTextContent("Baru");
  });

  it("menampilkan foto produk kalau ada, tidak render <img> kalau produk tidak punya foto", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: "Cideng" }));
    const card1 = screen.getByText("D-01-OSK").closest("div.bg-aurum-surface");
    expect(card1!.querySelector("img")).toHaveAttribute("src", expect.stringContaining("d01.png"));
    const card2 = screen.getByText("D-06-HBS").closest("div.bg-aurum-surface");
    expect(card2!.querySelector("img")).toBeNull();
  });

  // Admin: "bikin pusing, balikin lagi aja sortnya ya atau buat fitur sort
  // tapi defaultnya adalah berdasarkan produk terbaru" — default Terbaru,
  // Urgensi tetap tersedia sbg pilihan.
  describe("sort kartu restock (Terbaru default, Urgensi opsional)", () => {
    const SORT_RESTOCK = [
      {
        kode: "D-20-LAMA",
        details: [detail({})],
        maxButuh: 1,
        anyHampirHabis: false,
        tanggal: "2020-01-01",
      },
      {
        kode: "D-21-BARU",
        details: [detail({})],
        maxButuh: 1,
        anyHampirHabis: false,
        tanggal: "2020-01-20",
      },
      {
        kode: "D-22-MENDESAK",
        details: [detail({})],
        maxButuh: 9,
        anyHampirHabis: true,
        tanggal: "2020-01-05",
      },
    ];

    function cardOrder(section) {
      return [...section.querySelectorAll("div.bg-aurum-surface")].map((c) => c.textContent);
    }

    it("tombol Terbaru aktif secara default", async () => {
      const user = userEvent.setup();
      mockUsePasarRestock.mockReturnValue({
        restockList: SORT_RESTOCK,
        tidakBergerakList: [],
        loading: false,
      });
      renderPage();
      await user.click(screen.getByRole("button", { name: "Cideng" }));
      expect(screen.getByRole("button", { name: "Terbaru" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(screen.getByRole("button", { name: "Urgensi" })).toHaveAttribute(
        "aria-pressed",
        "false",
      );
    });

    it("default Terbaru: tanggal produksi paling baru duluan", async () => {
      const user = userEvent.setup();
      mockUsePasarRestock.mockReturnValue({
        restockList: SORT_RESTOCK,
        tidakBergerakList: [],
        loading: false,
      });
      renderPage();
      await user.click(screen.getByRole("button", { name: "Cideng" }));
      const order = cardOrder(screen.getByText("Perlu Direstock").closest("section"));
      expect(order[0]).toContain("D-21-BARU");
      expect(order[1]).toContain("D-22-MENDESAK");
      expect(order[2]).toContain("D-20-LAMA");
    });

    it("klik Urgensi: hampir habis & butuh terbesar duluan", async () => {
      const user = userEvent.setup();
      mockUsePasarRestock.mockReturnValue({
        restockList: SORT_RESTOCK,
        tidakBergerakList: [],
        loading: false,
      });
      renderPage();
      await user.click(screen.getByRole("button", { name: "Cideng" }));
      await user.click(screen.getByRole("button", { name: "Urgensi" }));
      const order = cardOrder(screen.getByText("Perlu Direstock").closest("section"));
      expect(order[0]).toContain("D-22-MENDESAK");
      expect(screen.getByRole("button", { name: "Urgensi" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });
  });

  describe("klik foto produk -> buka lightbox full size", () => {
    it("klik thumbnail membuka PhotoLightbox dgn foto resolusi lebih besar", async () => {
      const user = userEvent.setup();
      renderPage();
      await user.click(screen.getByRole("button", { name: "Cideng" }));
      await user.click(screen.getByRole("button", { name: "Lihat foto D-01-OSK" }));
      const lightboxImg = screen.getByAltText("Foto");
      expect(lightboxImg).toHaveAttribute("src", expect.stringContaining("d01.png"));
      expect(lightboxImg.getAttribute("src")).toContain("w_1400");
    });

    it("tutup lightbox dgn tombol close", async () => {
      const user = userEvent.setup();
      renderPage();
      await user.click(screen.getByRole("button", { name: "Cideng" }));
      await user.click(screen.getByRole("button", { name: "Lihat foto D-01-OSK" }));
      expect(screen.getByAltText("Foto")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Tutup" }));
      expect(screen.queryByAltText("Foto")).toBeNull();
    });

    it("produk tanpa foto: tidak ada tombol lihat foto", async () => {
      const user = userEvent.setup();
      renderPage();
      await user.click(screen.getByRole("button", { name: "Cideng" }));
      expect(screen.queryByRole("button", { name: "Lihat foto D-06-HBS" })).toBeNull();
    });
  });

  it("menampilkan kartu tidak bergerak dari backend", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: "Cideng" }));
    expect(screen.getByText("Tidak Bergerak").closest("section")).toHaveTextContent("D-02-SFN");
  });

  it("ganti market memanggil usePasarRestock dengan pasar baru & target pasar itu", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: "Tegalgubug" }));
    expect(mockUsePasarRestock).toHaveBeenLastCalledWith("tegalgubug", 3);
  });

  it("shows loading state", () => {
    mockUsePasarRestock.mockReturnValue({ restockList: [], tidakBergerakList: [], loading: true });
    renderPage();
    expect(screen.getAllByText("Memuat...").length).toBeGreaterThan(0);
  });

  it("shows empty state kalau backend mengembalikan daftar kosong", () => {
    mockUsePasarRestock.mockReturnValue({ restockList: [], tidakBergerakList: [], loading: false });
    renderPage();
    expect(screen.getByText(/masih aman/)).toBeInTheDocument();
    expect(screen.getByText(/masih bergerak/)).toBeInTheDocument();
  });

  describe("target minimal seri (editable, default beda per pasar)", () => {
    it("default cideng=2 ditampilkan di input & teks deskripsi", () => {
      renderPage();
      expect(screen.getByLabelText("Target minimal seri Cideng")).toHaveValue(2);
      expect(screen.getByText(/target 2 pcs per warna/)).toBeInTheDocument();
    });

    it("tegalgubug default=3 saat pasar itu dipilih", async () => {
      const user = userEvent.setup();
      renderPage();
      await user.click(screen.getByRole("button", { name: "Tegalgubug" }));
      expect(screen.getByLabelText("Target minimal seri Tegalgubug")).toHaveValue(3);
    });

    it("mengubah angka memanggil setTarget dari hook", () => {
      renderPage();
      const input = screen.getByLabelText("Target minimal seri Cideng");
      fireEvent.change(input, { target: { value: "5" } });
      expect(setTargetMock).toHaveBeenCalledWith(5);
    });
  });

  describe("checklist restock -> Buat Transfer", () => {
    it("baris dengan butuh>0 punya checkbox, baris 'Cukup' (butuh=0) tidak", async () => {
      mockUsePasarRestock.mockReturnValue({
        restockList: [
          {
            kode: "D-09-XYZ",
            details: [detail({ butuh: 0, menipis: false }), detail({ warna: "PUTIH", butuh: 1 })],
            maxButuh: 1,
            anyHampirHabis: false,
          },
        ],
        tidakBergerakList: [],
        loading: false,
      });
      renderPage();
      expect(screen.getAllByRole("checkbox").length).toBe(1);
    });

    it("centang 1 item -> muncul tombol 'Buat Transfer (1)'", async () => {
      const user = userEvent.setup();
      renderPage();
      expect(screen.queryByText(/Buat Transfer/)).toBeNull();
      await user.click(screen.getAllByRole("checkbox")[0]);
      expect(screen.getByText("Buat Transfer (1)")).toBeInTheDocument();
    });

    it("klik Buat Transfer memanggil createTransfer dgn fromLocation gudang, toLocation market, items dari checklist", async () => {
      const user = userEvent.setup();
      renderPage();
      await user.click(screen.getAllByRole("checkbox")[0]);
      await user.click(screen.getByText("Buat Transfer (1)"));
      expect(createTransferFn).toHaveBeenCalledWith(
        expect.objectContaining({
          fromLocation: "gudang",
          toLocation: "cideng",
          items: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 2 }],
        }),
      );
      expect(toastMock.success).toHaveBeenCalled();
    });

    it("Pilih Semua mencentang semua baris butuh>0 dari kedua kartu", async () => {
      const user = userEvent.setup();
      renderPage();
      await user.click(screen.getByText("Pilih Semua"));
      expect(screen.getByText("Buat Transfer (2)")).toBeInTheDocument();
    });

    it("gagal membuat transfer -> toast.error, bukan toast.success", async () => {
      createTransferFn.mockRejectedValueOnce(new Error("gagal jaringan"));
      const user = userEvent.setup();
      renderPage();
      await user.click(screen.getAllByRole("checkbox")[0]);
      await user.click(screen.getByText("Buat Transfer (1)"));
      expect(toastMock.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal membuat transfer"),
      );
      expect(toastMock.success).not.toHaveBeenCalled();
    });

    it("ganti pasar mengosongkan checklist sebelumnya", async () => {
      const user = userEvent.setup();
      renderPage();
      await user.click(screen.getAllByRole("checkbox")[0]);
      expect(screen.getByText("Buat Transfer (1)")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Tegalgubug" }));
      expect(screen.queryByText(/Buat Transfer/)).toBeNull();
    });

    // Admin: "kok bisa ke transfer 2? sedangkan di gudang cuma ada 1? kalau
    // sesuai behavior kan harusnya cuma ambil dari gudang" — transfer
    // SELALU dari Gudang, qty tidak boleh lebih dari stok Gudang yang ada.
    describe("qty transfer di-cap ke stok Gudang yang benar-benar ada (bugfix)", () => {
      it("Gudang kurang dari butuh -> item TETAP punya checkbox, tapi qty yg dikirim di-cap + catatan parsial", async () => {
        mockUsePasarRestock.mockReturnValue({
          restockList: [
            {
              kode: "D-53-LBR",
              details: [detail({ warna: "UNGU", butuh: 2, gudangQty: 1 })],
              maxButuh: 2,
              anyHampirHabis: false,
            },
          ],
          tidakBergerakList: [],
          loading: false,
        });
        const user = userEvent.setup();
        renderPage();
        expect(
          screen.getByText(/Gudang cuma ada 1 — bisa kirim 1 dari butuh 2/),
        ).toBeInTheDocument();
        await user.click(screen.getAllByRole("checkbox")[0]);
        await user.click(screen.getByText("Buat Transfer (1)"));
        expect(createTransferFn).toHaveBeenCalledWith(
          expect.objectContaining({
            items: [{ kode: "D-53-LBR", size: "Midi", warna: "UNGU", qty: 1 }],
          }),
        );
      });

      it("Gudang 0 -> TIDAK ada checkbox sama sekali (tidak ada yang bisa ditransfer)", () => {
        mockUsePasarRestock.mockReturnValue({
          restockList: [
            {
              kode: "D-53-LBR",
              details: [detail({ warna: "UNGU", butuh: 2, gudangQty: 0 })],
              maxButuh: 2,
              anyHampirHabis: false,
            },
          ],
          tidakBergerakList: [],
          loading: false,
        });
        renderPage();
        expect(screen.queryAllByRole("checkbox").length).toBe(0);
        expect(
          screen.getByText(/Gudang kosong — tidak bisa direstock dari sini/),
        ).toBeInTheDocument();
      });

      it("Pilih Semua ikut meng-cap qty & melewati baris yang Gudang-nya 0", async () => {
        mockUsePasarRestock.mockReturnValue({
          restockList: [
            {
              kode: "D-53-LBR",
              details: [
                detail({ warna: "UNGU", butuh: 2, gudangQty: 1 }),
                detail({ warna: "HITAM", butuh: 2, gudangQty: 0 }),
              ],
              maxButuh: 2,
              anyHampirHabis: false,
            },
          ],
          tidakBergerakList: [],
          loading: false,
        });
        const user = userEvent.setup();
        renderPage();
        await user.click(screen.getByText("Pilih Semua"));
        // Cuma UNGU yang ke-pilih (HITAM gudangnya 0, tidak checkable).
        expect(screen.getByText("Buat Transfer (1)")).toBeInTheDocument();
        await user.click(screen.getByText("Buat Transfer (1)"));
        expect(createTransferFn).toHaveBeenCalledWith(
          expect.objectContaining({
            items: [{ kode: "D-53-LBR", size: "Midi", warna: "UNGU", qty: 1 }],
          }),
        );
      });
    });
  });
});
