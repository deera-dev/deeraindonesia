import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProductDetailModal from "./ProductDetailModal";

vi.mock("@deera/shared/lib/cloudinary", () => ({
  cldUrl: (url) => `cld:${url}`,
}));

vi.mock("../../cetak-label", () => ({
  CetakLabelModal: ({ kode }) => <div data-testid="cetak-label">{kode}</div>,
}));

vi.mock("../hooks", () => ({
  useKolaseByKode: vi.fn(() => ({ kolaseByKode: {}, loading: false })),
  useProductBadgeHistory: vi.fn(() => []),
  useProductPriceHistory: vi.fn(() => ({ history: [], loading: false })),
  useProductAchievements: vi.fn(() => []),
  useProductBadgeReason: vi.fn(() => "Total keuntungan Rp 3.012.556 dari 52 pcs"),
  useStokWarnaByKode: vi.fn(() => ({
    stokWarnaMap: {
      Midi: {
        HITAM: { gudang: 3, cideng: 2, tegalgubug: 0 },
        MERAH: { gudang: 1, cideng: 0, tegalgubug: 0 },
      },
    },
    loading: false,
  })),
  // data = { [size]: { gudang, cideng, tegalgubug, total } } -- per UKURAN
  // (admin: "1 kode ada beberapa yang punya lebih dari 1 ukuran, jangan
  // digabung, terpisah stoknya") -- default di sini taruh semua di "Midi"
  // (ukuran pertama BASE_PRODUCT) persis sama nilainya dgn shape flat lama,
  // supaya test "Stok & Penjualan" (gabungan semua ukuran per LOKASI, sumbu
  // beda) tetap dapat angka yang sama via sumSalesByLocation().
  useSalesByKode: vi.fn(() => ({
    data: { Midi: { gudang: 10, cideng: 5, tegalgubug: 3, total: 18 } },
    isLoading: false,
  })),
  useDikirimByKode: vi.fn(() => ({
    data: {},
    isLoading: false,
  })),
  useReturBySize: vi.fn(() => ({ returBySize: {}, isLoading: false })),
  useProducedByKode: vi.fn(() => ({
    producedBySize: { Midi: 14, Gamis: 7 },
    isLoading: false,
  })),
  useSalesDetailByKode: vi.fn(() => ({
    data: [
      {
        id: "s1",
        created_at: "2026-08-20T10:00:00Z",
        buyer_name: "Alex",
        buyer_hp: "0812",
        location: "gudang",
        qty: 2,
      },
      {
        id: "s2",
        created_at: "2026-08-21T10:00:00Z",
        buyer_name: "Sari",
        buyer_hp: "0813",
        location: "cideng",
        qty: 4,
      },
    ],
    isLoading: false,
  })),
}));

beforeEach(async () => {
  const {
    useSalesByKode,
    useDikirimByKode,
    useReturBySize,
    useProducedByKode,
    useSalesDetailByKode,
  } = await import("../hooks");
  vi.mocked(useReturBySize).mockReturnValue({ returBySize: {}, isLoading: false });
  vi.mocked(useSalesByKode).mockReturnValue({
    data: { Midi: { gudang: 10, cideng: 5, tegalgubug: 3, total: 18 } },
    isLoading: false,
  });
  vi.mocked(useDikirimByKode).mockReturnValue({
    data: {},
    isLoading: false,
  });
  vi.mocked(useProducedByKode).mockReturnValue({
    producedBySize: { Midi: 14, Gamis: 7 },
    isLoading: false,
  });
  vi.mocked(useSalesDetailByKode).mockReturnValue({
    data: [
      {
        id: "s1",
        created_at: "2026-08-20T10:00:00Z",
        buyer_name: "Alex",
        buyer_hp: "0812",
        location: "gudang",
        qty: 2,
      },
      {
        id: "s2",
        created_at: "2026-08-21T10:00:00Z",
        buyer_name: "Sari",
        buyer_hp: "0813",
        location: "cideng",
        qty: 4,
      },
    ],
    isLoading: false,
  });
});

let lastCodeImageModalProps = null;
vi.mock("./ProductCodeImageModal", () => ({
  default: (props) => {
    lastCodeImageModalProps = props;
    return (
      <div data-testid="product-code-image-modal">
        <button onClick={() => props.onClose()}>CodeImageModalClose</button>
      </div>
    );
  },
}));

let lastKoreksiStokModalProps = null;
vi.mock("./KoreksiStokModal", () => ({
  default: (props) => {
    lastKoreksiStokModalProps = props;
    return (
      <div data-testid="koreksi-stok-modal">
        <button onClick={() => props.onClose()}>KoreksiStokModalClose</button>
      </div>
    );
  },
}));

const BASE_PRODUCT = {
  kode: "D-07-OSK",
  bahan: "Ceruti",
  hpp: 150000,
  variants: [
    { size: "Midi", harga: 280000 },
    { size: "Gamis", harga: 320000 },
  ],
  warna: ["HITAM", "MERAH"],
  image: "gamis.jpg",
};

function renderModal(productOverrides = {}, otherProps = {}) {
  return render(
    <ProductDetailModal
      product={{ ...BASE_PRODUCT, ...productOverrides } as never}
      stok={{
        gudang: 5,
        cideng: 3,
        tegalgubug: 2,
        sizes: { Midi: { gudang: 5, cideng: 3, tegalgubug: 2 } },
      }}
      onClose={vi.fn()}
      onEdit={vi.fn()}
      {...otherProps}
    />,
  );
}

