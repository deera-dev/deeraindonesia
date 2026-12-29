import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TestRouter as MemoryRouter } from "../../../shared/testing/TestRouter";

vi.mock("../../../shared/components/AdminBottomNav", () => ({ default: () => null }));
vi.mock("../../../shared/components/AdminSidebar", () => ({ default: () => null }));
vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));
vi.mock("@deera/shared/hooks/useBackButtonClose", () => ({ useBackButtonClose: () => {} }));
const toastMock = { success: vi.fn(), error: vi.fn() };
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: toastMock }));

const listState = {};
const applyMock = vi.fn();
const listArgs = vi.fn();
vi.mock("../hooks", () => ({
  useBenarkanStokList: (args) => {
    listArgs(args);
    return listState;
  },
  useApplyBenarkanStokMassal: () => ({ apply: applyMock, applying: false }),
}));

const { default: BenarkanStokPage } = await import("./BenarkanStokPage");

function item(kode, deficit, extra = {}) {
  return {
    id: `${kode}|Midi`,
    kode,
    nama: kode,
    size: "Midi",
    multiSize: false,
    image: null,
    stok: 10,
    terjual: 2,
    dikirim: 0,
    produksi: 12 - deficit,
    sudahLaku: 2,
    target: 10 - deficit,
    deficit,
    sisaKurang: 0,
    hasilAkhir: 10 - deficit,
    adaBelumDibagi: false,
    changes: [{ warna: "HITAM", location: "gudang", from: 10, to: 10 - deficit }],
    warna: [],
    ...extra,
  };
}

const renderPage = () =>
  render(
    <MemoryRouter>
      <BenarkanStokPage />
    </MemoryRouter>,
  );

beforeEach(() => {
  applyMock.mockReset();
  toastMock.error.mockReset();
  Object.assign(listState, {
    perluDibenarkan: [item("A", 4), item("B", 2)],
    perluDicek: [item("C", 0, { target: -1, changes: [] })],
    loading: false,
    refreshing: false,
    error: null,
    reload: vi.fn(),
  });
});

describe("BenarkanStokPage", () => {
  it("loading -> pesan menghitung", () => {
    (listState as any).loading = true;
    renderPage();
    expect(screen.getByText(/Menghitung stok seharusnya/)).toBeInTheDocument();
  });

  it("semua yang bisa dibenarkan terpilih dari awal, ringkasan di bawah", () => {
    renderPage();
    expect(screen.getByText("Perlu dibenarkan (2)")).toBeInTheDocument();
    expect(screen.getByText("Perlu dicek manual (1)")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("2 ukuran, 2 produkKurang 6 pcs");
  });

  it("batal pilih satu produk mengubah ringkasan; Pilih semua / Kosongkan", () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Pilih B" }));
    expect(screen.getByRole("status")).toHaveTextContent("1 ukuran, 1 produkKurang 4 pcs");
    fireEvent.click(screen.getByText("Pilih semua"));
    expect(screen.getByRole("status")).toHaveTextContent("2 ukuran, 2 produkKurang 6 pcs");
    fireEvent.click(screen.getByText("Kosongkan pilihan"));
    expect(screen.getByRole("button", { name: "Benarkan" })).toBeDisabled();
  });

  it("Benarkan -> modal periksa -> simpan memanggil apply dgn yang terpilih, lalu tampil hasil", async () => {
    applyMock.mockImplementation(async (items, onProgress) => {
      onProgress(items.length, items.length);
      return items.map((it) => ({
        id: it.id,
        kode: it.kode,
        size: it.size,
        status: "berhasil",
        dari: it.stok,
        ke: it.target,
      }));
    });
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Pilih A" }));
    fireEvent.click(screen.getByRole("button", { name: "Benarkan" }));
    expect(screen.getByText("Periksa sebelum simpan")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Benarkan 1 ukuran"));
    await waitFor(() => expect(screen.getByText("Hasil benarkan stok")).toBeInTheDocument());
    expect(applyMock.mock.calls[0][0].map((it) => it.id)).toEqual(["B|Midi"]);
    expect(applyMock.mock.calls[0][2]).toEqual({ hanyaGudang: true });
  });

  it("pilihan potong: default Gudang saja, bisa diganti ke Gudang lalu pasar", () => {
    renderPage();
    expect(screen.getByRole("button", { name: "Gudang saja" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(listArgs).toHaveBeenLastCalledWith({ hanyaGudang: true });
    fireEvent.click(screen.getByRole("button", { name: "Gudang, lalu pasar" }));
    expect(screen.getByRole("button", { name: "Gudang, lalu pasar" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(listArgs).toHaveBeenLastCalledWith({ hanyaGudang: false });
  });

  it("error memuat -> pesan + coba lagi", () => {
    (listState as any).error = new Error("boom");
    renderPage();
    expect(
      screen.getByText("Gagal memuat data. Periksa internet, lalu coba lagi."),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByText("Coba lagi"));
    expect((listState as any).reload).toHaveBeenCalled();
  });

  it("tidak ada yang perlu dibenarkan -> pesan semua sudah sesuai", () => {
    Object.assign(listState, { perluDibenarkan: [], perluDicek: [] });
    renderPage();
    expect(screen.getByText(/Semua stok sudah sesuai/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Benarkan" })).toBeNull();
  });
});
