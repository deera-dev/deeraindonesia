import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockStart = vi.fn();
const mockReset = vi.fn();
const mockMotion = vi.fn();
const mockConfirm = vi.fn();
const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
let videoState = { status: "idle" };

vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/components/ui/ConfirmDialog", () => ({
  confirmDialog: (...args) => mockConfirm(...args),
}));
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return {
    ...utils,
    useSuggestVideoMotion: () => ({ suggestMotion: mockMotion, suggestingMotion: false }),
    useVideoGeneration: () => ({
      state: videoState,
      start: mockStart,
      starting: false,
      reset: mockReset,
    }),
  };
});

import { VideoPanel } from "./VideoPanel";

const photos = ["https://a.jpg", "https://b.jpg"];

beforeEach(() => {
  vi.clearAllMocks();
  videoState = { status: "idle" };
});

describe("VideoPanel", () => {
  it("needs a motion prompt and shows the cost", () => {
    render(<VideoPanel productKode="D-01" notes="Lebaran" photos={photos} onVideo={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Buat Video" })).toBeDisabled();
    expect(screen.getByText(/Rp 20\.050/)).toBeInTheDocument();
  });

  it("asks AI for the motion only on a press, and keeps the typed one when that fails", async () => {
    render(<VideoPanel productKode="D-01" notes="Lebaran" photos={photos} onVideo={vi.fn()} />);
    const field = screen.getByLabelText("Gerakan video");
    const button = screen.getByRole("button", { name: "Saran Gerakan dari AI" });
    expect(screen.getByText(/Kira-kira Rp 100 sekali tap/)).toBeInTheDocument();
    expect(mockMotion).not.toHaveBeenCalled();
    mockMotion.mockResolvedValueOnce({ motionPrompt: "Fabric sways gently." });
    fireEvent.click(button);
    await waitFor(() => expect(field).toHaveValue("Fabric sways gently."));
    expect(mockMotion).toHaveBeenCalledWith({
      productKode: "D-01",
      durationSeconds: 5,
      extraNotes: "Lebaran",
    });
    expect(mockStart).not.toHaveBeenCalled();
    mockMotion.mockRejectedValueOnce(new Error("Saran gerakan gagal dibuat."));
    fireEvent.click(button);
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Saran gerakan gagal dibuat."),
    );
    expect(field).toHaveValue("Fabric sways gently.");
  });

  it("asks with the cost, then starts the clips", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    render(<VideoPanel productKode="D-01" notes="Lebaran" photos={photos} onVideo={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Gerakan video"), { target: { value: " jalan " } });
    fireEvent.change(screen.getByLabelText("Durasi tiap klip"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Buat Video" }));
    await waitFor(() => expect(mockStart).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0][0].description).toContain("Rp 12.030");
    expect(mockStart).toHaveBeenCalledWith({
      sourceImageUrls: photos,
      prompt: "jalan",
      durationPerClipSeconds: 3,
    });
  });

  it("shows the start error", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockStart.mockRejectedValueOnce(new Error("Kunci fal.ai belum diatur di server."));
    render(<VideoPanel productKode="D-01" notes="Lebaran" photos={photos} onVideo={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Gerakan video"), { target: { value: "jalan" } });
    fireEvent.click(screen.getByRole("button", { name: "Buat Video" }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Kunci fal.ai belum diatur di server."),
    );
  });

  it("shows clip progress and the merge step", () => {
    videoState = {
      status: "processing",
      clipJobs: [{ status: "completed" }, { status: "queued" }],
      mergeRequestId: null,
    } as never;
    const { rerender } = render(
      <VideoPanel productKode="D-01" notes="Lebaran" photos={photos} onVideo={vi.fn()} />,
    );
    expect(screen.getByText(/Membuat klip video 1 dari 2/)).toBeInTheDocument();
    videoState = { ...videoState, mergeRequestId: "m1" } as never;
    rerender(<VideoPanel productKode="D-01" notes="Lebaran" photos={photos} onVideo={vi.fn()} />);
    expect(screen.getByText("Menggabungkan klip jadi 1 video...")).toBeInTheDocument();
  });

  it("hands the finished video up and can start over", () => {
    videoState = { status: "completed", videoUrl: "https://v.mp4", clipJobs: [] } as never;
    const onVideo = vi.fn();
    const { container } = render(
      <VideoPanel productKode="D-01" notes="Lebaran" photos={photos} onVideo={onVideo} />,
    );
    expect(onVideo).toHaveBeenCalledWith("https://v.mp4");
    expect(container.querySelector("video")).toHaveAttribute("src", "https://v.mp4");
    fireEvent.click(screen.getByRole("button", { name: "Buat Ulang Video" }));
    expect(mockReset).toHaveBeenCalled();
  });

  it("shows a failed video", () => {
    videoState = { status: "failed", error: "Klip ditolak." } as never;
    render(<VideoPanel productKode="D-01" notes="Lebaran" photos={photos} onVideo={vi.fn()} />);
    expect(screen.getByText("Klip ditolak.")).toBeInTheDocument();
  });
});
