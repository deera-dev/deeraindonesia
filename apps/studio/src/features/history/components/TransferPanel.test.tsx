import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockTransfer = vi.fn();
const mockConfirm = vi.fn();
const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/components/ui/ConfirmDialog", () => ({
  confirmDialog: (...args) => mockConfirm(...args),
}));
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return {
    ...utils,
    useTransferTargets: (search: string) => ({
      targets: search ? [{ kode: "D-02" }] : [],
      searching: false,
      error: null,
    }),
    useTransferSet: () => ({ transfer: mockTransfer, transferring: false }),
  };
});

import { TransferPanel } from "./TransferPanel";

const set = { id: "s1", product_kode: "D-01", published_at: null };

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

function search() {
  const onClose = vi.fn();
  render(<TransferPanel set={set as never} onClose={onClose} />);
  fireEvent.change(screen.getByLabelText("Cari kode atau bahan produk tujuan"), {
    target: { value: "D-02" },
  });
  act(() => vi.advanceTimersByTime(250));
  return onClose;
}

describe("TransferPanel", () => {
  it("moves the set after a yes and closes", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockTransfer.mockResolvedValueOnce({ newKode: "D-02", republished: false });
    const onClose = search();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "D-02" }));
    });
    expect(mockTransfer).toHaveBeenCalledWith({ generationSetId: "s1", newKode: "D-02" });
    expect(onClose).toHaveBeenCalled();
  });

  it("moves nothing without a yes", async () => {
    mockConfirm.mockResolvedValueOnce(false);
    const onClose = search();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "D-02" }));
    });
    expect(mockTransfer).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });
});
