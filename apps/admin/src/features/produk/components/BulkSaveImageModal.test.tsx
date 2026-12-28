import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/cloudinary", () => ({
  cldUrl: (url, opts) => `cld:${url}:w${opts?.width ?? ""}`,
}));

vi.mock("@deera/shared/lib/bepUtils", () => ({
  localDateStr: () => "2026-08-25",
}));

vi.mock("html-to-image", () => ({
  toPng: vi.fn(),
}));

const { zipFileMock, zipGenerateAsyncMock } = vi.hoisted(() => ({
  zipFileMock: vi.fn(),
  zipGenerateAsyncMock: vi.fn(),
}));

vi.mock("jszip", () => ({
  default: class FakeJSZip {
    file(...args) {
      zipFileMock(...args);
    }
    generateAsync(...args) {
      return zipGenerateAsyncMock(...args);
    }
  },
}));

const { kolaseState, fetchKolaseFileMock } = vi.hoisted(() => ({
  kolaseState: { kolaseByKode: {} },
  fetchKolaseFileMock: vi.fn(),
}));
vi.mock("../hooks", () => ({
  useKolaseByKode: () => ({ kolaseByKode: kolaseState.kolaseByKode, loading: false }),
}));
vi.mock("../utils", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  fetchKolaseFile: (...a: any[]) => (fetchKolaseFileMock as any)(...a),
}));

import { toPng } from "html-to-image";
import BulkSaveImageModal from "./BulkSaveImageModal";

const PRODUCTS = [
  {
    kode: "D-01-OSK",
    bahan: "Ceruti",
    image: "a.jpg",
    variants: [{ size: "Midi", harga: 280000 }],
  },
  {
    kode: "D-02-SFN",
    bahan: "Katun Jepang",
    image: null,
    variants: [],
  },
  {
    kode: "D-03-KTN",
    bahan: "Ceruti",
    image: "c.jpg",
    variants: [
      { size: "Gamis", harga: 0 },
      { size: "Gamis Jumbo", harga: 320000 },
    ],
  },
];

let originalImgCompleteDescriptor;

beforeEach(() => {
  kolaseState.kolaseByKode = {};
  fetchKolaseFileMock.mockReset();
  vi.mocked(toPng).mockReset().mockResolvedValue("data:image/png;base64,TESTDATA");
  zipFileMock.mockReset();
  zipGenerateAsyncMock.mockReset().mockResolvedValue(new Blob(["zip-content"]));

  globalThis.URL.createObjectURL = vi.fn(() => "blob:mock-url");
  globalThis.URL.revokeObjectURL = vi.fn();

  originalImgCompleteDescriptor = Object.getOwnPropertyDescriptor(
    HTMLImageElement.prototype,
    "complete",
  );
  Object.defineProperty(HTMLImageElement.prototype, "complete", {
    configurable: true,
    get() {
      return true;
    },
  });
});

afterEach(() => {
  if (originalImgCompleteDescriptor) {
    Object.defineProperty(HTMLImageElement.prototype, "complete", originalImgCompleteDescriptor);
  }
  vi.restoreAllMocks();
});

function renderModal(props = {}) {
  return render(
    <BulkSaveImageModal products={PRODUCTS} onClose={vi.fn()} onSaved={vi.fn()} {...props} />,
  );
}

