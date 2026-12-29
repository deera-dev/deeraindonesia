import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/lib/format", () => ({
  fmtRp: vi.fn((v) => `Rp${v}`),
  inputCls: "",
  labelCls: "",
}));
vi.mock("./PerKaryawan", () => ({ default: () => <div data-testid="per-karyawan" /> }));
vi.mock("./ShareModal", () => ({
  default: ({ onClose }) => (
    <div data-testid="share-modal">
      <button onClick={onClose}>CloseShare</button>
    </div>
  ),
}));
vi.mock("../utils", () => ({
  buildKasbonDeductionsPayload: vi.fn(() => []),
  cleanTambahan: vi.fn((t) => t),
  BELI_GAS_AMOUNT: 100000,
}));

const mockSaveRequest = vi.fn().mockResolvedValue(undefined);
const mockFinalize = vi.fn().mockResolvedValue(undefined);
const mockClearDraft = vi.fn();
const setters = {
  setPettycashEnabled: vi.fn(),
  setBeliGasEnabled: vi.fn(),
  setAtkInput: vi.fn(),
  setTambahan: vi.fn(),
  setKasbonDeds: vi.fn(),
};
let values;
function baseValues(over = {}) {
  return {
    isFinal: false,
    totals: {
      gaji: 5000000,
      potong: 1000000,
      jahit: 2000000,
      finishing: 0,
      qa: 0,
      kreatif: 0,
      cmt: 0,
    },
    loadingTotals: false,
    kasbon: [],
    pettycashTerpakai: 2895800,
    loadingPettycashTerpakai: false,
    pettycashEnabled: true,
    pettycash: 2895800,
    tambahan: [],
    beliGasEnabled: false,
    atkInput: "",
    atkPrevJumlah: 0,
    atkJumlah: 0,
    kasbonDeds: {},
    fullTambahan: [],
    totalGaji: 5000000,
    sTambahan: 0,
    sKasbonDed: 0,
    totalRequest: 7895800,
    shareKasbonDeds: [],
    hasDraft: false,
    clearDraft: mockClearDraft,
    draftSnapshot: () => "snap",
    clearDraftIfUnchanged: mockClearDraft,
    ...setters,
    ...over,
  };
}
vi.mock("../hooks", () => ({
  useRingkasanValues: () => values,
  useSaveGajianRequest: () => mockSaveRequest,
}));

const gajianDraft = {
  id: "g1",
  status: "draft",
  pettycash: 0,
  tambahan: [],
  kasbon_deductions: [],
};
const gajianFinal = {
  id: "g1",
  status: "final",
  total_gaji: 5000000,
  total_request: 4800000,
  pettycash: 100000,
  tambahan: [],
  kasbon_deductions: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  values = baseValues();
  mockSaveRequest.mockResolvedValue(undefined);
  mockFinalize.mockResolvedValue(undefined);
  vi.stubGlobal(
    "confirm",
    vi.fn(() => true),
  );
});

import TabTambahan from "./TabTambahan";

const kasbonField = () =>
  screen
    .getAllByPlaceholderText<HTMLInputElement>("0")
    .find((el) => el.id !== "persiapan-atk-input")!;

