import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockStart = vi.fn();
const mockConfirm = vi.fn();
const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
let hasBackPose = true;

vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/components/ui/ConfirmDialog", () => ({
  confirmDialog: (...args) => mockConfirm(...args),
}));
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return {
    ...utils,
    useHasBackPose: () => hasBackPose,
    useStartGenerate: () => ({ start: mockStart, starting: false }),
  };
});

import { initialForm } from "../utils";
import { SummarySection } from "./SummarySection";

function readyForm() {
  const f = initialForm();
  return {
    ...f,
    modelId: "m",
    poseId: "p",
    productKode: "D-01",
    productImages: { ...f.productImages, front: "f" },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  hasBackPose = true;
});

describe("SummarySection", () => {
  it("shows the estimate and disables the button when steps are missing", () => {
    render(<SummarySection api={{ form: initialForm() } as never} onStarted={vi.fn()} />);
    expect(screen.getByText("2 foto")).toBeInTheDocument();
    expect(screen.getByText("• Pilih model.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Generate" })).toBeDisabled();
  });

  it("starts after confirmation", async () => {
    mockConfirm.mockResolvedValue(true);
    mockStart.mockResolvedValue({ generationSetId: "s1" });
    const onStarted = vi.fn();
    render(<SummarySection api={{ form: readyForm() } as never} onStarted={onStarted} />);
    fireEvent.click(screen.getByRole("button", { name: "Generate" }));
    await waitFor(() => expect(onStarted).toHaveBeenCalledWith("s1"));
    expect(mockConfirm.mock.calls[0][0].description).toContain("Rp 5.370");
    expect(mockStart.mock.calls[0][0].productKode).toBe("D-01");
    expect(mockToast.success).toHaveBeenCalled();
  });

  it("does nothing when cancelled", async () => {
    mockConfirm.mockResolvedValue(false);
    render(<SummarySection api={{ form: readyForm() } as never} onStarted={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Generate" }));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockStart).not.toHaveBeenCalled();
  });

  it("shows the error message", async () => {
    mockConfirm.mockResolvedValue(true);
    mockStart.mockRejectedValue(new Error("Model ini belum punya Pose Belakang."));
    render(<SummarySection api={{ form: readyForm() } as never} onStarted={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Generate" }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Model ini belum punya Pose Belakang."),
    );
  });
});
