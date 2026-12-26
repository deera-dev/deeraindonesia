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
const mockSaveCmt = vi.fn().mockResolvedValue(undefined);
vi.mock("../hooks", () => ({
  useSaveCmt: vi.fn(() => mockSaveCmt),
  useCmtVendorList: vi.fn(() => ({ vendorList: ["CMT BUDI", "CMT SARI"], loading: false })),
}));

import CmtForm from "./CmtForm";

beforeEach(() => {
  vi.clearAllMocks();
  mockSaveCmt.mockResolvedValue(undefined);
});

describe("CmtForm — pilihan vendor dari Admin", () => {
  it("offers the saved vendor names and still allows typing a new one", () => {
    render(<CmtForm gajianId="g1" onSave={vi.fn()} onClose={vi.fn()} />);
    const input = screen.getByLabelText("Nama Vendor");
    expect(input).toHaveAttribute("list", "cmt-vendor-list");
    const options = [...document.querySelectorAll("#cmt-vendor-list option")].map(
      (o) => (o as HTMLInputElement).value,
    );
    expect(options).toEqual(["CMT BUDI", "CMT SARI"]);
    fireEvent.change(input, { target: { value: "VENDOR BARU" } });
    expect(input).toHaveValue("VENDOR BARU");
  });
});

describe("CmtForm", () => {
  it("renders Tambah CMT title", () => {
    render(<CmtForm gajianId="g1" onSave={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText("Tambah CMT")).toBeInTheDocument();
  });

  it("renders Edit CMT title when initial provided", () => {
    render(
      <CmtForm gajianId="g1" initial={{ id: "c1" } as never} onSave={vi.fn()} onClose={vi.fn()} />,
    );
    expect(screen.getByText("Edit CMT")).toBeInTheDocument();
  });

  it("calls saveCmt on form submit", async () => {
    const onSave = vi.fn();
    render(<CmtForm gajianId="g1" onSave={onSave} onClose={vi.fn()} />);
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSaveCmt).toHaveBeenCalled());
    expect(onSave).toHaveBeenCalled();
  });

  it("shows success toast after save", async () => {
    render(<CmtForm gajianId="g1" onSave={vi.fn()} onClose={vi.fn()} />);
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockToast.success).toHaveBeenCalledWith("Entri CMT disimpan."));
  });

  it("shows error toast when save throws", async () => {
    mockSaveCmt.mockRejectedValueOnce(new Error("DB error"));
    render(<CmtForm gajianId="g1" onSave={vi.fn()} onClose={vi.fn()} />);
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Data gaji belum tersimpan. DB error"),
    );
  });

  it("calls onClose when × clicked", () => {
    const onClose = vi.fn();
    render(<CmtForm gajianId="g1" onSave={vi.fn()} onClose={onClose} />);
    fireEvent.click(screen.getByLabelText("Tutup"));
    expect(onClose).toHaveBeenCalled();
  });

  it("calls onClose when Batal clicked", () => {
    const onClose = vi.fn();
    render(<CmtForm gajianId="g1" onSave={vi.fn()} onClose={onClose} />);
    fireEvent.click(screen.getByText("Batal"));
    expect(onClose).toHaveBeenCalled();
  });
});
