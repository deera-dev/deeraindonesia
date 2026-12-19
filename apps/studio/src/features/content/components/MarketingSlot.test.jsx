import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
const mockConfirm = vi.hoisted(() => vi.fn());
const mockStart = vi.hoisted(() => vi.fn());
const mockResult = vi.hoisted(() => ({ value: { result: null, error: null } }));

vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/components/ui/ConfirmDialog", () => ({
  confirmDialog: (...args) => mockConfirm(...args),
}));
vi.mock("../../freeform", () => ({
  COST_PER_IMAGE: 2685,
  formatRp: (v) => `Rp ${v}`,
  useStartMarketingPhoto: () => ({ startMarketing: mockStart, startingMarketing: false }),
  useFreeformResult: (id) => (id ? mockResult.value : { result: null, error: null }),
}));

import { MarketingSlot } from "./MarketingSlot";

function renderSlot(props = {}) {
  const onChange = vi.fn();
  const onUse = vi.fn();
  render(
    <MarketingSlot
      index={0}
      sourceUrl="https://img/a.jpg"
      draft={{ label: "Bersiap", scene: "morning light" }}
      onChange={onChange}
      onUse={onUse}
      {...props}
    />,
  );
  return { onChange, onUse };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockResult.value = { result: null, error: null };
});

describe("MarketingSlot", () => {
  it("needs a scene before generating", () => {
    renderSlot({ draft: undefined });
    expect(screen.getByRole("button", { name: "Buat Foto" })).toBeDisabled();
  });

  it("shows the label and passes edits up", () => {
    const { onChange } = renderSlot();
    expect(screen.getByLabelText("Arahan suasana foto 1 · Bersiap")).toHaveValue("morning light");
    fireEvent.change(screen.getByLabelText(/Arahan suasana foto 1/), {
      target: { value: "garden" },
    });
    expect(onChange).toHaveBeenCalledWith("garden");
  });

  it("asks about the cost and does nothing when cancelled", async () => {
    mockConfirm.mockResolvedValueOnce(false);
    renderSlot();
    fireEvent.click(screen.getByRole("button", { name: "Buat Foto" }));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0][0].description).toContain("Rp 2685");
    expect(mockStart).not.toHaveBeenCalled();
  });

  it("starts the photo, shows progress, then lets the user use it", async () => {
    mockConfirm.mockResolvedValue(true);
    mockStart.mockResolvedValueOnce("m1");
    mockResult.value = { result: null, error: null };
    renderSlot();
    fireEvent.click(screen.getByRole("button", { name: "Buat Foto" }));
    await waitFor(() =>
      expect(mockStart).toHaveBeenCalledWith({
        sourceImageUrl: "https://img/a.jpg",
        sceneDescription: "morning light",
      }),
    );
    expect(await screen.findByText(/Sedang dibuat/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buat Foto" })).toBeDisabled();
  });

  it("offers the finished photo", async () => {
    mockConfirm.mockResolvedValue(true);
    mockStart.mockResolvedValueOnce("m1");
    mockResult.value = {
      result: { id: "m1", status: "completed", output_image_url: "https://img/m.png" },
      error: null,
    };
    const { onUse } = renderSlot();
    fireEvent.click(screen.getByRole("button", { name: "Buat Foto" }));
    fireEvent.click(await screen.findByRole("button", { name: "Pakai Foto Ini" }));
    expect(onUse).toHaveBeenCalledWith("https://img/m.png");
    expect(screen.getByRole("button", { name: "Buat Ulang" })).toBeEnabled();
    expect(screen.getByAltText("Foto 1")).toHaveAttribute("src", "https://img/m.png");
  });

  it("shows why a photo failed", async () => {
    mockConfirm.mockResolvedValue(true);
    mockStart.mockResolvedValueOnce("m1");
    mockResult.value = {
      result: { id: "m1", status: "failed", output_image_url: null, error_message: "Saldo habis." },
      error: null,
    };
    renderSlot();
    fireEvent.click(screen.getByRole("button", { name: "Buat Foto" }));
    expect(await screen.findByText("Foto gagal dibuat. Saldo habis.")).toBeInTheDocument();
  });

  it("shows the start error", async () => {
    mockConfirm.mockResolvedValue(true);
    mockStart.mockRejectedValueOnce(new Error("Foto marketing gagal dimulai. Coba lagi."));
    renderSlot();
    fireEvent.click(screen.getByRole("button", { name: "Buat Foto" }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Foto marketing gagal dimulai. Coba lagi."),
    );
  });
});
