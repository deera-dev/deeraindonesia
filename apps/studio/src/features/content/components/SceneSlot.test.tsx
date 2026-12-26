import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
const mockConfirm = vi.hoisted(() => vi.fn());
const mockResult = vi.hoisted(() => ({ value: { result: null, error: null } }));

vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/components/ui/ConfirmDialog", () => ({
  confirmDialog: (...args) => mockConfirm(...args),
}));
vi.mock("../../freeform", () => ({
  COST_PER_IMAGE: 2685,
  formatRp: (v) => `Rp ${v}`,
  useFreeformResult: (id) => (id ? mockResult.value : { result: null, error: null }),
}));

import { SceneSlot } from "./SceneSlot";

function renderSlot(props = {}) {
  const onChange = vi.fn();
  const onUse = vi.fn();
  const onStart = vi.fn(async () => "m1");
  render(
    <SceneSlot
      id="scene-0"
      label="Arahan suasana foto 1"
      previewUrl="https://img/a.jpg"
      draft={{ label: "Bersiap", scene: "morning light" }}
      confirmTitle="Buat foto marketing?"
      onChange={onChange}
      onStart={onStart}
      onUse={onUse}
      {...props}
    />,
  );
  return { onChange, onUse, onStart };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockResult.value = { result: null, error: null };
});

describe("SceneSlot", () => {
  it("needs a scene before generating and shows a blank preview without a photo", () => {
    renderSlot({ draft: undefined, previewUrl: null });
    expect(screen.getByRole("button", { name: "Buat Foto" })).toBeDisabled();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("can be turned off from outside", () => {
    renderSlot({ disabled: true });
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
    const { onStart } = renderSlot();
    fireEvent.click(screen.getByRole("button", { name: "Buat Foto" }));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0][0]).toMatchObject({ title: "Buat foto marketing?" });
    expect(mockConfirm.mock.calls[0][0].description).toContain("Rp 2685");
    expect(onStart).not.toHaveBeenCalled();
  });

  it("starts the photo and shows progress", async () => {
    mockConfirm.mockResolvedValue(true);
    const { onStart } = renderSlot();
    fireEvent.click(screen.getByRole("button", { name: "Buat Foto" }));
    await waitFor(() => expect(onStart).toHaveBeenCalledWith("morning light"));
    expect(await screen.findByText(/Sedang dibuat/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buat Foto" })).toBeDisabled();
  });

  it("offers the finished photo", async () => {
    mockConfirm.mockResolvedValue(true);
    mockResult.value = {
      result: { id: "m1", status: "completed", output_image_url: "https://img/m.png" },
      error: null,
    } as never;
    const { onUse } = renderSlot();
    fireEvent.click(screen.getByRole("button", { name: "Buat Foto" }));
    fireEvent.click(await screen.findByRole("button", { name: "Pakai Foto Ini" }));
    expect(onUse).toHaveBeenCalledWith("https://img/m.png");
    expect(screen.getByRole("button", { name: "Buat Ulang" })).toBeEnabled();
    expect(screen.getByAltText("Arahan suasana foto 1")).toHaveAttribute(
      "src",
      "https://img/m.png",
    );
  });

  it("shows why a photo failed", async () => {
    mockConfirm.mockResolvedValue(true);
    mockResult.value = {
      result: { id: "m1", status: "failed", output_image_url: null, error_message: "Saldo habis." },
      error: null,
    } as never;
    renderSlot();
    fireEvent.click(screen.getByRole("button", { name: "Buat Foto" }));
    expect(await screen.findByText("Foto gagal dibuat. Saldo habis.")).toBeInTheDocument();
  });

  it("shows the start error", async () => {
    mockConfirm.mockResolvedValue(true);
    renderSlot({
      onStart: vi.fn(async () => {
        throw new Error("Foto marketing gagal dimulai. Coba lagi.");
      }),
    });
    fireEvent.click(screen.getByRole("button", { name: "Buat Foto" }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Foto marketing gagal dimulai. Coba lagi."),
    );
  });
});
