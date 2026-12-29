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
vi.mock("@deera/shared/lib/mediaUpload", () => ({
  uploadMedia: async (file: File) => ({ url: `https://img/${file.name}` }),
  friendlyMediaErrorMessage: () => "Upload gagal.",
}));
const mockDownload = vi.fn();
vi.mock("../../../shared/lib/download", () => ({
  downloadImage: (...args) => mockDownload(...args),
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
    fireEvent.change(screen.getByLabelText("Foto Referensi 2"), {
      target: { files: [new File(["x"], "ref.jpg", { type: "image/jpeg" })] },
    });
    await screen.findByAltText("Referensi 2");
    fireEvent.click(screen.getByRole("button", { name: "Story/Reel (9:16)" }));
    fireEvent.click(screen.getByRole("button", { name: "Generate" }));
    await waitFor(() => expect(mockStart).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0][0].description).toContain("Rp 2.685");
    expect(mockStart).toHaveBeenCalledWith({
      prompt: "kopi",
      referenceImageUrls: ["https://img/ref.jpg"],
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

  it("opens a finished image inside the app, downloads it and reuses it without generating", () => {
    mockHistory.mockReturnValue({
      items: [item(), item({ id: "f2", status: "failed", output_image_url: null })],
      loading: false,
      error: null,
    });
    render(<FreeformPage />);
    fireEvent.click(screen.getByRole("button", { name: "kopi" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("kopi");
    expect(screen.getByAltText("Generate Bebas")).toHaveAttribute("src", "https://img/f1.png");
    fireEvent.click(screen.getByRole("button", { name: "Unduh" }));
    expect(mockDownload).toHaveBeenCalledWith("https://img/f1.png", "generate-bebas-f1.jpg");
    fireEvent.click(screen.getByRole("button", { name: "Pakai Deskripsi Ini" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByLabelText("Deskripsi gambar")).toHaveValue("kopi");
    expect(mockConfirm).not.toHaveBeenCalled();
    expect(mockStart).not.toHaveBeenCalled();
  });

  it("puts a finished image in the first empty reference box, once", () => {
    mockHistory.mockReturnValue({ items: [item()], loading: false, error: null });
    render(<FreeformPage />);
    for (let i = 0; i < 2; i++) {
      fireEvent.click(screen.getByRole("button", { name: "kopi" }));
      fireEvent.click(screen.getByRole("button", { name: "Aksi lain" }));
      fireEvent.click(screen.getByRole("menuitem", { name: "Jadikan foto referensi" }));
    }
    expect(screen.getByAltText("Referensi 1")).toHaveAttribute("src", "https://img/f1.png");
    expect(screen.queryByAltText("Referensi 2")).toBeNull();
  });

  it("says why an image failed", () => {
    mockHistory.mockReturnValue({
      items: [item({ status: "failed", output_image_url: null, error_message: "Ditolak." })],
      loading: false,
      error: null,
    });
    render(<FreeformPage />);
    fireEvent.click(screen.getByRole("button", { name: /Gagal/ }));
    expect(screen.getByText("Gagal. Ditolak.")).toBeInTheDocument();
  });

  it("resumes checking a generation that is still running", () => {
    mockHistory.mockReturnValue({
      items: [item({ id: "f3", status: "processing", output_image_url: null })],
      loading: false,
      error: null,
    });
    render(<FreeformPage />);
    fireEvent.click(screen.getByRole("button", { name: /Cek progres/ }));
    expect(mockResult).toHaveBeenLastCalledWith("f3");
  });

  it("shows the history error", () => {
    mockHistory.mockReturnValue({ items: [], loading: false, error: new Error("x") });
    render(<FreeformPage />);
    expect(screen.getByText("Riwayat gagal dimuat. Coba muat ulang halaman.")).toBeInTheDocument();
  });
});
