import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockDelete = vi.fn();
vi.mock("../hooks", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useDeleteGeneration: () => ({ deleteGeneration: mockDelete, deletingId: null }),
  useRestorePhoto: () => ({ restore: vi.fn(), restoring: false }),
}));
const mockConfirm = vi.fn();
vi.mock("../../../shared/components/ui/ConfirmDialog", () => ({
  confirmDialog: (...args) => mockConfirm(...args),
}));
const mockDownload = vi.fn();
vi.mock("../../../shared/lib/download", () => ({
  downloadImage: (...args) => mockDownload(...args),
}));
vi.mock("./RegeneratePanel", () => ({
  RegeneratePanel: ({ gen, onClose }) => (
    <button type="button" onClick={onClose}>
      batal perbaikan {gen.id}
    </button>
  ),
}));

import { SetPhotos } from "./SetPhotos";

const gen = (over = {}) => ({
  id: "g1",
  image_role: "utama",
  status: "completed",
  output_image_url: "https://img/g1.jpg",
  output_thumb_url: null,
  error_message: null,
  variant_warna: null,
  video_status: null,
  video_url: null,
  created_at: "2026-01-01T00:00:00Z",
  ...over,
});
const set = (over = {}) => ({ id: "s1", product_kode: "D-01", status: "completed", ...over });
const show = (gens: unknown[], over = {}) =>
  render(<SetPhotos set={set(over) as never} gens={gens as never} />);
const button = (name: string) => screen.queryByRole("button", { name });

beforeEach(() => vi.clearAllMocks());

describe("SetPhotos buttons under a photo", () => {
  it("opens Generate Ulang straight from the photo and comes back to the photos on Batal", () => {
    show([gen()]);
    expect(button("Generate Ulang Utama")).toHaveTextContent("Generate Ulang");
    fireEvent.click(button("Generate Ulang Utama") as HTMLElement);
    expect(screen.getByRole("dialog", { name: "Utama" })).toBeInTheDocument();
    fireEvent.click(screen.getByText("batal perbaikan g1"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(mockConfirm).not.toHaveBeenCalled();
  });

  it("opens the earlier picture straight from the photo, only where there is one", () => {
    const previous = { generationId: "g1", imageUrl: "https://img/before.jpg", thumbUrl: null };
    show([gen({ previous }), gen({ id: "g2", image_role: "angle" })]);
    expect(button("Versi Sebelumnya Belakang")).toBeNull();
    fireEvent.click(button("Versi Sebelumnya Utama") as HTMLElement);
    expect(screen.getByAltText("Versi sebelumnya Utama")).toBeInTheDocument();
    const panel = screen.getByRole("region", { name: "Versi sebelumnya Utama" });
    fireEvent.click(within(panel).getByRole("button", { name: "Tutup" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("downloads and deletes the photo it stands under, after asking", async () => {
    mockConfirm.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    show([gen(), gen({ id: "g2", image_role: "angle", output_image_url: "https://img/g2.jpg" })]);
    fireEvent.click(button("Unduh Belakang") as HTMLElement);
    expect(mockDownload).toHaveBeenCalledWith("https://img/g2.jpg", "d-01-angle.jpg");
    fireEvent.click(button("Hapus Belakang") as HTMLElement);
    await waitFor(() => expect(mockConfirm).toHaveBeenCalledTimes(1));
    expect(mockDelete).not.toHaveBeenCalled();
    fireEvent.click(button("Hapus Belakang") as HTMLElement);
    await waitFor(() => expect(mockDelete).toHaveBeenCalledWith("g2"));
  });

  it("offers only what is possible for each photo", () => {
    show([
      gen(),
      gen({ id: "g2", image_role: "kolase_pilihan" }),
      gen({ id: "g3", image_role: "angle", status: "failed", output_image_url: null }),
    ]);
    expect(button("Hapus Utama")).toBeNull();
    expect(button("Generate Ulang Kolase Pilihan")).toBeNull();
    expect(button("Unduh Belakang")).toBeNull();
    expect(button("Generate Ulang Belakang")).toBeInTheDocument();
    expect(button("Hapus Belakang")).toBeInTheDocument();
  });

  it("offers no paid or lasting step while the set is still running", () => {
    show([gen()], { status: "processing" });
    expect(button("Generate Ulang Utama")).toBeNull();
    expect(button("Unduh Utama")).toBeInTheDocument();
  });

  it("opens the video of a photo that has one", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    show([gen({ video_status: "completed", video_url: "https://img/v.mp4" })]);
    fireEvent.click(button("Buka Video Utama") as HTMLElement);
    expect(open).toHaveBeenCalledWith("https://img/v.mp4", "_blank", "noopener,noreferrer");
    open.mockRestore();
  });
});