describe("BulkSaveImageModal", () => {
  it("menampilkan semua produk sebagai daftar pilihan", () => {
    renderModal();
    expect(screen.getByText("D-01-OSK")).toBeInTheDocument();
    expect(screen.getByText("D-02-SFN")).toBeInTheDocument();
    expect(screen.getByText("D-03-KTN")).toBeInTheDocument();
  });

  it("menampilkan '0 produk dipilih' di awal, tombol unduh disabled", () => {
    renderModal();
    expect(screen.getByText("0 produk dipilih")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Unduh Gambar \(0\)/ })).toBeDisabled();
  });

  it("klik satu produk menambah pilihan & mengaktifkan tombol unduh", () => {
    renderModal();
    fireEvent.click(screen.getByText("D-01-OSK"));
    expect(screen.getByText("1 produk dipilih")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Unduh Gambar \(1\)/ })).not.toBeDisabled();
  });

  it("klik produk yang sudah dipilih membatalkan pilihan (toggle)", () => {
    renderModal();
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.click(screen.getByText("D-01-OSK"));
    expect(screen.getByText("0 produk dipilih")).toBeInTheDocument();
  });

  it("search box memfilter daftar produk berdasarkan kode atau bahan", () => {
    renderModal();
    fireEvent.change(screen.getByPlaceholderText(/Cari kode atau bahan/), {
      target: { value: "katun" },
    });
    expect(screen.getByText("D-02-SFN")).toBeInTheDocument();
    expect(screen.queryByText("D-01-OSK")).toBeNull();
  });

  it("'Pilih Semua' memilih semua produk yang sedang tampil", () => {
    renderModal();
    fireEvent.click(screen.getByText("Pilih Semua"));
    expect(screen.getByText("3 produk dipilih")).toBeInTheDocument();
  });

  it("'Hapus Pilihan' mengosongkan seluruh pilihan", () => {
    renderModal();
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.click(screen.getByText("Hapus Pilihan"));
    expect(screen.getByText("0 produk dipilih")).toBeInTheDocument();
  });

  it("klik Batal memanggil onClose tanpa proses unduh", () => {
    const onClose = vi.fn();
    renderModal({ onClose });
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(onClose).toHaveBeenCalled();
    expect(toPng).not.toHaveBeenCalled();
    expect(zipGenerateAsyncMock).not.toHaveBeenCalled();
  });

  it("unduh: memasukkan tiap produk terpilih ke zip dgn nama file kode+ukuran, lalu unduh SATU file .zip", async () => {
    const capturedAnchors = [];
    const origCreate = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation((tag) => {
      const el = origCreate(tag);
      if (tag === "a") capturedAnchors.push(el as never);
      return el;
    });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    renderModal();
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.click(screen.getByText("D-03-KTN"));
    fireEvent.click(screen.getByRole("button", { name: /Unduh Gambar \(2\)/ }));

    await waitFor(() => expect(zipGenerateAsyncMock).toHaveBeenCalledTimes(1));

    expect(zipFileMock.mock.calls.map((c) => c[0])).toEqual([
      "D-01-OSK-Midi.png",
      "D-03-KTN-GamisJumbo.png",
    ]);
    expect(zipFileMock.mock.calls[0][2]).toEqual({ base64: true });

    expect(capturedAnchors).toHaveLength(1);
    expect((capturedAnchors[0] as any).download).toBe("simpan-gambar-2026-08-25.zip");
    expect(globalThis.URL.createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
    expect(globalThis.URL.revokeObjectURL).toHaveBeenCalled();
  });

  it("produk tanpa varian berharga: nama file di zip tanpa suffix ukuran", async () => {
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    renderModal();
    fireEvent.click(screen.getByText("D-02-SFN"));
    fireEvent.click(screen.getByRole("button", { name: /Unduh Gambar \(1\)/ }));

    await waitFor(() => expect(zipGenerateAsyncMock).toHaveBeenCalledTimes(1));
    expect(zipFileMock).toHaveBeenCalledWith("D-02-SFN.png", expect.any(String), {
      base64: true,
    });
  });

  it("proses selesai: memanggil onSaved dengan jumlah produk & onClose", async () => {
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const onSaved = vi.fn();
    const onClose = vi.fn();
    renderModal({ onSaved, onClose });
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.click(screen.getByRole("button", { name: /Unduh Gambar \(1\)/ }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(1));
    expect(onClose).toHaveBeenCalled();
  });

  it("selagi proses berjalan: menampilkan progres 'Memproses X/Y', tombol Batal & pilih produk disabled", async () => {
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    let resolveToPng;
    vi.mocked(toPng).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveToPng = resolve;
        }),
    );

    renderModal();
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.click(screen.getByRole("button", { name: /Unduh Gambar \(1\)/ }));

    await waitFor(() => expect(screen.getByText(/Memproses 1\/1/)).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Batal" })).toBeDisabled();
    expect(screen.getByText("D-01-OSK").closest("button")).toBeDisabled();

    await waitFor(() => expect(toPng).toHaveBeenCalled());
    resolveToPng("data:image/png;base64,TESTDATA");
  });

  it("thumbnail fallback '—' untuk produk tanpa image", () => {
    renderModal();
    const row = screen.getByText("D-02-SFN").closest("button");
    expect(row).toHaveTextContent("—");
  });

  it("products kosong: menampilkan 'Tidak ada produk cocok', tombol unduh disabled", () => {
    renderModal({ products: [] });
    expect(screen.getByText("Tidak ada produk cocok")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Unduh Gambar \(0\)/ })).toBeDisabled();
  });

  it("produk punya kolase: file kolase masuk zip, produk lain tetap pakai gambar kode", async () => {
    kolaseState.kolaseByKode = { "D-01-OSK": { image: "k1.png", thumb: "k1.jpg" } };
    const kolaseBlob = new Blob(["kolase"], { type: "image/png" });
    fetchKolaseFileMock.mockResolvedValue({ blob: kolaseBlob, fileName: "D-01-OSK-kolase.png" });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    renderModal();
    expect(screen.getByText("Foto kolase")).toBeInTheDocument();
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.click(screen.getByText("D-03-KTN"));
    fireEvent.click(screen.getByRole("button", { name: /Unduh Gambar \(2\)/ }));

    await waitFor(() => expect(zipGenerateAsyncMock).toHaveBeenCalled());
    expect(zipFileMock).toHaveBeenCalledWith("D-01-OSK-kolase.png", kolaseBlob);
    expect(zipFileMock).toHaveBeenCalledWith("D-03-KTN-GamisJumbo.png", "TESTDATA", {
      base64: true,
    });
    expect(toPng).toHaveBeenCalledTimes(1);
  });

  it("kolase gagal diunduh: produk itu pakai gambar kode seperti biasa", async () => {
    kolaseState.kolaseByKode = { "D-01-OSK": { image: "k1.png", thumb: "k1.jpg" } };
    fetchKolaseFileMock.mockResolvedValue(null);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    renderModal();
    fireEvent.click(screen.getByText("D-01-OSK"));
    fireEvent.click(screen.getByRole("button", { name: /Unduh Gambar \(1\)/ }));

    await waitFor(() => expect(zipGenerateAsyncMock).toHaveBeenCalled());
    expect(zipFileMock).toHaveBeenCalledWith("D-01-OSK-Midi.png", "TESTDATA", { base64: true });
  });

  it("urutkan kode Z-A mengubah urutan daftar", () => {
    renderModal();
    fireEvent.change(screen.getByLabelText("Urutkan"), { target: { value: "kode-za" } });
    const kodes = screen.getAllByText(/^D-0\d/).map((el) => el.textContent);
    expect(kodes).toEqual(["D-03-KTN", "D-02-SFN", "D-01-OSK"]);
  });
});
