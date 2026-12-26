import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockStart = vi.fn();
const mockConfirm = vi.fn();
const mockHistory = vi.fn();
const mockResult = vi.fn();
const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "denny@deera.id" } }),
  displayName: () => "DENNY",
  signOut: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }) => <a href={to}>{children}</a>,
  useRouterState: () => "/generate-bebas",
}));
vi.mock("../../../shared/components/ui/ConfirmDialog", () => ({
  confirmDialog: (...args) => mockConfirm(...args),
}));
vi.mock("../../../shared/components/ui/ImageUploadField", () => ({
  ImageUploadField: ({ label, onChange }) => (
    <button type="button" onClick={() => onChange(`https://img/${label}.jpg`)}>
      Upload {label}
    </button>
  ),
}));
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return {
    ...utils,
    useStartFreeform: () => ({ start: mockStart, starting: false }),
    useFreeformHistory: () => mockHistory(),
    useFreeformResult: (id) => mockResult(id),
  };
});

import FreeformPage from "./FreeformPage";

const item = (over = {}) => ({
  id: "f1",
  prompt: "kopi",
  status: "completed",
  output_image_url: "https://img/f1.png",
  output_thumb_url: null,
  error_message: null,
  created_at: "2026-12-19T00:00:00Z",
  ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  mockHistory.mockReturnValue({ items: [], loading: false, error: null });
  mockResult.mockReturnValue({ result: null, error: null });
});

describe("FreeformPage", () => {
  it("needs a prompt before generating", () => {
    render(<FreeformPage />);
    expect(screen.getByRole("button", { name: "Generate" })).toBeDisabled();
    expect(screen.getByText("Belum ada gambar yang pernah dibuat.")).toBeInTheDocument();
  });

  it("asks with the cost, starts, then shows the progress", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockStart.mockResolvedValueOnce("f9");
    mockResult.mockImplementation((id) => ({
      result: id ? { id, status: "processing", output_image_url: null, error_message: null } : null,
      error: null,
    }));
    render(<FreeformPage />);
    fireEvent.change(screen.getByLabelText("Deskripsi gambar"), { target: { value: " kopi " } });
    fireEvent.click(screen.getByText("Upload Referensi 2"));
    fireEvent.change(screen.getByLabelText("Rasio gambar"), { target: { value: "9:16" } });
    fireEvent.click(screen.getByRole("button", { name: "Generate" }));
    await waitFor(() => expect(mockStart).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0][0].description).toContain("Rp 2.685");
    expect(mockStart).toHaveBeenCalledWith({
      prompt: "kopi",
      referenceImageUrls: ["https://img/Referensi 2.jpg"],
      aspectRatio: "9:16",
    });
    await waitFor(() => expect(screen.getByText(/Gambar sedang dibuat/)).toBeInTheDocument());
    expect(screen.getByText("Tunggu gambar yang sedang dibuat selesai dulu.")).toBeInTheDocument();
  });

  it("does nothing when the confirm is cancelled", async () => {
    mockConfirm.mockResolvedValueOnce(false);
    render(<FreeformPage />);
    fireEvent.change(screen.getByLabelText("Deskripsi gambar"), { target: { value: "kopi" } });
    fireEvent.click(screen.getByRole("button", { name: "Generate" }));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockStart).not.toHaveBeenCalled();
  });

  it("shows the start error", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockStart.mockRejectedValueOnce(new Error("Kunci fal.ai belum diatur di server."));
    render(<FreeformPage />);
    fireEvent.change(screen.getByLabelText("Deskripsi gambar"), { target: { value: "kopi" } });
    fireEvent.click(screen.getByRole("button", { name: "Generate" }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Kunci fal.ai belum diatur di server."),
    );
  });

  it("lists finished, failed and running history items", () => {
    mockHistory.mockReturnValue({
      items: [item(), item({ id: "f2", status: "failed", output_image_url: null })],
      loading: false,
      error: null,
    });
    render(<FreeformPage />);
    expect(screen.getByAltText("kopi")).toHaveAttribute("src", "https://img/f1.png");
    expect(screen.getByText("Gagal")).toBeInTheDocument();
  });

  it("resumes checking a generation that is still running", () => {
    mockHistory.mockReturnValue({
      items: [item({ id: "f3", status: "processing", output_image_url: null })],
      loading: false,
      error: null,
    });
    render(<FreeformPage />);
    fireEvent.click(screen.getByRole("button", { name: "Cek progres gambar ini" }));
    expect(mockResult).toHaveBeenLastCalledWith("f3");
  });

  it("shows the history error", () => {
    mockHistory.mockReturnValue({ items: [], loading: false, error: new Error("x") });
    render(<FreeformPage />);
    expect(screen.getByText("Riwayat gagal dimuat. Coba muat ulang halaman.")).toBeInTheDocument();
  });
});