// BASE_PRODUCT punya 2 ukuran (Midi+Gamis) -- dipakai utk test yang
// memang soal diferensiasi antar ukuran. Test generik (StatCard, dll)
// yang tidak soal itu pakai helper ini: 1 ukuran saja, biar hitungannya
// sama persis dgn sebelum fitur "pisah per ukuran" ada.
function renderSingleSize(otherProps = {}) {
  return renderModal({ variants: [{ size: "Midi", harga: 280000 }] }, otherProps);
}

describe("ProductDetailModal", () => {
  it("menampilkan kode produk di header", () => {
    renderModal();
    expect(screen.getByText("D-07-OSK")).toBeInTheDocument();
  });

  it("tidak menampilkan nama produk walau data lama masih membawanya", () => {
    renderModal({ nama: "Gamis Taqwa" });
    expect(screen.queryByText("Gamis Taqwa")).not.toBeInTheDocument();
  });

  describe("baris info (bahan · HPP, redesign 2026-09)", () => {
    it("menampilkan bahan & HPP digabung satu baris dengan pemisah ·", () => {
      renderModal();
      expect(screen.getByText("Ceruti · HPP Rp 150.000")).toBeInTheDocument();
    });

    it("hanya menampilkan HPP saat bahan kosong", () => {
      renderModal({ bahan: "" });
      expect(screen.getByText("HPP Rp 150.000")).toBeInTheDocument();
    });

    it("hanya menampilkan bahan saat hpp = 0", () => {
      renderModal({ hpp: 0 });
      expect(screen.getByText("Ceruti")).toBeInTheDocument();
      expect(screen.queryByText(/HPP/)).toBeNull();
    });

    it("tidak menampilkan baris info sama sekali saat bahan kosong dan hpp = 0", () => {
      renderModal({ bahan: "", hpp: 0 });
      expect(screen.queryByText(/HPP/)).toBeNull();
      expect(screen.queryByText("Ceruti")).toBeNull();
    });
  });

  describe("Foto (selalu tampil)", () => {
    it("langsung menampilkan gambar via cldUrl tanpa crop (object-contain)", () => {
      renderModal();
      const img = screen.getByAltText("D-07-OSK");
      expect(img).toHaveAttribute("src", "cld:gamis.jpg");
      expect(img.className).toContain("object-contain");
      expect(img.className).not.toContain("object-cover");
      expect(screen.queryByText("Foto")).toBeNull();
    });

    it("foto detail tampil sebagai thumbnail dan bisa dipilih", () => {
      renderModal({ detail: ["d1.jpg", "d2.jpg"] });
      fireEvent.click(screen.getByLabelText("Foto 3"));
      expect(screen.getByAltText("D-07-OSK")).toHaveAttribute("src", "cld:d2.jpg");
    });

    it("tidak menampilkan foto saat image null", () => {
      renderModal({ image: null });
      expect(screen.queryByAltText("D-07-OSK")).toBeNull();
    });
  });

  describe("chip Ukuran & Harga (redesign 2026-09, bukan accordion lagi)", () => {
    it("menampilkan tiap varian (ukuran + harga) saat harga > 0", () => {
      renderModal();
      const chips = within(screen.getByTestId("variant-chips"));
      expect(chips.getByText("Midi")).toBeInTheDocument();
      expect(chips.getByText(/280\.000/)).toBeInTheDocument();
      expect(chips.getByText("Gamis")).toBeInTheDocument();
      expect(chips.getByText(/320\.000/)).toBeInTheDocument();
    });

    it("tidak menampilkan chip apa pun saat semua variant harga = 0", () => {
      renderModal({ variants: [{ size: "Midi", harga: 0 }] });
      expect(screen.queryByTestId("variant-chips")).toBeNull();
    });

    it("tidak menampilkan chip apa pun saat variants kosong", () => {
      renderModal({ variants: [] });
      expect(screen.queryByTestId("variant-chips")).toBeNull();
    });
  });

  it("menampilkan chip warna saat p.warna.length > 0", () => {
    renderModal();
    expect(screen.getByText("HITAM")).toBeInTheDocument();
    expect(screen.getByText("MERAH")).toBeInTheDocument();
  });

  it("tidak menampilkan seksi warna saat warna kosong/null", () => {
    renderModal({ warna: [] });
    expect(screen.queryByText("HITAM")).toBeNull();
  });

  it("menampilkan header warna dengan jumlah warna", () => {
    renderModal();
    expect(screen.getByText(/Stok per Warna \(2\)/)).toBeInTheDocument();
  });

  describe("Ringkasan cepat (StatCard Stok/Terjual/Dikirim/Produksi, redesign 2026-09)", () => {
    // Test generik di sini pakai renderSingleSize() (1 ukuran) biar
    // hitungannya persis sama dgn sebelum fitur "pisah per ukuran" admin
    // minta ("1 kode ada beberapa yang punya lebih dari 1 ukuran, nah itu
    // juga jangan digabung ya, terpisah stoknya") — diferensiasi antar
    // ukuran dites terpisah di describe "per ukuran" di bawah.
    it("menampilkan total Stok, Terjual, Dikirim, dan Produksi", () => {
      renderSingleSize();
      expect(screen.getAllByText("Stok").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("10").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("Terjual").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("18").length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText("Dikirim")).toBeInTheDocument();
      expect(screen.getByText("Produksi")).toBeInTheDocument();
      expect(screen.getAllByText("14").length).toBeGreaterThanOrEqual(1);
    });

    it("menampilkan angka Dikirim (keep terkirim, belum dibayar) dari useDikirimByKode", async () => {
      const { useDikirimByKode } = await import("../hooks");
      vi.mocked(useDikirimByKode).mockReturnValue({
        data: { Midi: { gudang: 6, cideng: 0, tegalgubug: 0, total: 6 } },
        isLoading: false,
      });
      renderSingleSize();
      expect(screen.getAllByText("6").length).toBeGreaterThanOrEqual(1);
    });

    it("stat Stok menampilkan 'HABIS' saat stok habis (hasStok default true)", () => {
      renderSingleSize({ stok: { gudang: 0, cideng: 0, tegalgubug: 0 } });
      expect(screen.getAllByText("HABIS").length).toBeGreaterThanOrEqual(1);
    });

    // Total Stok ikut menghitung ngorder (stok dibawa keliling toko) —
    // produk yang sedang full dibawa ngorder TIDAK boleh kelihatan "HABIS".
    it("stat Stok ikut menghitung ngorder, TIDAK 'HABIS' walau gudang/cideng/tegalgubug 0", () => {
      renderSingleSize({
        stok: {
          gudang: 0,
          cideng: 0,
          tegalgubug: 0,
          ngorder: 4,
          sizes: { Midi: { gudang: 0, cideng: 0, tegalgubug: 0, ngorder: 4 } },
        },
      });
      expect(screen.queryAllByText("HABIS").length).toBe(0);
      expect(screen.getAllByText("4").length).toBeGreaterThanOrEqual(1);
    });

    it("stat Stok menampilkan '–' netral saat hasStok=false + ada foto + total=0", () => {
      renderSingleSize({ stok: { gudang: 0, cideng: 0, tegalgubug: 0 }, hasStok: false });
      expect(screen.queryByText("HABIS")).not.toBeInTheDocument();
      expect(screen.getAllByText("–").length).toBeGreaterThanOrEqual(1);
    });

    // BUG FIX (November 2026, laporan admin soal stok Keep bikin tim
    // gudang/pasar bingung) — sub-label di bawah angka Stok, info saja.
    it("stat Stok menampilkan sub-label 'N di-Keep' saat keepQty > 0", () => {
      renderSingleSize({ keepQty: 3 });
      expect(screen.getByText("3 di-Keep")).toBeInTheDocument();
    });

    it("tidak menampilkan sub-label keep saat keepQty 0 atau tidak di-pass (default)", () => {
      renderSingleSize();
      expect(screen.queryByText(/di-Keep/)).toBeNull();
    });

    // CATATAN (November 2026, laporan admin "stok+terjual melebihi
    // produksi" di BAGHDAD/RANDY/TENCEL) — Produksi (buku potongan),
    // Terjual, dan Dikirim adalah angka PASTI; Stok (dari Stok Opname)
    // TIDAK pasti. Jadi infonya dihitung dari yang pasti: Stok seharusnya
    // = Produksi − (Terjual + Dikirim), bukan sekadar membandingkan
    // jumlah stok+dikirim+terjual ke produksi.
    //
    // REVISI #2 (admin: "1 kode ada beberapa yang punya lebih dari 1
    // ukuran, jangan digabung, terpisah stoknya") — perbandingan ini
    // sekarang PER UKURAN (produksi antar ukuran independen), bukan
    // dijumlah dulu lintas ukuran sebelum dibandingkan.
    describe("info Stok seharusnya = Produksi − (Terjual + Dikirim)", () => {
      it("tampil saat Stok + Terjual melebihi Produksi tercatat utk ukuran itu (mock default: 10 + 0 + 18 > 14)", () => {
        renderSingleSize();
        // sudah laku (terjual 18 + dikirim 0) = 18, sudah lebih dari produksi 14 sendirian
        expect(screen.getByText(/Sudah laku \(Terjual \+ Dikirim\)/)).toBeInTheDocument();
        expect(
          screen.getByText(/malah Terjual \+ Dikirim sudah melebihi Produksi/),
        ).toBeInTheDocument();
      });

      it("tidak tampil saat Stok + Dikirim + Terjual <= Produksi tercatat", async () => {
        const { useSalesByKode } = await import("../hooks");
        vi.mocked(useSalesByKode).mockReturnValue({
          data: { Midi: { total: 4 } as never },
          isLoading: false,
        }); // 10 + 0 + 4 = 14, pas
        renderSingleSize();
        expect(screen.queryByText(/Sudah laku \(Terjual \+ Dikirim\)/)).toBeNull();
      });

      it("tampil kalau Dikirim yang bikin Stok + Dikirim + Terjual melebihi Produksi (sebelumnya pas tanpa Dikirim), Stok seharusnya dihitung dari Produksi - (Terjual+Dikirim)", async () => {
        const { useSalesByKode, useDikirimByKode } = await import("../hooks");
        vi.mocked(useSalesByKode).mockReturnValue({
          data: { Midi: { total: 4 } as never },
          isLoading: false,
        }); // 10 + 4 = 14, pas tanpa dikirim
        vi.mocked(useDikirimByKode).mockReturnValue({
          data: { Midi: { total: 1 } as never },
          isLoading: false,
        }); // +1 keep terkirim -> 15 > 14
        renderSingleSize();
        // sudah laku = 4 + 1 = 5, produksi 14 -> stok seharusnya 9, tercatat stok 10
        expect(screen.getByText(/Sudah laku \(Terjual \+ Dikirim\)/)).toBeInTheDocument();
        expect(screen.getByText(/Stok\s*seharusnya tinggal 9/)).toBeInTheDocument();
        expect(screen.getByText(/\(tercatat 10\)/)).toBeInTheDocument();
      });

      it("barang retur mengurangi Terjual: Stok seharusnya = Produksi − (Terjual − Retur + Dikirim)", async () => {
        const { useSalesByKode, useReturBySize } = await import("../hooks");
        vi.mocked(useSalesByKode).mockReturnValue({
          data: { Midi: { total: 8 } as never },
          isLoading: false,
        });
        vi.mocked(useReturBySize).mockReturnValue({ returBySize: { Midi: 3 }, isLoading: false });
        renderSingleSize();
        expect(
          screen.getByText(/Sudah laku \(Terjual − Retur \+ Dikirim\) = 8 − 3 \+ 0 = 5/),
        ).toBeInTheDocument();
        expect(screen.getByText("Benarkan Stok ke 9")).toBeInTheDocument();
      });

      it("retur membuat stok pas -> info tidak tampil", async () => {
        const { useSalesByKode, useReturBySize } = await import("../hooks");
        vi.mocked(useSalesByKode).mockReturnValue({
          data: { Midi: { total: 7 } as never },
          isLoading: false,
        });
        vi.mocked(useReturBySize).mockReturnValue({ returBySize: { Midi: 3 }, isLoading: false });
        renderSingleSize();
        expect(screen.queryByText(/Sudah laku/)).toBeNull();
      });

      it("tidak tampil saat Produksi 0 (belum pernah tercatat sama sekali)", async () => {
        const { useProducedByKode } = await import("../hooks");
        vi.mocked(useProducedByKode).mockReturnValue({ producedBySize: {}, isLoading: false });
        renderSingleSize();
        expect(screen.queryByText(/Sudah laku \(Terjual \+ Dikirim\)/)).toBeNull();
      });

      it("tidak tampil selagi data Produksi masih loading", async () => {
        const { useProducedByKode } = await import("../hooks");
        vi.mocked(useProducedByKode).mockReturnValue({ producedBySize: {}, isLoading: true });
        renderSingleSize();
        expect(screen.queryByText(/Sudah laku \(Terjual \+ Dikirim\)/)).toBeNull();
      });

      it("ukuran lain yang TIDAK over tidak ikut kena info (per ukuran, bukan gabungan)", () => {
        // Default fixture: Midi over (10+0+18=28>14), Gamis tidak (0+0+0 vs
        // produksi 7) -- info cuma boleh sebut Midi.
        renderModal();
        const info = screen.getByText(/Sudah laku \(Terjual \+ Dikirim\)/).closest("p");
        expect(info!.textContent).toContain("Midi:");
        expect(info!.textContent).not.toContain("Gamis:");
      });

      it("TIDAK menampilkan tombol Benarkan Stok saat Stok seharusnya negatif (Terjual+Dikirim sendiri sudah melebihi Produksi)", () => {
        renderSingleSize();
        expect(screen.queryByText(/Benarkan Stok ke/)).toBeNull();
      });

      it("menampilkan tombol Benarkan Stok ke {stokSeharusnya} saat Stok seharusnya >= 0, klik membuka KoreksiStokModal dgn props yang benar", async () => {
        const { useSalesByKode, useDikirimByKode } = await import("../hooks");
        vi.mocked(useSalesByKode).mockReturnValue({
          data: { Midi: { total: 4 } as never },
          isLoading: false,
        });
        vi.mocked(useDikirimByKode).mockReturnValue({
          data: { Midi: { total: 1 } as never },
          isLoading: false,
        });
        renderSingleSize();

        expect(screen.queryByTestId("koreksi-stok-modal")).toBeNull();
        fireEvent.click(screen.getByText("Benarkan Stok ke 9"));

        expect(screen.getByTestId("koreksi-stok-modal")).toBeInTheDocument();
        expect(lastKoreksiStokModalProps).toMatchObject({
          kode: "D-07-OSK",
          size: "Midi",
          target: 9,
          currentTotal: 10,
        });

        fireEvent.click(screen.getByText("KoreksiStokModalClose"));
        expect(screen.queryByTestId("koreksi-stok-modal")).toBeNull();
      });
    });

    describe("per ukuran — tiap ukuran py kartu & cek sendiri, tidak digabung", () => {
      it("kode dgn 2 ukuran (Midi+Gamis) menampilkan 2 blok stat terpisah dgn label ukurannya", () => {
        const stok = {
          gudang: 5,
          cideng: 0,
          tegalgubug: 0,
          sizes: {
            Midi: { gudang: 5, cideng: 0, tegalgubug: 0 },
            Gamis: { gudang: 0, cideng: 0, tegalgubug: 0 },
          },
        };
        renderModal({}, { stok });
        expect(screen.getByTestId("sizestat-Midi")).toBeInTheDocument();
        expect(screen.getByTestId("sizestat-Gamis")).toBeInTheDocument();

        const midi = within(screen.getByTestId("sizestat-Midi"));
        expect(midi.getByText("5")).toBeInTheDocument(); // stok Midi
        expect(midi.getByText("18")).toBeInTheDocument(); // terjual Midi (mock default)
        expect(midi.getByText("14")).toBeInTheDocument(); // produksi Midi

        const gamis = within(screen.getByTestId("sizestat-Gamis"));
        expect(gamis.getByText("HABIS")).toBeInTheDocument(); // stok Gamis = 0 — TIDAK ketularan stok Midi
        expect(gamis.getByText("7")).toBeInTheDocument(); // produksi Gamis — independen dari Midi
      });

      it("stok Gamis = 0 tidak membuat Midi ikut kelihatan HABIS, dan sebaliknya", () => {
        const stok = {
          gudang: 5,
          cideng: 0,
          tegalgubug: 0,
          sizes: {
            Midi: { gudang: 5, cideng: 0, tegalgubug: 0 },
            Gamis: { gudang: 0, cideng: 0, tegalgubug: 0 },
          },
        };
        renderModal({}, { stok });
        const midi = within(screen.getByTestId("sizestat-Midi"));
        const gamis = within(screen.getByTestId("sizestat-Gamis"));
        expect(midi.queryByText("HABIS")).toBeNull();
        expect(gamis.getByText("HABIS")).toBeInTheDocument();
      });
    });
  });

  describe("Stok & Penjualan (seksi gabungan, redesign 2026-09)", () => {
    it("menampilkan judul seksi gabungan, bukan 'Stok'/'Riwayat Penjualan' terpisah", () => {
      renderModal();
      expect(screen.getByText("Stok & Penjualan")).toBeInTheDocument();
    });

    it("bisa di-collapse & di-expand via klik header", () => {
      renderModal();
      expect(screen.getAllByText("Gudang").length).toBeGreaterThanOrEqual(1);

      fireEvent.click(screen.getByText("Stok & Penjualan"));
      expect(screen.queryByText("Gudang")).toBeNull();

      fireEvent.click(screen.getByText("Stok & Penjualan"));
      expect(screen.getAllByText("Gudang").length).toBeGreaterThanOrEqual(1);
    });

    it("single-size: menampilkan tabel per lokasi (Gudang/Cideng/Tegalgubug + Total) dgn kolom Stok & Terjual, TANPA kartu per ukuran", () => {
      const { container } = renderModal();
      expect(screen.getAllByText("Gudang").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("Cideng").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("Tegalgubug").length).toBeGreaterThanOrEqual(1);
      expect(screen.getByTestId("row-total-lokasi")).toBeInTheDocument();

      const gudangRow = screen.getAllByText("Gudang")[0].closest("button");
      expect(gudangRow!.textContent).toContain("5");
      expect(gudangRow!.textContent).toContain("10");

      expect(container.querySelector(".border.border-aurum-border.p-3")).toBeNull();
    });

    it("multi-size: menampilkan kartu bertumpuk per ukuran (bukan <table>) DI ATAS tabel per lokasi", () => {
      const stok = {
        gudang: 4,
        cideng: 2,
        tegalgubug: 1,
        sizes: {
          Midi: { gudang: 2, cideng: 1, tegalgubug: 0 },
          Gamis: { gudang: 2, cideng: 1, tegalgubug: 1 },
        },
      };
      const { container } = renderModal({}, { stok });
      expect(document.querySelector("table")).toBeNull();

      const sizeCards = container.querySelectorAll(".space-y-2 > .border.border-aurum-border.p-3");
      expect(sizeCards).toHaveLength(2);
      expect(sizeCards[0].textContent).toContain("Midi");
      expect(sizeCards[0].textContent).toContain("3");
      expect(sizeCards[1].textContent).toContain("Gamis");
      expect(sizeCards[1].textContent).toContain("4");

      expect(screen.getByTestId("row-total-lokasi")).toBeInTheDocument();
    });

    // Kartu per ukuran menampilkan label "Ngorder" (kolom ke-4) dan ikut
    // menghitung subtotal ukuran itu.
    it("kartu per ukuran menampilkan Ngorder dan ikut dihitung ke subtotal ukuran", () => {
      const stok = {
        gudang: 2,
        cideng: 1,
        tegalgubug: 0,
        ngorder: 1,
        sizes: {
          Midi: { gudang: 2, cideng: 1, tegalgubug: 0, ngorder: 1 },
          Gamis: { gudang: 0, cideng: 0, tegalgubug: 0, ngorder: 0 },
        },
      };
      const { container } = renderModal({}, { stok });
      const sizeCards = container.querySelectorAll(".space-y-2 > .border.border-aurum-border.p-3");
      expect(sizeCards[0].textContent).toContain("Ngorder");
      expect(sizeCards[0].textContent).toContain("4");
    });

    it("kartu per ukuran menampilkan 'HABIS' saat subtotal ukuran itu = 0", () => {
      const stok = {
        gudang: 0,
        cideng: 0,
        tegalgubug: 0,
        sizes: {
          Midi: { gudang: 0, cideng: 0, tegalgubug: 0 },
          Gamis: { gudang: 0, cideng: 0, tegalgubug: 0 },
        },
      };
      renderModal({}, { stok });
      // 2 dari kartu per-ukuran StokPenjualanSection + 1 baris Total (lokasi,
      // gabungan) + 2 dari StatCard per-ukuran baru di atas (Midi & Gamis).
      expect(screen.getAllByText("HABIS")).toHaveLength(5);
    });

    it("hanya 1 size di stok.sizes: TIDAK menampilkan kartu per ukuran (dianggap single-size)", () => {
      const stok = {
        gudang: 3,
        cideng: 0,
        tegalgubug: 0,
        sizes: { Midi: { gudang: 3, cideng: 0, tegalgubug: 0 } },
      };
      const { container } = renderModal({}, { stok });
      expect(container.querySelector(".border.border-aurum-border.p-3")).toBeNull();
      expect(screen.getAllByText("Gudang").length).toBeGreaterThanOrEqual(1);
    });

    it("baris Total mengikuti isBelumDiisi: hasStok=false + ada foto + total=0 -> '–' netral", () => {
      renderModal({}, { stok: { gudang: 0, cideng: 0, tegalgubug: 0 }, hasStok: false });
      expect(screen.queryByText("HABIS")).not.toBeInTheDocument();
      // 1 dari baris Total (lokasi, gabungan) + 2 dari StatCard per-ukuran
      // baru (Midi & Gamis, tidak ada stok.sizes override jadi keduanya
      // fallback ke 0/"belum diisi").
      expect(screen.getAllByText("–")).toHaveLength(3);
    });

    it("menampilkan 'Memuat...' saat isLoading=true", async () => {
      const { useSalesByKode } = await import("../hooks");
      vi.mocked(useSalesByKode).mockReturnValue({ data: null, isLoading: true } as never);
      renderModal();
      expect(screen.getByText("Memuat...")).toBeInTheDocument();
    });

    describe("accordion per lokasi (klik baris -> daftar pembeli, permintaan Denny 2026-09)", () => {
      it("daftar pembeli TIDAK tampil sebelum baris mana pun diklik", () => {
        renderModal();
        expect(screen.queryByText("Alex")).toBeNull();
        expect(screen.queryByText("Sari")).toBeNull();
      });

      it("klik baris 'Gudang' HANYA menampilkan pembeli di lokasi gudang (Alex), bukan Cideng (Sari)", () => {
        renderModal();
        fireEvent.click(screen.getByText("Gudang"));
        expect(screen.getByText("Alex")).toBeInTheDocument();
        expect(screen.queryByText("Sari")).toBeNull();
      });

      it("klik baris 'Cideng' HANYA menampilkan pembeli di lokasi cideng (Sari), bukan Gudang (Alex)", () => {
        renderModal();
        fireEvent.click(screen.getByText("Cideng"));
        expect(screen.getByText("Sari")).toBeInTheDocument();
        expect(screen.queryByText("Alex")).toBeNull();
      });

      it("klik baris 'Total' menampilkan SEMUA pembeli lintas lokasi (Alex & Sari) sekaligus label lokasinya", () => {
        renderModal();
        fireEvent.click(screen.getByTestId("row-total-lokasi"));
        expect(screen.getByText("Alex")).toBeInTheDocument();
        expect(screen.getByText("Sari")).toBeInTheDocument();
        const tanggalEl = screen.getByText(/20 Agustus 2026/);
        expect(tanggalEl.textContent).toContain("Gudang");
      });

      it("hanya SATU baris terbuka sekaligus — klik baris lain otomatis menutup baris sebelumnya (single-open accordion)", () => {
        renderModal();
        fireEvent.click(screen.getByText("Gudang"));
        expect(screen.getByText("Alex")).toBeInTheDocument();

        fireEvent.click(screen.getByText("Cideng"));
        expect(screen.queryByText("Alex")).toBeNull();
        expect(screen.getByText("Sari")).toBeInTheDocument();
      });

      it("klik baris yang sama dua kali menutup lagi daftar pembeli", () => {
        renderModal();
        fireEvent.click(screen.getByText("Gudang"));
        expect(screen.getByText("Alex")).toBeInTheDocument();

        fireEvent.click(screen.getByText("Gudang"));
        expect(screen.queryByText("Alex")).toBeNull();
      });

      it("menampilkan 'Memuat transaksi...' saat useSalesDetailByKode isLoading=true", async () => {
        const { useSalesDetailByKode } = await import("../hooks");
        vi.mocked(useSalesDetailByKode).mockReturnValue({ data: [], isLoading: true });
        renderModal();
        fireEvent.click(screen.getByText("Gudang"));
        expect(screen.getByText("Memuat transaksi...")).toBeInTheDocument();
      });

      it("menampilkan pesan kosong saat lokasi tsb belum ada transaksi", async () => {
        const { useSalesDetailByKode } = await import("../hooks");
        vi.mocked(useSalesDetailByKode).mockReturnValue({
          data: [
            {
              id: "s1",
              created_at: "2026-08-20T10:00:00Z",
              buyer_name: "Alex",
              buyer_hp: "0812",
              location: "cideng",
              qty: 2,
            },
          ],
          isLoading: false,
        });
        renderModal();
        fireEvent.click(screen.getByText("Tegalgubug"));
        expect(screen.getByText("Belum ada transaksi.")).toBeInTheDocument();
      });

      it("menampilkan 'Tanpa nama' saat buyer_name kosong/null", async () => {
        const { useSalesDetailByKode } = await import("../hooks");
        vi.mocked(useSalesDetailByKode).mockReturnValue({
          data: [
            {
              id: "s2",
              created_at: "2026-08-21T10:00:00Z",
              buyer_name: null,
              buyer_hp: "",
              location: "gudang",
              qty: 1,
            },
          ],
          isLoading: false,
        });
        renderModal();
        fireEvent.click(screen.getByText("Gudang"));
        expect(screen.getByText("Tanpa nama")).toBeInTheDocument();
      });
    });
  });

  describe("belumKePasar (badge 'Belum Pernah' di baris Stok & Penjualan)", () => {
    it("menampilkan badge 'Belum Pernah' pada baris Cideng saat stok cideng=0 & belumKePasar berisi 'cideng'", () => {
      renderModal({}, { stok: { gudang: 5, cideng: 0, tegalgubug: 2 }, belumKePasar: ["cideng"] });
      const cidengRow = screen.getAllByText("Cideng")[0].closest("button");
      expect(within(cidengRow as never).getByText("Belum Pernah")).toBeInTheDocument();
    });

    it("tidak menampilkan badge saat stok lokasi itu > 0 walau ada di belumKePasar", () => {
      renderModal({}, { stok: { gudang: 5, cideng: 3, tegalgubug: 2 }, belumKePasar: ["cideng"] });
      const cidengRow = screen.getAllByText("Cideng")[0].closest("button");
      expect(within(cidengRow as never).queryByText("Belum Pernah")).toBeNull();
    });

    it("tidak menampilkan badge saat lokasi tidak ada di belumKePasar walau stok=0", () => {
      renderModal({}, { stok: { gudang: 5, cideng: 0, tegalgubug: 2 }, belumKePasar: [] });
      const cidengRow = screen.getAllByText("Cideng")[0].closest("button");
      expect(within(cidengRow as never).queryByText("Belum Pernah")).toBeNull();
    });

    it("baris Gudang tidak dapat badge saat stok gudang=0 (belumKePasar dari backend hanya berisi cideng/tegalgubug)", () => {
      renderModal({}, { stok: { gudang: 0, cideng: 3, tegalgubug: 2 }, belumKePasar: ["cideng"] });
      const gudangRow = screen.getAllByText("Gudang")[0].closest("button");
      expect(within(gudangRow as never).queryByText("Belum Pernah")).toBeNull();
    });

    it("default belumKePasar=[] tidak menampilkan badge apapun", () => {
      renderModal({}, { stok: { gudang: 0, cideng: 0, tegalgubug: 0 } });
      expect(screen.queryByText("Belum Pernah")).toBeNull();
    });
  });

  describe("Stok Sesuai Produksi", () => {
    it("bisa di-collapse via klik header", () => {
      renderModal();
      expect(screen.getByTestId("produksi-sesuai-list")).toBeInTheDocument();
      fireEvent.click(screen.getByText("Stok Sesuai Produksi"));
      expect(screen.queryByTestId("produksi-sesuai-list")).toBeNull();
    });

    it("menampilkan seksi dengan data per ukuran dari useProducedByKode & Total", () => {
      renderModal();
      expect(screen.getByText("Stok Sesuai Produksi")).toBeInTheDocument();
      const list = within(screen.getByTestId("produksi-sesuai-list"));
      expect(list.getByText("Midi")).toBeInTheDocument();
      expect(list.getByText("14")).toBeInTheDocument();
      expect(list.getByText("Gamis")).toBeInTheDocument();
      expect(list.getByText("7")).toBeInTheDocument();
      expect(list.getByText("21")).toBeInTheDocument(); // Total (produksi Midi+Gamis digabung di SINI sengaja -- beda dari StatCard per-ukuran di atas)
    });

    it("menampilkan 'Memuat...' saat isLoading=true", async () => {
      const { useProducedByKode } = await import("../hooks");
      vi.mocked(useProducedByKode).mockReturnValue({ producedBySize: {}, isLoading: true });
      renderModal();
      const loadingTexts = screen.getAllByText("Memuat...");
      expect(loadingTexts.length).toBeGreaterThanOrEqual(1);
    });

    it("menampilkan pesan kosong saat belum ada data produksi", async () => {
      const { useProducedByKode } = await import("../hooks");
      vi.mocked(useProducedByKode).mockReturnValue({ producedBySize: {}, isLoading: false });
      renderModal();
      expect(screen.getByText("Belum ada data produksi.")).toBeInTheDocument();
    });
  });

  describe("seksi Stok per Warna (accordion)", () => {
    it("menampilkan stok per warna dan bisa di-collapse via klik header", () => {
      renderModal();
      expect(screen.getByText("HITAM")).toBeInTheDocument();
      expect(screen.getAllByText("5").length).toBeGreaterThan(0);
      fireEvent.click(screen.getByText(/Stok per Warna/));
      expect(screen.queryByText("HITAM")).toBeNull();
    });

    // Kolom ke-4 (NG = ngorder) wajib ikut tampil & ikut dihitung ke
    // Total per baris warna, sama seperti GD/CD/TG.
    it("menampilkan kolom NG (ngorder) dan ikut dihitung ke Total per warna", async () => {
      const { useStokWarnaByKode } = await import("../hooks");
      vi.mocked(useStokWarnaByKode).mockReturnValue({
        stokWarnaMap: { Midi: { HITAM: { gudang: 3, cideng: 2, tegalgubug: 0, ngorder: 1 } } },
        loading: false,
      });
      renderModal();
      expect(screen.getByText("NG")).toBeInTheDocument();
      expect(screen.getAllByText("6").length).toBeGreaterThan(0);
    });
  });

  it("klik backdrop memanggil onClose", () => {
    const onClose = vi.fn();
    const { container } = renderModal({}, { onClose });
    const backdrop = container.querySelector(".absolute.inset-0")!;
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalled();
  });

  it("klik tombol X (header close) memanggil onClose", () => {
    const onClose = vi.fn();
    renderModal({}, { onClose });
    fireEvent.click(screen.getByText("✕"));
    expect(onClose).toHaveBeenCalled();
  });

  it("klik Edit Produk memanggil onClose() lalu onEdit()", () => {
    const calls: string[] = [];
    const onClose = vi.fn(() => calls.push("close"));
    const onEdit = vi.fn(() => calls.push("edit"));
    renderModal({}, { onClose, onEdit });
    fireEvent.click(screen.getByText("✎ Edit Produk"));
    expect(onClose).toHaveBeenCalled();
    expect(onEdit).toHaveBeenCalled();
    expect(calls).toEqual(["close", "edit"]);
  });

  describe("tombol 'Simpan Gambar' (permintaan Denny 2026-08)", () => {
    it("menampilkan tombol Simpan Gambar saat produk punya image", () => {
      renderModal();
      expect(screen.getByText("🖼 Simpan Gambar")).toBeInTheDocument();
    });

    it("TIDAK menampilkan tombol Simpan Gambar saat produk tanpa image", () => {
      renderModal({ image: null });
      expect(screen.queryByText("🖼 Simpan Gambar")).not.toBeInTheDocument();
    });

    it("klik Simpan Gambar membuka ProductCodeImageModal dengan produk yang benar (TIDAK memanggil onClose/onEdit)", () => {
      const onClose = vi.fn();
      const onEdit = vi.fn();
      renderModal({}, { onClose, onEdit });

      fireEvent.click(screen.getByText("🖼 Simpan Gambar"));

      expect(screen.getByTestId("product-code-image-modal")).toBeInTheDocument();
      expect((lastCodeImageModalProps! as any).product.kode).toBe("D-07-OSK");
      expect(onClose).not.toHaveBeenCalled();
      expect(onEdit).not.toHaveBeenCalled();
    });

    it("CodeImageModalClose menutup ProductCodeImageModal", () => {
      renderModal();
      fireEvent.click(screen.getByText("🖼 Simpan Gambar"));
      fireEvent.click(screen.getByText("CodeImageModalClose"));
      expect(screen.queryByTestId("product-code-image-modal")).not.toBeInTheDocument();
    });
  });

  describe("pencapaian bulanan", () => {
    it("menampilkan juara bulan lalu walau tidak lagi berlencana", async () => {
      const { useProductAchievements } = await import("../hooks");
      vi.mocked(useProductAchievements).mockReturnValue([
        {
          month: "2026-02-01",
          label: "Februari 2026",
          badge: "terlaris",
          detail: "Terjual 83 pcs sepanjang bulan",
        },
      ]);
      render(
        <ProductDetailModal product={BASE_PRODUCT as never} onClose={() => {}} onEdit={() => {}} />,
      );
      expect(screen.getByTestId("achievements")).toHaveTextContent(
        "Mythic · Terlaris — Februari 2026",
      );
      expect(screen.getByTestId("achievements")).toHaveTextContent("Terjual 83 pcs");
      expect(screen.queryByTestId("rarity-banner")).toBeNull();
      vi.mocked(useProductAchievements).mockReturnValue([]);
    });
  });

  describe("produk berlencana (rarity)", () => {
    it("menampilkan banner rarity, bingkai, dan riwayat lencana", async () => {
      const { useProductBadgeHistory } = await import("../hooks");
      vi.mocked(useProductBadgeHistory).mockReturnValue([
        {
          badge: "terlaris",
          first_seen: "2026-10-10T00:00:00Z",
          last_seen: "2026-10-16T00:00:00Z",
        },
        { badge: "terbaru", first_seen: "2026-10-01T00:00:00Z", last_seen: "2026-10-05T00:00:00Z" },
      ]);
      const { container } = render(
        <ProductDetailModal
          product={BASE_PRODUCT as never}
          badge="terlaris"
          onClose={() => {}}
          onEdit={() => {}}
        />,
      );
      expect(screen.getByTestId("rarity-banner")).toHaveTextContent("Mythic");
      expect(container.querySelector("[data-badge='terlaris']")!.className).toContain("rar-mythic");
      expect(screen.getByTestId("badge-reason")).toHaveTextContent("Rp 3.012.556");
      expect(screen.getByTestId("badge-history")).toHaveTextContent("Sedang menyandang");
      expect(screen.getByTestId("badge-history")).toHaveTextContent("Pernah masuk nominasi");
      vi.mocked(useProductBadgeHistory).mockReturnValue([]);
    });

    it("tanpa lencana: tidak ada banner", () => {
      render(
        <ProductDetailModal product={BASE_PRODUCT as never} onClose={() => {}} onEdit={() => {}} />,
      );
      expect(screen.queryByTestId("rarity-banner")).toBeNull();
    });
  });

  it("tombol Cetak Label membuka modal cetak label untuk kode produk", () => {
    render(
      <ProductDetailModal
        product={{ kode: "D-1", image: "x.jpg", variants: [] } as never}
        onClose={() => {}}
        onEdit={() => {}}
      />,
    );
    expect(screen.queryByTestId("cetak-label")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText(/Cetak Label/));
    expect(screen.getByTestId("cetak-label")).toHaveTextContent("D-1");
  });
});
