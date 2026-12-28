import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/cloudinary", () => ({ cldUrl: (url) => url }));

const shareProductsViaWAMock = vi.fn();
vi.mock("../utils", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  shareProductsViaWA: (...a: any[]) => (shareProductsViaWAMock as any)(...a),
}));

const kolaseState = { kolaseByKode: {} };
vi.mock("../hooks", () => ({
  useKolaseByKode: () => ({ kolaseByKode: kolaseState.kolaseByKode, loading: false }),
}));

import BulkShareModal from "./BulkShareModal";

const PRODUCTS = [
  { kode: "D-01-OSK", bahan: "Ceruti", image: "a.jpg" },
  { kode: "D-02-SFN", bahan: "Katun Jepang", image: null },
  { kode: "D-03-KTN", bahan: "Ceruti", image: "c.jpg" },
];

beforeEach(() => {
  kolaseState.kolaseByKode = {};
  shareProductsViaWAMock.mockReset().mockResolvedValue({ method: "share-file" });
});

function renderModal(props = {}) {
  return render(
    <BulkShareModal products={PRODUCTS} onClose={vi.fn()} onShared={vi.fn()} {...props} />,
  );
}

describe("BulkShareModal", () => {
  it("menampilkan semua produk sebagai daftar pilihan", () => {
    renderModal();
    expect(screen.getByText("D-01-OSK")).toBeInTheDocument();
    expect(screen.getByText("D-02-SFN")).toBeInTheDocument();
    expect(screen.getByText("D-03-KTN")).toBeInTheDocument();
  });

  it("menampilkan '0 produk dipilih' di awal", () => {
    renderModal();
    expect(screen.getByText("0 produk dipilih")).toBeInTheDocument();
  });

  it("tombol kirim disabled saat belum ada produk dipilih", () => {
    renderModal();
    expect(screen.getByRole("button", { name: /Kirim ke WhatsApp \(0\)/ })).toBeDisabled();
  });

  it("klik satu produk menambah pilihan & mengaktifkan tombol kirim", () => {
    renderModal();
    fireEvent.click(screen.getByText("D-01-OSK"));
    expect(screen.getByText("1 produk dipilih")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Kirim ke WhatsApp \(1\)/ })).not.toBeDisabled();
  });

  it("klik produk yang sudah dipilih membatalkan pilihan (toggle)", () => {
    renderModal();
    fireEvent.click(screen.getByText("D-01-OSK"));
    expect(screen.getByText("1 produk dipilih")).toBeInTheDocument();
    fireEvent.click(screen.getByText("D-01-OSK"));
    expect(screen.getByText("0 produk dipilih")).toBeInTheDocument();
  });

  it("search box memfilter daftar produk berdasarkan kode atau bahan (case-insensitive)", () => {
    renderModal();
    fireEvent.change(screen.getByPlaceholderText(/Cari kode atau bahan/), {
      target: { value: "katun" },
    });
    expect(screen.getByText("D-02-SFN")).toBeInTheDocument();
    expect(screen.queryByText("D-01-OSK")).toBeNull();
    expect(screen.queryByText("D-03-KTN")).toBeNull();
  });

  it("search tidak match: menampilkan 'Tidak ada produk cocok'", () => {
    renderModal();
    fireEvent.change(screen.getByPlaceholderText(/Cari kode atau bahan/), {
      target: { value: "zzz" },
    });
    expect(screen.getByText("Tidak ada produk cocok")).toBeInTheDocument();
  });

  it("'Pilih Semua' memilih semua produk yang SEDANG TAMPIL (hasil filter search)", () => {
    renderModal();
    fireEvent.change(screen.getByPlaceholderText(/Cari kode atau bahan/), {
      target: { value: "ceruti" },
    });
    fireEvent.click(screen.getByText("Pilih Semua"));
    expect(screen.getByText("2 produk dipilih")).toBeInTheDocument();
  });

  it("tombol 'Pilih Semua' berubah jadi 'Batal Pilih Semua' saat semua yang tampil sudah terpilih", () => {
    renderModal();
    fireEvent.click(screen.getByText("Pilih Semua"));
    expect(screen.getByText("Batal Pilih Semua")).toBeInTheDocument();
  });

  it("'Hapus Pilihan' mengosongkan seluruh pilihan", () => {
    renderModal();
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.click(screen.getByText("D-02-SFN"));
    expect(screen.getByText("2 produk dipilih")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Hapus Pilihan"));
    expect(screen.getByText("0 produk dipilih")).toBeInTheDocument();
  });

  it("'Hapus Pilihan' TIDAK muncul saat belum ada yang dipilih", () => {
    renderModal();
    expect(screen.queryByText("Hapus Pilihan")).toBeNull();
  });

  it("klik Batal memanggil onClose tanpa mengirim", () => {
    const onClose = vi.fn();
    renderModal({ onClose });
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(onClose).toHaveBeenCalled();
    expect(shareProductsViaWAMock).not.toHaveBeenCalled();
  });

  it("kirim: memanggil shareProductsViaWA HANYA dengan produk yang dipilih (bukan semua produk)", async () => {
    renderModal();
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.click(screen.getByText("D-03-KTN"));
    fireEvent.click(screen.getByRole("button", { name: /Kirim ke WhatsApp \(2\)/ }));

    await waitFor(() => expect(shareProductsViaWAMock).toHaveBeenCalled());
    const sentProducts = shareProductsViaWAMock.mock.calls[0][0];
    expect(sentProducts.map((p) => p.kode)).toEqual(["D-01-OSK", "D-03-KTN"]);
  });

  it("kirim sukses (method share-file): memanggil onShared dengan jumlah produk & onClose", async () => {
    const onShared = vi.fn();
    const onClose = vi.fn();
    shareProductsViaWAMock.mockResolvedValue({ method: "share-file", fileCount: 2 });
    renderModal({ onShared, onClose });
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.click(screen.getByText("D-02-SFN"));
    fireEvent.click(screen.getByRole("button", { name: /Kirim ke WhatsApp \(2\)/ }));

    await waitFor(() => expect(onShared).toHaveBeenCalledWith(2));
    expect(onClose).toHaveBeenCalled();
  });

  it("kirim sukses (method wa-link, fallback text-only): tetap dianggap berhasil, modal ditutup", async () => {
    const onShared = vi.fn();
    const onClose = vi.fn();
    shareProductsViaWAMock.mockResolvedValue({ method: "wa-link" });
    renderModal({ onShared, onClose });
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.click(screen.getByRole("button", { name: /Kirim ke WhatsApp \(1\)/ }));

    await waitFor(() => expect(onShared).toHaveBeenCalledWith(1));
    expect(onClose).toHaveBeenCalled();
  });

  it("method 'aborted' (user batal di share sheet): modal TETAP terbuka, pilihan tidak hilang, TIDAK toast", async () => {
    const onShared = vi.fn();
    const onClose = vi.fn();
    shareProductsViaWAMock.mockResolvedValue({ method: "aborted" });
    renderModal({ onShared, onClose });
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.click(screen.getByRole("button", { name: /Kirim ke WhatsApp \(1\)/ }));

    await waitFor(() => expect(shareProductsViaWAMock).toHaveBeenCalled());
    expect(onShared).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByText("1 produk dipilih")).toBeInTheDocument();
  });

  it("method 'busy': menampilkan pesan error inline, modal tetap terbuka", async () => {
    shareProductsViaWAMock.mockResolvedValue({ method: "busy" });
    renderModal();
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.click(screen.getByRole("button", { name: /Kirim ke WhatsApp \(1\)/ }));

    await waitFor(() =>
      expect(screen.getByText(/Masih ada proses share yang berjalan/)).toBeInTheDocument(),
    );
  });

  it("tombol kirim menampilkan 'Mengirim...' selagi proses berjalan", async () => {
    let resolveShare;
    shareProductsViaWAMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveShare = resolve;
        }),
    );
    renderModal();
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.click(screen.getByRole("button", { name: /Kirim ke WhatsApp \(1\)/ }));

    await waitFor(() => expect(screen.getByText("Mengirim...")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Mengirim..." })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Batal" })).toBeDisabled();

    resolveShare({ method: "share-file" });
    await waitFor(() => expect(screen.queryByText("Mengirim...")).toBeNull());
  });

  it("klik tombol kirim tidak melakukan apa-apa saat sending sudah berjalan (guard ganda-klik)", async () => {
    let resolveShare;
    shareProductsViaWAMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveShare = resolve;
        }),
    );
    renderModal();
    fireEvent.click(screen.getByText("D-01-OSK"));
    const sendBtn = screen.getByRole("button", { name: /Kirim ke WhatsApp \(1\)/ });
    fireEvent.click(sendBtn);
    await waitFor(() => expect(shareProductsViaWAMock).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole("button", { name: "Mengirim..." }));
    expect(shareProductsViaWAMock).toHaveBeenCalledTimes(1);

    resolveShare({ method: "share-file" });
  });

  it("thumbnail fallback '—' untuk produk tanpa image", () => {
    renderModal();
    const row = screen.getByText("D-02-SFN").closest("button");
    expect(row).toHaveTextContent("—");
  });

  it("products kosong: menampilkan 'Tidak ada produk cocok', tombol kirim disabled", () => {
    renderModal({ products: [] });
    expect(screen.getByText("Tidak ada produk cocok")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Kirim ke WhatsApp \(0\)/ })).toBeDisabled();
  });

  it("produk yang punya kolase: thumbnail & label kolase, dan kolaseByKode dikirim ke share", async () => {
    kolaseState.kolaseByKode = { "D-01-OSK": { image: "k1.png", thumb: "k1.jpg" } };
    renderModal();
    expect(screen.getByAltText("D-01-OSK")).toHaveAttribute("src", "k1.jpg");
    expect(screen.getByText("Foto kolase")).toBeInTheDocument();
    expect(screen.getByText("Tanpa foto")).toBeInTheDocument();

    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.click(screen.getByRole("button", { name: /Kirim ke WhatsApp \(1\)/ }));
    await waitFor(() => expect(shareProductsViaWAMock).toHaveBeenCalled());
    expect(shareProductsViaWAMock).toHaveBeenCalledWith([PRODUCTS[0]], {
      kolaseByKode: kolaseState.kolaseByKode,
    });
  });

  it("urutkan stok terbanyak dan filter foto kolase dari daftar", () => {
    kolaseState.kolaseByKode = { "D-03-KTN": { image: "k3.png", thumb: "k3.jpg" } };
    renderModal({
      stokMap: {
        "D-01-OSK": { gudang: 1, cideng: 0, tegalgubug: 0 },
        "D-02-SFN": { gudang: 9, cideng: 0, tegalgubug: 0 },
        "D-03-KTN": { gudang: 4, cideng: 0, tegalgubug: 0 },
      },
    });
    fireEvent.change(screen.getByLabelText("Urutkan"), { target: { value: "stok-terbanyak" } });
    const kodes = screen.getAllByText(/^D-0\d/).map((el) => el.textContent);
    expect(kodes).toEqual(["D-02-SFN", "D-03-KTN", "D-01-OSK"]);

    fireEvent.click(screen.getByRole("button", { name: "Filter" }));
    fireEvent.change(screen.getByLabelText("Foto"), { target: { value: "kolase" } });
    expect(screen.getByText("D-03-KTN")).toBeInTheDocument();
    expect(screen.queryByText("D-01-OSK")).toBeNull();
  });
});
