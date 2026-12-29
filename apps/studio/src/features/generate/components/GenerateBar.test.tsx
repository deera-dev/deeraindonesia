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
import { GenerateBar } from "./GenerateBar";

function readyApi() {
  const f = initialForm();
  return {
    form: {
      ...f,
      modelId: "m",
      poseId: "p",
      productKode: "D-01",
      productImages: { ...f.productImages, front: "f" },
    },
    rememberPick: vi.fn(),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  hasBackPose = true;
});

describe("GenerateBar", () => {
  it("lists what is missing in one short line and disables Generate", () => {
    render(<GenerateBar api={{ form: initialForm() } as never} onStarted={vi.fn()} />);
    expect(screen.getByText("Belum: produk +3")).toBeInTheDocument();
    expect(screen.getByText("Mulai dari foto")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Generate" })).toBeDisabled();
  });

  it("counts the photos that are in while something is still missing", () => {
    const api = readyApi();
    api.form = {
      ...api.form,
      poseId: "",
      seriEntries: [
        { warna: "NAVY", image: "n" },
        { warna: "KHAKI", image: null },
      ] as never,
    };
    render(<GenerateBar api={api as never} onStarted={vi.fn()} />);
    expect(screen.getByText("Belum: pose")).toBeInTheDocument();
    expect(screen.getByText("2 foto masuk")).toBeInTheDocument();
  });

  it("shows the photo count and cost when ready", () => {
    render(<GenerateBar api={readyApi() as never} onStarted={vi.fn()} />);
    expect(screen.getByText(/2 foto/)).toBeInTheDocument();
    expect(screen.getByText("Rp 5.370")).toBeInTheDocument();
  });

  it("waits for a running upload", () => {
    render(<GenerateBar api={readyApi() as never} uploading onStarted={vi.fn()} />);
    expect(screen.getByText("Foto masih diupload")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Generate" })).toBeDisabled();
  });

  it("starts after confirmation and remembers the model and pose", async () => {
    mockConfirm.mockResolvedValue(true);
    mockStart.mockResolvedValue({ generationSetId: "s1" });
    const onStarted = vi.fn();
    const api = readyApi();
    render(<GenerateBar api={api as never} onStarted={onStarted} />);
    fireEvent.click(screen.getByRole("button", { name: "Generate" }));
    await waitFor(() => expect(onStarted).toHaveBeenCalledWith("s1"));
    expect(mockConfirm.mock.calls[0][0].description).toContain("Rp 5.370");
    expect(mockStart.mock.calls[0][0].productKode).toBe("D-01");
    expect(api.rememberPick).toHaveBeenCalled();
  });

  it("does nothing when cancelled", async () => {
    mockConfirm.mockResolvedValue(false);
    render(<GenerateBar api={readyApi() as never} onStarted={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Generate" }));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockStart).not.toHaveBeenCalled();
  });

  it("shows the error message", async () => {
    mockConfirm.mockResolvedValue(true);
    mockStart.mockRejectedValue(new Error("Model ini belum punya Pose Belakang."));
    render(<GenerateBar api={readyApi() as never} onStarted={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Generate" }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Model ini belum punya Pose Belakang."),
    );
  });
});
