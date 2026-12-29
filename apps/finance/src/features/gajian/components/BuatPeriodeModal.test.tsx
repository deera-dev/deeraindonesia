import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/lib/format", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../shared/lib/format")>()),
  getSabtu: vi.fn(() => "2026-07-04"),
  inputCls: "",
  labelCls: "",
}));
const mockCreate = vi.fn().mockResolvedValue("new-id-123");
vi.mock("../hooks", () => ({
  useCreateGajianPeriode: vi.fn(() => mockCreate),
}));

import BuatPeriodeModal from "./BuatPeriodeModal";

beforeEach(() => {
  vi.clearAllMocks();
  mockCreate.mockResolvedValue("new-id-123");
});

describe("BuatPeriodeModal", () => {
  it("renders Periode Baru title", () => {
    render(<BuatPeriodeModal onClose={vi.fn()} onSave={vi.fn()} />);
    expect(screen.getByText("Periode Baru")).toBeInTheDocument();
  });

  it("pre-fills today Saturday as tanggal", () => {
    render(<BuatPeriodeModal onClose={vi.fn()} onSave={vi.fn()} />);
    expect((document.querySelector('input[type="date"]') as HTMLInputElement).value).toBe(
      "2026-07-04",
    );
  });

  it("calls createGajianPeriode and onSave(id) on submit", async () => {
    const onSave = vi.fn();
    render(<BuatPeriodeModal onClose={vi.fn()} onSave={onSave} />);
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockCreate).toHaveBeenCalledWith("2026-07-04"));
    expect(onSave).toHaveBeenCalledWith("new-id-123");
  });

  it("shows toast error when create throws", async () => {
    mockCreate.mockRejectedValueOnce(new Error("Duplicate periode"));
    render(<BuatPeriodeModal onClose={vi.fn()} onSave={vi.fn()} />);
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Periode belum dibuat. Duplicate periode"),
    );
  });

  it("calls onClose when Batal clicked", () => {
    const onClose = vi.fn();
    render(<BuatPeriodeModal onClose={onClose} onSave={vi.fn()} />);
    fireEvent.click(screen.getByText("Batal"));
    expect(onClose).toHaveBeenCalled();
  });

  it("calls onClose when backdrop clicked", () => {
    const onClose = vi.fn();
    render(<BuatPeriodeModal onClose={onClose} onSave={vi.fn()} />);
    fireEvent.click(document.querySelector(".aurum-modal-scrim") as never);
    expect(onClose).toHaveBeenCalled();
  });

  it("calls onClose when × clicked", () => {
    const onClose = vi.fn();
    render(<BuatPeriodeModal onClose={onClose} onSave={vi.fn()} />);
    fireEvent.click(screen.getByLabelText("Tutup"));
    expect(onClose).toHaveBeenCalled();
  });
});

describe("BuatPeriodeModal — Aurum buttons", () => {
  it("links the footer Buat button to the form and shows a busy state", async () => {
    let finish;
    mockCreate.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = () => resolve("new-id-123");
      }),
    );
    const onSave = vi.fn();
    render(<BuatPeriodeModal onClose={vi.fn()} onSave={onSave} />);
    expect(screen.getByText("Buat").closest("button")!.getAttribute("form")).toBe(
      "buat-periode-form",
    );
    fireEvent.submit(document.querySelector("form#buat-periode-form") as never);
    const busy = await screen.findByText("Membuat...");
    expect(busy.closest("button")).toBeDisabled();
    expect(screen.getByText("Batal").closest("button")).toBeDisabled();
    finish();
    await waitFor(() => expect(onSave).toHaveBeenCalledWith("new-id-123"));
  });
});
