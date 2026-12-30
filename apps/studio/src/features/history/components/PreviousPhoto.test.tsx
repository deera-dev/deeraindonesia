import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRestore = vi.fn();
vi.mock("../hooks", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useDeleteGeneration: () => ({ deleteGeneration: vi.fn(), deletingId: null }),
  useRestorePhoto: () => ({ restore: mockRestore, restoring: false }),
}));
const mockConfirm = vi.fn();
vi.mock("../../../shared/components/ui/ConfirmDialog", () => ({
  confirmDialog: (...args: unknown[]) => mockConfirm(...args),
}));
const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));

import type { GenerationSet } from "../hooks";
import { withPrevious } from "../utils";
import { SetPhotos } from "./SetPhotos";

const previous = { generationId: "g1", imageUrl: "https://img/before.jpg", thumbUrl: null };
const set = (over = {}) =>
  ({
    id: "s1",
    product_kode: "D-01",
    status: "completed",
    published_at: null,
    ai_generations: ["g1", "g2"].map((id, i) => ({
      id,
      image_role: i ? "angle" : "utama",
      status: "completed",
      output_image_url: `https://img/${id}.jpg`,
      output_thumb_url: null,
      error_message: null,
      variant_warna: null,
      video_status: null,
      video_url: null,
      created_at: "2026-01-01T00:00:00Z",
    })),
    ...over,
  }) as unknown as GenerationSet;

function openPhoto(name: string, over = {}) {
  const shown = withPrevious(set(over), [previous]);
  render(<SetPhotos set={shown} gens={shown.ai_generations} />);
  fireEvent.click(screen.getAllByRole("button", { name: new RegExp(name) })[0] as HTMLElement);
}
const button = (name: string) => screen.queryByRole("button", { name });

beforeEach(() => vi.clearAllMocks());

describe("bringing back the earlier picture", () => {
  it("shows no button on a photo without one", () => {
    openPhoto("Belakang");
    expect(button("Unduh")).toBeInTheDocument();
    expect(button("Lihat versi sebelumnya")).toBeNull();
  });

  it("shows no button while the set is running", () => {
    expect(
      withPrevious(set({ status: "processing" }), [previous]).ai_generations[0],
    ).not.toHaveProperty("previous");
  });

  it("shows the earlier picture and swaps it after asking", async () => {
    mockConfirm.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    openPhoto("Utama");
    fireEvent.click(button("Lihat versi sebelumnya") as HTMLElement);
    expect(screen.getByAltText("Versi sebelumnya Utama")).toHaveAttribute(
      "src",
      expect.stringContaining("before.jpg"),
    );
    fireEvent.click(button("Balikin foto sebelumnya") as HTMLElement);
    await waitFor(() => expect(mockConfirm).toHaveBeenCalledTimes(1));
    expect(mockRestore).not.toHaveBeenCalled();
    fireEvent.click(button("Balikin foto sebelumnya") as HTMLElement);
    await waitFor(() => expect(mockRestore).toHaveBeenCalledWith("g1"));
    await waitFor(() => expect(button("Lihat versi sebelumnya")).toBeInTheDocument());
    expect(mockToast.success).toHaveBeenCalledWith("Foto dibalikin.");
  });

  it("says the catalog waits for Pasang Ulang and keeps the panel open on an error", async () => {
    mockConfirm.mockResolvedValue(true);
    mockRestore.mockRejectedValueOnce(new Error("Set ini masih diproses."));
    openPhoto("Utama", { published_at: "2026-01-02T00:00:00Z" });
    fireEvent.click(button("Lihat versi sebelumnya") as HTMLElement);
    fireEvent.click(button("Balikin foto sebelumnya") as HTMLElement);
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Set ini masih diproses."));
    expect(mockConfirm.mock.calls[0]?.[0].description).toContain("Pasang Ulang");
    expect(button("Balikin foto sebelumnya")).toBeInTheDocument();
  });
});