describe("TabTambahan", () => {
  it("menampilkan switch Pettycash (ON), Beli Gas Rp100.000 dan input Persiapan ATK kosong", () => {
    render(<TabTambahan gajianId="g1" gajian={gajianDraft as never} />);
    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "true");
    expect(screen.getAllByText(/Petty Cash/).length).toBeGreaterThan(0);
    expect(screen.getByText("Rp100000")).toBeInTheDocument();
    expect(screen.getByLabelText("Persiapan ATK")).toHaveValue("");
  });

  it("switch mati: kotak nilai otomatis disembunyikan; klik memanggil setter", () => {
    values = baseValues({ pettycashEnabled: false, pettycash: 0 });
    render(<TabTambahan gajianId="g1" gajian={gajianDraft as never} />);
    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "false");
    fireEvent.click(screen.getByRole("switch"));
    expect(setters.setPettycashEnabled).toHaveBeenCalled();
  });

  it("placeholder ATK = nilai tersimpan sebelumnya", () => {
    values = baseValues({ atkPrevJumlah: 45000 });
    render(<TabTambahan gajianId="g1" gajian={gajianDraft as never} />);
    expect(screen.getByLabelText("Persiapan ATK")).toHaveAttribute("placeholder", "45.000");
  });

  it("checkbox Beli Gas & ketikan ATK memanggil setter", () => {
    render(<TabTambahan gajianId="g1" gajian={gajianDraft as never} />);
    fireEvent.click(screen.getByRole("checkbox"));
    expect(setters.setBeliGasEnabled).toHaveBeenCalledWith(true);
    fireEvent.change(screen.getByLabelText("Persiapan ATK"), { target: { value: "60000" } });
    expect(setters.setAtkInput).toHaveBeenCalledWith("60000");
  });

  it("+ Tambah menambah baris Tambahan Lain; baris yang ada ditampilkan", () => {
    values = baseValues({ tambahan: [{ label: "Lakban", jumlah: "5000" }] });
    render(<TabTambahan gajianId="g1" gajian={gajianDraft as never} />);
    expect(screen.getByDisplayValue("Lakban")).toBeInTheDocument();
    fireEvent.click(screen.getByText("+ Tambah"));
    expect(setters.setTambahan).toHaveBeenCalled();
  });

  it("tersimpan otomatis sesudah berhenti mengetik: kirim pettycash, tambahan, total; bersihkan draft yang sama", async () => {
    values = baseValues({ hasDraft: true, fullTambahan: [{ label: "Beli Gas", jumlah: 100000 }] });
    render(<TabTambahan gajianId="g1" gajian={gajianDraft as never} />);
    expect(screen.getByTestId("status-simpan")).toHaveTextContent("Menyimpan...");
    await waitFor(
      () =>
        expect(mockSaveRequest).toHaveBeenCalledWith("g1", {
          pettycash: 2895800,
          tambahan: [{ label: "Beli Gas", jumlah: 100000 }],
          kasbonDeductions: [],
          totalRequest: 7895800,
        }),
      { timeout: 3000 },
    );
    await waitFor(() => expect(mockClearDraft).toHaveBeenCalledWith("snap"));
    expect(screen.queryByText("Simpan sebagai Draft")).toBeNull();
  });

  it("tidak menyimpan apa-apa kalau belum ada yang diubah", async () => {
    render(<TabTambahan gajianId="g1" gajian={gajianDraft as never} />);
    await new Promise((r) => setTimeout(r, 1400));
    expect(mockSaveRequest).not.toHaveBeenCalled();
    expect(screen.getByTestId("status-simpan")).toHaveTextContent("Tersimpan otomatis.");
  });

  it("gagal simpan → pesan error, draft tidak dihapus, ada tombol Coba Lagi", async () => {
    mockSaveRequest.mockRejectedValueOnce(new Error("err"));
    values = baseValues({ hasDraft: true });
    render(<TabTambahan gajianId="g1" gajian={gajianDraft as never} />);
    await waitFor(
      () => expect(mockToast.error).toHaveBeenCalledWith("Tambahan belum tersimpan. err"),
      { timeout: 3000 },
    );
    expect(mockClearDraft).not.toHaveBeenCalled();
    expect(screen.getByTestId("status-simpan")).toHaveTextContent("Belum tersimpan.");
    fireEvent.click(screen.getByText("Coba Lagi"));
    await waitFor(() => expect(mockSaveRequest).toHaveBeenCalledTimes(2));
  });

  it("potongan kasbon: tampil per karyawan & mengubah nilai", () => {
    values = baseValues({ kasbon: [{ id: "k1", sisa: 100000, karyawan: { nama: "Budi" } }] });
    render(<TabTambahan gajianId="g1" gajian={gajianDraft as never} />);
    expect(screen.getByText("Budi")).toBeInTheDocument();
    fireEvent.change(kasbonField(), { target: { value: "20000" } });
    expect(setters.setKasbonDeds.mock.calls[0][0]({ k2: "5000" })).toEqual({
      k1: "20000",
      k2: "5000",
    });
  });

  it("potongan kasbon di atas sisa ditandai tidak valid", () => {
    values = baseValues({
      kasbon: [{ id: "k1", sisa: 100000, karyawan: { nama: "Budi" } }],
      kasbonDeds: { k1: "150000" },
    });
    render(<TabTambahan gajianId="g1" gajian={gajianDraft as never} />);
    expect(kasbonField()).toHaveValue("150.000");
    expect(kasbonField().validationMessage).toBe("Paling banyak 100.000.");
  });

  it("Tambahan Lain masih bisa minus", () => {
    values = baseValues({ tambahan: [{ label: "Retur", jumlah: "" }] });
    render(<TabTambahan gajianId="g1" gajian={gajianDraft as never} />);
    fireEvent.change(screen.getByPlaceholderText("Rp"), { target: { value: "-5000" } });
    expect(setters.setTambahan.mock.calls[0][0]([{ label: "Retur", jumlah: "" }])).toEqual([
      { label: "Retur", jumlah: "-5000" },
    ]);
  });

  it("status final: form disembunyikan, tampil pesan", () => {
    values = baseValues({ isFinal: true });
    render(<TabTambahan gajianId="g1" gajian={gajianFinal as never} />);
    expect(screen.getByText(/Sudah final/)).toBeInTheDocument();
    expect(screen.queryByText("Simpan sebagai Draft")).toBeNull();
  });
});
