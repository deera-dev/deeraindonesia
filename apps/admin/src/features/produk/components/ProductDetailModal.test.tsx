import { act, fireEvent, render, screen, within } from "@testing-library/react";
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
  useRejectBySize: vi.fn(() => ({ rejectBySize: {}, isLoading: false })),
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
    useStokWarnaByKode,
    useSalesByKode,
    useDikirimByKode,
    useReturBySize,
    useRejectBySize,
    useProducedByKode,
    useSalesDetailByKode,
  } = await import("../hooks");
  vi.mocked(useStokWarnaByKode).mockReturnValue({
    stokWarnaMap: {
      Midi: {
        HITAM: { gudang: 3, cideng: 2, tegalgubug: 0 },
        MERAH: { gudang: 1, cideng: 0, tegalgubug: 0 },
      },
    },
    loading: false,
  });
  vi.mocked(useReturBySize).mockReturnValue({ returBySize: {}, isLoading: false });
  vi.mocked(useRejectBySize).mockReturnValue({ rejectBySize: {}, isLoading: false } as never);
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

const shareProductViaWAMock = vi.fn();
vi.mock("../utils", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  shareProductViaWA: (...a: any[]) => (shareProductViaWAMock as any)(...a),
}));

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
const openFold = (title: string) =>
  fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${title}`) }));
const table = () => within(screen.getByRole("table"));
const row = (name: string) =>
  table().getByRole("rowheader", { name }).closest("tr")!.textContent!.replace(name, "").trim();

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

  describe("bahan & HPP di sebelah foto", () => {
    it("menampilkan bahan & HPP", () => {
      renderModal();
      expect(screen.getByText("Ceruti")).toBeInTheDocument();
      expect(screen.getByText("HPP Rp 150.000")).toBeInTheDocument();
    });

    it("yang kosong tidak ditulis", () => {
      renderModal({ bahan: "", hpp: 0 });
      expect(screen.queryByText(/HPP/)).toBeNull();
      expect(screen.queryByText("Ceruti")).toBeNull();
    });
  });

  describe("Foto", () => {
    it("foto kecil di sebelah harga, tap membuka foto penuh", () => {
      renderModal();
      expect(screen.getByAltText("D-07-OSK")).toHaveAttribute("src", "cld:gamis.jpg");
      expect(screen.queryByAltText("Foto")).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Lihat foto" }));
      expect(screen.getByAltText("Foto")).toHaveAttribute("src", "cld:gamis.jpg");
    });

    it("foto detail bisa digeser di tampilan penuh", () => {
      renderModal({ detail: ["d1.jpg", "d2.jpg"] });
      fireEvent.click(screen.getByRole("button", { name: "Lihat 3 foto" }));
      fireEvent.click(screen.getByRole("button", { name: "Berikutnya" }));
      fireEvent.click(screen.getByRole("button", { name: "Berikutnya" }));
      expect(screen.getByAltText("Foto")).toHaveAttribute("src", "cld:d2.jpg");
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

  describe("tabel stok per warna, langsung di bawah harga", () => {
    it("satu baris per warna, kolom per lokasi, Total di bawah", () => {
      renderSingleSize({ stok: { gudang: 4, cideng: 2, tegalgubug: 0 } });
      expect(
        table()
          .getAllByRole("columnheader")
          .map((h) => h.textContent),
      ).toEqual(["Warna", "Gudang", "Cideng", "Tegal", "Total"]);
      expect(row("Hitam")).toBe("3205");
      expect(row("Merah")).toBe("1001");
      expect(row("Total")).toBe("4206");
    });

    it("produk tanpa daftar warna: hanya baris Total", () => {
      renderModal({ warna: [], variants: [] });
      expect(
        table()
          .getAllByRole("rowheader")
          .map((h) => h.textContent),
      ).toEqual(["Total"]);
    });

    // Kolom ngorder wajib ikut tampil & ikut dihitung ke Total per warna.
    it("kolom Ngorder tampil kalau ada isinya, dan ikut dihitung ke Total per warna", async () => {
      const { useStokWarnaByKode } = await import("../hooks");
      vi.mocked(useStokWarnaByKode).mockReturnValue({
        stokWarnaMap: { Midi: { HITAM: { gudang: 3, cideng: 2, tegalgubug: 0, ngorder: 1 } } },
        loading: false,
      });
      renderSingleSize({ stok: { gudang: 3, cideng: 2, tegalgubug: 0, ngorder: 1 } });
      expect(table().getByRole("columnheader", { name: "Ngorder" })).toBeInTheDocument();
      expect(row("Hitam")).toBe("32016");
      expect(row("Total")).toBe("32016");
    });

    it("stok yang belum dibagi warna punya baris sendiri dan disebut jumlahnya", async () => {
      const { useStokWarnaByKode } = await import("../hooks");
      vi.mocked(useStokWarnaByKode).mockReturnValue({
        stokWarnaMap: {
          Midi: {
            HITAM: { gudang: 3, cideng: 0, tegalgubug: 0 },
            _: { gudang: 2, cideng: 0, tegalgubug: 0 },
          },
        } as never,
        loading: false,
      });
      renderSingleSize({ stok: { gudang: 5, cideng: 0, tegalgubug: 0 } });
      expect(row("Tanpa warna")).toBe("2002");
      expect(screen.getByText("2 pcs belum dibagi ke warna.")).toBeInTheDocument();
    });

    it("selama stok per warna dimuat tidak menulis 0 yang salah", async () => {
      const { useStokWarnaByKode } = await import("../hooks");
      vi.mocked(useStokWarnaByKode).mockReturnValue({ stokWarnaMap: {}, loading: true });
      renderSingleSize();
      expect(screen.getByText("Memuat stok per warna...")).toBeInTheDocument();
      expect(table().queryByRole("rowheader", { name: "Hitam" })).toBeNull();
      expect(row("Total")).toBe("53210");
    });

    it("Total 'Habis' saat stok habis (hasStok default true)", () => {
      renderSingleSize({ stok: { gudang: 0, cideng: 0, tegalgubug: 0 } });
      expect(row("Total")).toBe("000Habis");
    });

    // Produk yang sedang full dibawa ngorder TIDAK boleh kelihatan "Habis".
    it("ngorder ikut dihitung, TIDAK 'Habis' walau gudang/cideng/tegalgubug 0", () => {
      renderSingleSize({ stok: { gudang: 0, cideng: 0, tegalgubug: 0, ngorder: 4 } });
      expect(row("Total")).toBe("00044");
    });

    it("Total '–' saat hasStok=false + ada foto + total=0", () => {
      renderSingleSize({ stok: { gudang: 0, cideng: 0, tegalgubug: 0 }, hasStok: false });
      expect(row("Total")).toBe("000–");
      expect(screen.getByText("Stoknya belum pernah dihitung.")).toBeInTheDocument();
    });
  });

  // BUG FIX (November 2026, laporan admin soal stok Keep bikin tim
  // gudang/pasar bingung): info saja, angka stok tidak berubah.
  it("menampilkan 'N di-Keep' hanya saat keepQty > 0", () => {
    const { unmount } = renderSingleSize({ keepQty: 3 });
    expect(screen.getByText("3 di-Keep")).toBeInTheDocument();
    expect(row("Total")).toBe("53210");
    unmount();
    renderSingleSize();
    expect(screen.queryByText(/di-Keep/)).toBeNull();
  });

  describe("Produksi, Terjual, Dikirim, Sisa", () => {
    it("satu baris berisi keempat angkanya", async () => {
      const { useDikirimByKode } = await import("../hooks");
      vi.mocked(useDikirimByKode).mockReturnValue({
        data: { Midi: { gudang: 6, cideng: 0, tegalgubug: 0, total: 6 } },
        isLoading: false,
      });
      renderSingleSize();
      expect(screen.getByTestId("sizestat-Midi")).toHaveTextContent(
        "Produksi 14 · Terjual 18 · Dikirim 6 · Sisa 10",
      );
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
        expect(screen.getByText(/Yang laku sudah 18, lebih dari produksi 14/)).toBeInTheDocument();
      });

      it("tidak tampil saat Stok + Dikirim + Terjual <= Produksi tercatat", async () => {
        const { useSalesByKode } = await import("../hooks");
        vi.mocked(useSalesByKode).mockReturnValue({
          data: { Midi: { total: 4 } as never },
          isLoading: false,
        }); // 10 + 0 + 4 = 14, pas
        renderSingleSize();
        expect(screen.queryByText(/harusnya|Yang laku sudah/)).toBeNull();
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
        expect(screen.getByText(/Stok harusnya 9, tercatat 10\./)).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Penjelasan" }));
        expect(
          screen.getByText(/Sudah laku 5 pcs \(terjual 4, dikirim 1\) dari produksi 14/),
        ).toBeInTheDocument();
      });

      it("barang retur mengurangi Terjual: Stok seharusnya = Produksi − (Terjual − Retur + Dikirim)", async () => {
        const { useSalesByKode, useReturBySize } = await import("../hooks");
        vi.mocked(useSalesByKode).mockReturnValue({
          data: { Midi: { total: 8 } as never },
          isLoading: false,
        });
        vi.mocked(useReturBySize).mockReturnValue({ returBySize: { Midi: 3 }, isLoading: false });
        renderSingleSize();
        expect(screen.getByTestId("sizestat-Midi")).toHaveTextContent("Retur 3");
        fireEvent.click(screen.getByRole("button", { name: "Penjelasan" }));
        expect(
          screen.getByText(/Sudah laku 5 pcs \(terjual 8, retur 3, dikirim 0\)/),
        ).toBeInTheDocument();
        expect(screen.getByText("Benarkan ke 9")).toBeInTheDocument();
      });

      it("rejects of finishing are taken off production", async () => {
        const { useProducedByKode, useRejectBySize, useSalesByKode } = await import("../hooks");
        vi.mocked(useProducedByKode).mockReturnValue({
          producedBySize: { Midi: 20 },
          isLoading: false,
        } as never);
        vi.mocked(useSalesByKode).mockReturnValue({
          data: { Midi: { gudang: 9, cideng: 0, tegalgubug: 0, total: 9 } },
          isLoading: false,
        } as never);
        vi.mocked(useRejectBySize).mockReturnValue({
          rejectBySize: { Midi: 2 },
          isLoading: false,
        } as never);
        renderSingleSize();
        expect(screen.getByTestId("sizestat-Midi")).toHaveTextContent(
          "Produksi 20 · Reject 2 · Terjual 9 · Dikirim 0 · Sisa 10",
        );
        expect(screen.getByRole("button", { name: "Benarkan stok Midi ke 9" })).toBeInTheDocument();
      });

      it("retur membuat stok pas -> info tidak tampil", async () => {
        const { useSalesByKode, useReturBySize } = await import("../hooks");
        vi.mocked(useSalesByKode).mockReturnValue({
          data: { Midi: { total: 7 } as never },
          isLoading: false,
        });
        vi.mocked(useReturBySize).mockReturnValue({ returBySize: { Midi: 3 }, isLoading: false });
        renderSingleSize();
        expect(screen.queryByText(/harusnya|Yang laku sudah/)).toBeNull();
      });

      it("tidak tampil saat Produksi 0 (belum pernah tercatat sama sekali)", async () => {
        const { useProducedByKode } = await import("../hooks");
        vi.mocked(useProducedByKode).mockReturnValue({ producedBySize: {}, isLoading: false });
        renderSingleSize();
        expect(screen.queryByText(/harusnya|Yang laku sudah/)).toBeNull();
      });

      it("tidak tampil selagi data Produksi masih loading", async () => {
        const { useProducedByKode } = await import("../hooks");
        vi.mocked(useProducedByKode).mockReturnValue({ producedBySize: {}, isLoading: true });
        renderSingleSize();
        expect(screen.queryByText(/harusnya|Yang laku sudah/)).toBeNull();
      });

      // Without returns the target is too low, and applying it removes real stock.
      describe("selama ada data yang belum lengkap, koreksi tidak ditawarkan", () => {
        const HOOKS = {
          useSalesByKode: { data: {} },
          useDikirimByKode: { data: {} },
          useReturBySize: { returBySize: {} },
          useRejectBySize: { rejectBySize: {} },
          useProducedByKode: { producedBySize: {} },
        } as const;
        const names = Object.keys(HOOKS) as (keyof typeof HOOKS)[];

        beforeEach(async () => {
          const { useSalesByKode } = await import("../hooks");
          vi.mocked(useSalesByKode).mockReturnValue({
            data: { Midi: { total: 8 } as never },
            isLoading: false,
            isError: false,
          });
        });

        it.each(names)("%s masih dimuat", async (name) => {
          const hooks = await import("../hooks");
          vi.mocked(hooks[name]).mockReturnValue({
            ...HOOKS[name],
            isLoading: true,
            isError: false,
          } as never);
          renderSingleSize();
          expect(screen.queryByText(/Benarkan ke|harusnya|Yang laku sudah/)).toBeNull();
          expect(screen.queryByText(/belum bisa dihitung/)).toBeNull();
        });

        it.each(names)("%s gagal dimuat: disebut belum bisa dihitung", async (name) => {
          const hooks = await import("../hooks");
          vi.mocked(hooks[name]).mockReturnValue({
            ...HOOKS[name],
            isLoading: false,
            isError: true,
          } as never);
          renderSingleSize();
          expect(screen.queryByText(/Benarkan ke/)).toBeNull();
          expect(screen.getByText(/Stok seharusnya belum bisa dihitung/)).toBeInTheDocument();
        });

        it("angka yang belum ada tidak ditulis 0", async () => {
          const { useDikirimByKode, useSalesByKode } = await import("../hooks");
          vi.mocked(useDikirimByKode).mockReturnValue({
            data: {},
            isLoading: true,
            isError: false,
          });
          vi.mocked(useSalesByKode).mockReturnValue({ data: {}, isLoading: false, isError: true });
          renderSingleSize();
          expect(screen.getByTestId("sizestat-Midi")).toHaveTextContent(
            "Produksi 14 · Terjual ? · Dikirim … · Sisa 10",
          );
        });
      });

      it("ukuran lain yang TIDAK over tidak ikut kena info (per ukuran, bukan gabungan)", () => {
        // Default fixture: Midi over (10+0+18=28>14), Gamis tidak (0+0+0 vs
        // produksi 7) -- info cuma boleh sebut Midi.
        renderModal();
        const info = screen.getByText(/Yang laku sudah/);
        expect(screen.getByTestId("sizestat-Midi")).toContainElement(info);
        expect(screen.getByTestId("sizestat-Gamis")).toHaveTextContent(
          /^Gamis: Produksi 7 · Terjual 0 · Dikirim 0 · Sisa 0$/,
        );
      });

      it("TIDAK menampilkan tombol Benarkan Stok saat Stok seharusnya negatif (Terjual+Dikirim sendiri sudah melebihi Produksi)", () => {
        renderSingleSize();
        expect(screen.queryByText(/Benarkan ke/)).toBeNull();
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
        fireEvent.click(screen.getByText("Benarkan ke 9"));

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

        expect(screen.getByTestId("sizestat-Midi")).toHaveTextContent(
          /^Midi: Produksi 14 · Terjual 18 · Dikirim 0 · Sisa 5/,
        );
        expect(screen.getByTestId("sizestat-Gamis")).toHaveTextContent(
          /^Gamis: Produksi 7 · Terjual 0 · Dikirim 0 · Sisa 0$/,
        );
      });

      it("tabel stok menampilkan satu ukuran saja, chip ukuran menggantinya", async () => {
        const { useStokWarnaByKode } = await import("../hooks");
        vi.mocked(useStokWarnaByKode).mockReturnValue({
          stokWarnaMap: {
            Midi: { HITAM: { gudang: 2, cideng: 1, tegalgubug: 0, ngorder: 1 } },
            Gamis: { MERAH: { gudang: 2, cideng: 1, tegalgubug: 1 } },
          } as never,
          loading: false,
        });
        const stok = {
          gudang: 4,
          cideng: 2,
          tegalgubug: 1,
          ngorder: 1,
          sizes: {
            Midi: { gudang: 2, cideng: 1, tegalgubug: 0, ngorder: 1 },
            Gamis: { gudang: 2, cideng: 1, tegalgubug: 1, ngorder: 0 },
          },
        };
        renderModal({}, { stok });
        expect(screen.getByRole("button", { name: "Midi, 4" })).toHaveAttribute(
          "aria-pressed",
          "true",
        );
        expect(row("Hitam")).toBe("21014");
        expect(row("Merah")).toBe("00000");
        expect(row("Total")).toBe("21014");
        fireEvent.click(screen.getByRole("button", { name: "Gamis, 4" }));
        expect(row("Hitam")).toBe("00000");
        expect(row("Merah")).toBe("21104");
        expect(row("Total")).toBe("21104");
      });

      it("ukuran yang habis tidak membuat ukuran lain kelihatan Habis", () => {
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
        expect(row("Total")).toBe("5005");
        fireEvent.click(screen.getByRole("button", { name: "Gamis, 0" }));
        expect(row("Total")).toBe("000Habis");
      });
    });
  });

  describe("Penjualan per lokasi (terlipat)", () => {
    it("tertutup menyebut totalnya, dibuka menampilkan terjual per lokasi", () => {
      renderModal();
      const fold = screen.getByRole("button", { name: /^Penjualan per lokasi/ });
      expect(fold).toHaveTextContent("18 terjual");
      expect(screen.queryByRole("button", { name: /^Gudang/ })).toBeNull();
      fireEvent.click(fold);
      expect(screen.getByRole("button", { name: /^Gudang/ })).toHaveTextContent("10 terjual");
      expect(screen.getByRole("button", { name: /^Cideng/ })).toHaveTextContent("5 terjual");
      expect(screen.getByRole("button", { name: /^Tegalgubug/ })).toHaveTextContent("3 terjual");
      expect(screen.getByRole("button", { name: /^Ngorder/ })).toHaveTextContent("0 terjual");
      expect(screen.getByRole("button", { name: /^Semua lokasi/ })).toHaveTextContent("18 terjual");
    });

    it("menampilkan 'Memuat...' saat isLoading=true", async () => {
      const { useSalesByKode } = await import("../hooks");
      vi.mocked(useSalesByKode).mockReturnValue({ data: null, isLoading: true } as never);
      renderModal();
      openFold("Penjualan per lokasi");
      expect(screen.getByText("Memuat...")).toBeInTheDocument();
    });

    describe("accordion per lokasi (klik baris -> daftar pembeli, permintaan Denny 2026-09)", () => {
      it("daftar pembeli TIDAK tampil sebelum baris mana pun diklik", () => {
        renderModal();
        openFold("Penjualan per lokasi");
        expect(screen.queryByText("Alex")).toBeNull();
        expect(screen.queryByText("Sari")).toBeNull();
      });

      it("klik baris 'Gudang' HANYA menampilkan pembeli di lokasi gudang (Alex), bukan Cideng (Sari)", () => {
        renderModal();
        openFold("Penjualan per lokasi");
        fireEvent.click(screen.getByRole("button", { name: /^Gudang/ }));
        expect(screen.getByText("Alex")).toBeInTheDocument();
        expect(screen.queryByText("Sari")).toBeNull();
      });

      it("klik baris 'Cideng' HANYA menampilkan pembeli di lokasi cideng (Sari), bukan Gudang (Alex)", () => {
        renderModal();
        openFold("Penjualan per lokasi");
        fireEvent.click(screen.getByRole("button", { name: /^Cideng/ }));
        expect(screen.getByText("Sari")).toBeInTheDocument();
        expect(screen.queryByText("Alex")).toBeNull();
      });

      it("klik baris 'Semua lokasi' menampilkan SEMUA pembeli lintas lokasi (Alex & Sari) sekaligus label lokasinya", () => {
        renderModal();
        openFold("Penjualan per lokasi");
        fireEvent.click(screen.getByRole("button", { name: /^Semua lokasi/ }));
        expect(screen.getByText("Alex")).toBeInTheDocument();
        expect(screen.getByText("Sari")).toBeInTheDocument();
        const tanggalEl = screen.getByText(/20 Agustus 2026/);
        expect(tanggalEl.textContent).toContain("Gudang");
      });

      it("hanya SATU baris terbuka sekaligus — klik baris lain otomatis menutup baris sebelumnya (single-open accordion)", () => {
        renderModal();
        openFold("Penjualan per lokasi");
        fireEvent.click(screen.getByRole("button", { name: /^Gudang/ }));
        expect(screen.getByText("Alex")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: /^Cideng/ }));
        expect(screen.queryByText("Alex")).toBeNull();
        expect(screen.getByText("Sari")).toBeInTheDocument();
      });

      it("klik baris yang sama dua kali menutup lagi daftar pembeli", () => {
        renderModal();
        openFold("Penjualan per lokasi");
        fireEvent.click(screen.getByRole("button", { name: /^Gudang/ }));
        expect(screen.getByText("Alex")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: /^Gudang/ }));
        expect(screen.queryByText("Alex")).toBeNull();
      });

      it("menampilkan 'Memuat transaksi...' saat useSalesDetailByKode isLoading=true", async () => {
        const { useSalesDetailByKode } = await import("../hooks");
        vi.mocked(useSalesDetailByKode).mockReturnValue({ data: [], isLoading: true });
        renderModal();
        openFold("Penjualan per lokasi");
        fireEvent.click(screen.getByRole("button", { name: /^Gudang/ }));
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
        openFold("Penjualan per lokasi");
        fireEvent.click(screen.getByRole("button", { name: /^Tegalgubug/ }));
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
        openFold("Penjualan per lokasi");
        fireEvent.click(screen.getByRole("button", { name: /^Gudang/ }));
        expect(screen.getByText("Tanpa nama")).toBeInTheDocument();
      });
    });
  });

  describe("belumKePasar", () => {
    const text = /Belum pernah dibawa ke/;
    it("disebut saat stok cideng=0 & belumKePasar berisi 'cideng'", () => {
      renderModal({}, { stok: { gudang: 5, cideng: 0, tegalgubug: 2 }, belumKePasar: ["cideng"] });
      expect(screen.getByText("Belum pernah dibawa ke Cideng.")).toBeInTheDocument();
    });

    it("tidak disebut saat stok lokasi itu > 0 walau ada di belumKePasar", () => {
      renderModal({}, { stok: { gudang: 5, cideng: 3, tegalgubug: 2 }, belumKePasar: ["cideng"] });
      expect(screen.queryByText(text)).toBeNull();
    });

    it("tidak disebut saat lokasi tidak ada di belumKePasar walau stok=0", () => {
      renderModal({}, { stok: { gudang: 0, cideng: 0, tegalgubug: 2 }, belumKePasar: [] });
      expect(screen.queryByText(text)).toBeNull();
    });
  });

  it("klik backdrop memanggil onClose", () => {
    const onClose = vi.fn();
    renderModal({}, { onClose });
    fireEvent.click(document.querySelector(".aurum-modal-scrim")!);
    expect(onClose).toHaveBeenCalled();
  });

  it("klik tombol X (header close) memanggil onClose", () => {
    const onClose = vi.fn();
    renderModal({}, { onClose });
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("klik Edit memanggil onClose() lalu onEdit()", () => {
    const calls: string[] = [];
    const onClose = vi.fn(() => calls.push("close"));
    const onEdit = vi.fn(() => calls.push("edit"));
    renderModal({}, { onClose, onEdit });
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(onClose).toHaveBeenCalled();
    expect(onEdit).toHaveBeenCalled();
    expect(calls).toEqual(["close", "edit"]);
  });

  describe("tombol 'Unduh gambar' (permintaan Denny 2026-08)", () => {
    it("menampilkan tombol Unduh gambar saat produk punya image", () => {
      renderModal();
      expect(screen.getByText("Unduh gambar")).toBeInTheDocument();
    });

    it("TIDAK menampilkan tombol Unduh gambar saat produk tanpa image", () => {
      renderModal({ image: null });
      expect(screen.queryByText("Unduh gambar")).not.toBeInTheDocument();
    });

    it("klik Unduh gambar membuka ProductCodeImageModal dengan produk yang benar (TIDAK memanggil onClose/onEdit)", () => {
      const onClose = vi.fn();
      const onEdit = vi.fn();
      renderModal({}, { onClose, onEdit });

      fireEvent.click(screen.getByText("Unduh gambar"));

      expect(screen.getByTestId("product-code-image-modal")).toBeInTheDocument();
      expect((lastCodeImageModalProps! as any).product.kode).toBe("D-07-OSK");
      expect(onClose).not.toHaveBeenCalled();
      expect(onEdit).not.toHaveBeenCalled();
    });

    it("CodeImageModalClose menutup ProductCodeImageModal", () => {
      renderModal();
      fireEvent.click(screen.getByText("Unduh gambar"));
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
      openFold("Pencapaian");
      expect(screen.getByTestId("achievements")).toHaveTextContent(
        "Mythic, Terlaris, Februari 2026",
      );
      expect(screen.getByTestId("achievements")).toHaveTextContent("Terjual 83 pcs");
      expect(screen.queryByTestId("rarity-banner")).toBeNull();
      vi.mocked(useProductAchievements).mockReturnValue([]);
    });
  });

  describe("produk berlencana (rarity)", () => {
    it("lencana di sebelah foto membuka alasan dan riwayatnya, fotonya berbingkai", async () => {
      const { useProductBadgeHistory } = await import("../hooks");
      vi.mocked(useProductBadgeHistory).mockReturnValue([
        {
          badge: "terlaris",
          first_seen: "2026-10-10T00:00:00Z",
          last_seen: "2026-10-16T00:00:00Z",
        },
        { badge: "terbaru", first_seen: "2026-10-01T00:00:00Z", last_seen: "2026-10-05T00:00:00Z" },
      ]);
      render(
        <ProductDetailModal
          product={BASE_PRODUCT as never}
          badge="terlaris"
          onClose={() => {}}
          onEdit={() => {}}
        />,
      );
      expect(screen.getByTestId("rarity-banner")).toHaveTextContent("Mythic");
      expect(document.querySelector("[data-badge='terlaris']")!.className).toContain("rar-mythic");
      expect(screen.queryByTestId("badge-reason")).toBeNull();
      fireEvent.click(screen.getByTestId("rarity-banner"));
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

  it("tombol Label membuka modal cetak label untuk kode produk", () => {
    render(
      <ProductDetailModal
        product={{ kode: "D-1", image: "x.jpg", variants: [] } as never}
        onClose={() => {}}
        onEdit={() => {}}
      />,
    );
    expect(screen.queryByTestId("cetak-label")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Label" }));
    expect(screen.getByTestId("cetak-label")).toHaveTextContent("D-1");
  });

  describe("Bagikan ke WhatsApp", () => {
    const share = async () => {
      fireEvent.click(screen.getByRole("button", { name: "Bagikan" }));
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });
    };

    it("membagikan produk ini, 'Terkirim' tampil 3 detik", async () => {
      vi.useFakeTimers();
      shareProductViaWAMock.mockReset().mockResolvedValue({ method: "share-file" });
      renderModal();
      await share();
      expect(shareProductViaWAMock).toHaveBeenCalledWith(
        expect.objectContaining({ kode: "D-07-OSK" }),
      );
      expect(screen.getByRole("button", { name: "Terkirim" })).toBeInTheDocument();
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(screen.getByRole("button", { name: "Bagikan" })).toBeInTheDocument();
      vi.useRealTimers();
    });

    it.each(["wa-link", "aborted"])("%s bukan bukti terkirim", async (method) => {
      shareProductViaWAMock.mockReset().mockResolvedValue({ method });
      renderModal();
      await share();
      expect(screen.queryByRole("button", { name: "Terkirim" })).toBeNull();
    });

    it("tidak crash saat gagal", async () => {
      shareProductViaWAMock.mockReset().mockRejectedValue(new Error("share error"));
      renderModal();
      await share();
      expect(screen.getByRole("button", { name: "Bagikan" })).toBeInTheDocument();
    });
  });
});
