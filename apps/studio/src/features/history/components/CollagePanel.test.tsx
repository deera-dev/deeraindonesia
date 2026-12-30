import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockCreate = vi.fn();
const mockUpload = vi.hoisted(() => vi.fn());
let sizes = { sizes: "", loading: false, failed: false };
const mockSizes = vi.fn((_kode: string) => sizes);
const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("@deera/shared/lib/mediaUpload", () => ({
  uploadMedia: mockUpload,
  friendlyMediaErrorMessage: () => "Upload gagal. Coba lagi.",
}));
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return {
    ...utils,
    useCreateCollage: () => ({ createCollage: mockCreate, creating: false }),
    useProductSizes: (kode: string) => mockSizes(kode),
  };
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

function openAndPick() {
  const panel = () => <CollagePanel set={set as never} productPhotos={[]} onClose={vi.fn()} />;
  const { rerender } = render(panel());
  fireEvent.click(screen.getByRole("button", { name: "Pilih Belakang" }));
  fireEvent.click(screen.getByRole("button", { name: "Pilih Utama" }));
  return () => rerender(panel());
}

beforeEach(() => {
  vi.clearAllMocks();
  sizes = { sizes: "", loading: false, failed: false };
});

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
    fireEvent.click(screen.getByRole("button", { name: "Pilih Belakang" }));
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

  it("takes a photo uploaded from the phone and picks it right away", async () => {
    mockUpload.mockResolvedValueOnce({ url: "https://res/image/upload/hp.jpg" });
    render(<CollagePanel set={set as never} productPhotos={[]} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Pilih Utama" }));
    fireEvent.change(screen.getByLabelText("Foto dari HP buat kolase"), {
      target: { files: [new File(["x"], "hp.jpg", { type: "image/jpeg" })] },
    });
    expect(await screen.findByRole("button", { name: "Pilih Foto HP 1" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "Buat Kolase" }));
    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    expect(mockCreate.mock.calls[0][0]).toMatchObject({
      left: { generationId: "g1" },
      right: { imageUrl: "https://res/image/upload/hp.jpg" },
    });
  });

  it("says when the upload fails", async () => {
    mockUpload.mockRejectedValueOnce(new Error("x"));
    render(<CollagePanel set={set as never} productPhotos={[]} onClose={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Foto dari HP buat kolase"), {
      target: { files: [new File(["x"], "hp.jpg", { type: "image/jpeg" })] },
    });
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Upload gagal. Coba lagi."));
    expect(screen.queryByRole("button", { name: "Pilih Foto HP 1" })).toBeNull();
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
    fireEvent.click(screen.getByRole("button", { name: "Pilih Belakang" }));
    fireEvent.click(screen.getByRole("button", { name: "Buat Kolase" }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Kolase gagal disimpan. Coba lagi."),
    );
  });

  it("waits for the sizes of the product, then fills them in", async () => {
    sizes = { sizes: "", loading: true, failed: false };
    const refresh = openAndPick();
    expect(screen.getByRole("button", { name: "Buat Kolase" })).toBeDisabled();
    expect(screen.getByText("Ukuran lagi diambil dari data produk.")).toBeInTheDocument();
    sizes = { sizes: "Gamis / Gamis Jumbo", loading: false, failed: false };
    refresh();
    expect(mockSizes).toHaveBeenCalledWith("D-07-OSK");
    expect(screen.getByLabelText("Ukuran")).toHaveValue("Gamis / Gamis Jumbo");
    fireEvent.click(screen.getByRole("button", { name: "Buat Kolase" }));
    await waitFor(() =>
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({ size: "Gamis / Gamis Jumbo" }),
      ),
    );
  });

  it("keeps a typed size when the sizes arrive later", () => {
    sizes = { sizes: "", loading: true, failed: false };
    const refresh = openAndPick();
    fireEvent.change(screen.getByLabelText("Ukuran"), { target: { value: "Jumbo" } });
    expect(screen.getByRole("button", { name: "Buat Kolase" })).toBeEnabled();
    sizes = { sizes: "Gamis", loading: false, failed: false };
    refresh();
    expect(screen.getByLabelText("Ukuran")).toHaveValue("Jumbo");
  });

  it("looks up the sizes of the kode that is printed", () => {
    openAndPick();
    fireEvent.change(screen.getByLabelText("Kode"), { target: { value: "D-08-OSK" } });
    expect(mockSizes).toHaveBeenLastCalledWith("D-08-OSK");
  });

  it("says when there is no size data or it could not be read, and still makes the collage", () => {
    const refresh = openAndPick();
    expect(screen.getByText(/D-07-OSK belum punya data ukuran/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buat Kolase" })).toBeEnabled();
    sizes = { sizes: "", loading: false, failed: true };
    refresh();
    expect(screen.getByText(/Data ukuran gagal diambil/)).toBeInTheDocument();
  });

  it("stops a size that is too long for the bar", () => {
    sizes = { sizes: "Gamis / ".repeat(6), loading: false, failed: false };
    openAndPick();
    expect(screen.getByText(/kepanjangan/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buat Kolase" })).toBeDisabled();
  });
});
