import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockReplace = vi.fn();
const mockPin = vi.fn();
const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../hooks", () => ({
  useBrandPin: () => mockPin(),
  useReplaceBrandPin: () => ({ replacePin: mockReplace, uploading: false }),
}));

import { BrandPinPanel } from "./BrandPinPanel";

beforeEach(() => {
  vi.clearAllMocks();
  mockPin.mockReturnValue({ url: null, loading: false, error: null });
});

describe("BrandPinPanel", () => {
  it("says when there is no pin yet", () => {
    render(<BrandPinPanel />);
    expect(screen.getByText("Belum ada foto pin")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Upload Foto Pin/ })).toBeInTheDocument();
  });

  it("shows the current pin", () => {
    mockPin.mockReturnValue({ url: "https://res/pin.jpg", loading: false, error: null });
    render(<BrandPinPanel />);
    expect(screen.getByAltText("Pin brand")).toHaveAttribute("src", "https://res/pin.jpg");
    expect(screen.getByRole("button", { name: /Ganti Foto Pin/ })).toBeInTheDocument();
  });

  it("replaces the pin with the picked photo", async () => {
    mockReplace.mockResolvedValueOnce({ url: "https://res/pin-v2.jpg" });
    render(<BrandPinPanel />);
    const file = new File(["x"], "pin.jpg", { type: "image/jpeg" });
    fireEvent.change(screen.getByLabelText("Pilih foto pin"), { target: { files: [file] } });
    await waitFor(() => expect(mockToast.success).toHaveBeenCalled());
    expect(mockReplace).toHaveBeenCalledWith(file);
  });

  it("shows the upload error", async () => {
    mockReplace.mockRejectedValueOnce(new Error("Upload foto pin gagal. Coba lagi."));
    render(<BrandPinPanel />);
    const file = new File(["x"], "pin.jpg", { type: "image/jpeg" });
    fireEvent.change(screen.getByLabelText("Pilih foto pin"), { target: { files: [file] } });
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Upload foto pin gagal. Coba lagi."),
    );
  });
});
