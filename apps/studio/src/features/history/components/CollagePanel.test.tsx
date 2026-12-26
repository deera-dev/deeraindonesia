import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockCreate = vi.fn();
const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return { ...utils, useCreateCollage: () => ({ createCollage: mockCreate, creating: false }) };
});

import { CollagePanel } from "./CollagePanel";

const gen = (id, image_role, over = {}) => ({
  id,
  image_role,
  status: "completed",
  output_image_url: `https://img/${id}.jpg`,
  output_thumb_url: null,
  variant_warna: null,
  ...over,
});

const set = {
  id: "s1",
  product_kode: "D-07-OSK",
  ai_generations: [
    gen("g1", "utama"),
    gen("g2", "angle"),
    gen("g3", "seri", { status: "failed", output_image_url: null }),
  ],
};

beforeEach(() => vi.clearAllMocks());

describe("CollagePanel", () => {
  it("lists only finished photos and needs two picks", () => {
    render(<CollagePanel set={set as never} productPhotos={[]} onClose={vi.fn()} />);
    expect(screen.getAllByRole("button", { name: /^Pilih / })).toHaveLength(2);
    const submit = screen.getByRole("button", { name: "Buat Kolase" });
    expect(submit).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Pilih Utama" }));
    expect(screen.getByText("Kiri")).toBeInTheDocument();
    expect(submit).toBeDisabled();
  });

  it("creates the collage with the kode and size", async () => {
    mockCreate.mockResolvedValueOnce({ generationId: "k1", imageUrl: "https://img/k1.png" });
    const onClose = vi.fn();
    render(<CollagePanel set={set as never} productPhotos={[]} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Pilih Angle (Belakang)" }));
    fireEvent.click(screen.getByRole("button", { name: "Pilih Utama" }));
    fireEvent.change(screen.getByLabelText("Ukuran"), { target: { value: " Gamis " } });
    fireEvent.click(screen.getByRole("button", { name: "Buat Kolase" }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(mockCreate).toHaveBeenCalledWith({
      setId: "s1",
      left: { generationId: "g2" },
      right: { generationId: "g1" },
      kode: "D-07-OSK",
      size: "Gamis",
      showInfo: true,
    });
    expect(mockToast.success).toHaveBeenCalled();
  });

  it("can mix a product photo with a generated photo", async () => {
    mockCreate.mockResolvedValueOnce({ generationId: "k2", imageUrl: "https://img/k2.png" });
    const photos = [
      { url: "https://res/p.jpg", thumb: "https://res/p-t.jpg", label: "Foto Utama" },
    ];
    render(<CollagePanel set={set as never} productPhotos={photos} onClose={vi.fn()} />);
    expect(screen.getByText("Foto di produk")).toBeInTheDocument();
    expect(screen.getByText("Hasil generate")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Pilih Foto Utama" }));
    fireEvent.click(screen.getByRole("button", { name: "Pilih Utama" }));
    fireEvent.click(screen.getByRole("button", { name: "Buat Kolase" }));
    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    expect(mockCreate.mock.calls[0][0]).toMatchObject({
      left: { imageUrl: "https://res/p.jpg" },
      right: { generationId: "g1" },
    });
  });

  it("hides the info fields when the info bar is off", () => {
    render(<CollagePanel set={set as never} productPhotos={[]} onClose={vi.fn()} />);
    fireEvent.click(screen.getByLabelText("Tampilkan kode dan ukuran di bawah kolase"));
    expect(screen.queryByLabelText("Kode")).not.toBeInTheDocument();
  });

  it("shows the server error", async () => {
    mockCreate.mockRejectedValueOnce(new Error("Kolase gagal disimpan. Coba lagi."));
    render(<CollagePanel set={set as never} productPhotos={[]} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Pilih Utama" }));
    fireEvent.click(screen.getByRole("button", { name: "Pilih Angle (Belakang)" }));
    fireEvent.click(screen.getByRole("button", { name: "Buat Kolase" }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Kolase gagal disimpan. Coba lagi."),
    );
  });
});
