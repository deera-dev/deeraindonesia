import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/lib/format", () => ({
  fmtRp: vi.fn((v) => `Rp${v}`),
  inputCls: "",
  labelCls: "",
}));
vi.mock("./TotalBar", () => ({
  default: ({ label, value }) => <div data-testid="total-bar">{value}</div>,
}));
vi.mock("./KaryawanSelect", () => ({
  default: ({ value, onChange }) => (
    <select data-testid="karyawan-select" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Pilih...</option>
      <option value="k1">BUDI</option>
    </select>
  ),
}));
vi.mock("./RangeSlider", () => ({
  default: ({ label, value, onChange }) => (
    <div>
      <span>{label}</span>
      <input type="range" value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  ),
}));
vi.mock("../../pengaturan/hooks", () => ({
  useFinanceConfig: vi.fn(() => ({ config: { tarif_pola: 10000, tarif_sampel: 5000 } })),
}));
const mockSavePotong = vi.fn().mockResolvedValue(undefined);
vi.mock("../hooks", () => ({ useSavePotong: vi.fn(() => mockSavePotong) }));
vi.mock("../utils", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils")>()),
  calcUpahPotong: vi.fn(() => 80000),
}));

import PotongForm from "./PotongForm";

beforeEach(() => {
  vi.clearAllMocks();
  mockSavePotong.mockResolvedValue(undefined);
});

describe("PotongForm", () => {
  it("renders Tambah Potong title", () => {
    render(<PotongForm gajianId="g1" karyawanList={[]} onSave={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText("Tambah Potong")).toBeInTheDocument();
  });

  it("opens in the wide Aurum modal with the footer linked to the form", () => {
    render(<PotongForm gajianId="g1" karyawanList={[]} onSave={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByRole("dialog")).toHaveClass("aurum-modal--wide");
    expect(screen.getByText("Simpan").closest("button")).toHaveAttribute("form", "potong-form");
    expect(document.querySelector("form#potong-form")).not.toBeNull();
  });

  it("shows error when no karyawan selected", async () => {
    render(<PotongForm gajianId="g1" karyawanList={[]} onSave={vi.fn()} onClose={vi.fn()} />);
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Pilih karyawan."));
  });

  it("calls savePotong on valid submit", async () => {
    const onSave = vi.fn();
    render(<PotongForm gajianId="g1" karyawanList={[]} onSave={onSave} onClose={vi.fn()} />);
    fireEvent.change(screen.getByTestId("karyawan-select"), { target: { value: "k1" } });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSavePotong).toHaveBeenCalled());
    expect(onSave).toHaveBeenCalled();
  });

  it("shows success toast", async () => {
    render(<PotongForm gajianId="g1" karyawanList={[]} onSave={vi.fn()} onClose={vi.fn()} />);
    fireEvent.change(screen.getByTestId("karyawan-select"), { target: { value: "k1" } });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockToast.success).toHaveBeenCalledWith("Entri Potong disimpan."));
  });

  it("shows error toast on save failure", async () => {
    mockSavePotong.mockRejectedValueOnce(new Error("fail"));
    render(<PotongForm gajianId="g1" karyawanList={[]} onSave={vi.fn()} onClose={vi.fn()} />);
    fireEvent.change(screen.getByTestId("karyawan-select"), { target: { value: "k1" } });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Data gaji belum tersimpan. fail"),
    );
  });

  it("keeps the window open for the next person with Simpan & Lanjut", async () => {
    const onSave = vi.fn();
    const onSaveNext = vi.fn();
    render(
      <PotongForm
        gajianId="g1"
        karyawanList={[]}
        onSave={onSave}
        onSaveNext={onSaveNext}
        onClose={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByTestId("karyawan-select"), { target: { value: "k1" } });
    fireEvent.click(screen.getByText("Simpan & Lanjut"));
    await waitFor(() => expect(onSaveNext).toHaveBeenCalled());
    expect(onSave).not.toHaveBeenCalled();
  });

  it("hides Simpan & Lanjut when editing", () => {
    render(
      <PotongForm
        gajianId="g1"
        initial={{ id: "p1", karyawan_id: "k1" } as never}
        karyawanList={[]}
        onSave={vi.fn()}
        onSaveNext={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.queryByText("Simpan & Lanjut")).toBeNull();
    expect(screen.getByText("Batal")).toBeInTheDocument();
  });
});
