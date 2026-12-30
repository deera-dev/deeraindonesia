import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));

const mockGenerate = vi.fn();
const mockCreate = vi.fn();
const mockPoster = vi.fn();
const product = {
  kode: "D-01-OSK",
  image: "a.jpg",
  detail: ["b.jpg"],
  warna_images: null,
};
const other = { kode: "D-02-SFN", image: "z.jpg", detail: [], warna_images: null };
vi.mock("../../../shared/components/ui/ConfirmDialog", () => ({
  confirmDialog: vi.fn(async () => true),
}));
vi.mock("../../freeform", () => ({
  COST_PER_IMAGE: 2685,
  formatRp: (v) => `Rp ${v}`,
  useStartComboPhoto: () => ({ startCombo: vi.fn(async () => "c1"), startingCombo: false }),
  useStartMarketingPhoto: () => ({
    startMarketing: vi.fn(async () => "m1"),
    startingMarketing: false,
  }),
  useFreeformResult: (id) => ({
    result: id
      ? {
          id,
          status: "completed",
          output_image_url: "https://img/marketing.png",
          output_thumb_url: null,
          error_message: null,
        }
      : null,
    error: null,
  }),
}));
vi.mock("../hooks", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    useProductSearch: () => ({ products: [product, other], loading: false, error: null }),
    useProductByKode: (kode) => ({ product: kode === product.kode ? product : null }),
    useGenerateCaption: () => ({ generate: mockGenerate, generating: false }),
    useCreateContentPost: () => ({ create: mockCreate, creating: false }),
    usePosterColors: () => [],
    useCreatePoster: () => ({ createPoster: mockPoster, creating: false }),
    useSuggestHeadline: () => ({ suggest: vi.fn(), suggesting: false }),
    useSuggestBottomCaption: () => ({ suggestBottom: vi.fn(), suggestingBottom: false }),
    useSuggestStoryboard: () => ({ suggestStoryboard: vi.fn(), suggestingStoryboard: false }),
    useSuggestGroupStoryboard: () => ({ suggestGroup: vi.fn(), suggestingGroup: false }),
    useSuggestVideoMotion: () => ({ suggestMotion: vi.fn(), suggestingMotion: false }),
    useVideoGeneration: () => ({
      state: { status: "completed", videoUrl: "https://v.mp4", clipJobs: [] },
      start: vi.fn(),
      starting: false,
      reset: vi.fn(),
    }),
  };
});

import { NewPostPanel } from "./NewPostPanel";

beforeEach(() => {
  vi.clearAllMocks();
  mockCreate.mockResolvedValue(undefined);
});

function pickProduct() {
  fireEvent.click(screen.getByRole("button", { name: /D-01-OSK/ }));
}

describe("NewPostPanel", () => {
  it("picks the product from photos, then shows everything on one page", () => {
    render(<NewPostPanel onClose={vi.fn()} />);
    expect(screen.queryByRole("group", { name: "Format" })).toBeNull();
    pickProduct();
    expect(screen.queryByRole("button", { name: "D-02-SFN" })).toBeNull();
    expect(screen.getByRole("group", { name: "Format" })).toBeInTheDocument();
    expect(screen.getByAltText("Foto pertama konten")).toHaveAttribute("src", "a.jpg");
    expect(screen.getByRole("button", { name: "Utama" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Buat Caption" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Ganti" }));
    fireEvent.click(screen.getByRole("button", { name: "D-02-SFN" }));
    expect(screen.getByAltText("Foto pertama konten")).toHaveAttribute("src", "z.jpg");
  });

  it("starts with the product from the result page without calling the AI", () => {
    render(<NewPostPanel productKode="D-01-OSK" onClose={vi.fn()} />);
    expect(screen.getByAltText("Foto pertama konten")).toHaveAttribute("src", "a.jpg");
    expect(mockGenerate).not.toHaveBeenCalled();
  });

  it("shows the caption first and saves it with a second press", async () => {
    const onClose = vi.fn();
    mockGenerate.mockResolvedValueOnce({ caption: "Caption AI", hashtags: ["#gamis"] });
    render(<NewPostPanel onClose={onClose} />);
    pickProduct();
    fireEvent.click(screen.getByRole("button", { name: "Feed carousel" }));
    fireEvent.click(screen.getByRole("button", { name: "Promo / CTA" }));
    fireEvent.click(screen.getByRole("button", { name: "Detail 1" }));
    fireEvent.change(screen.getByLabelText(/Catatan untuk AI/), {
      target: { value: "diskon 10%" },
    });
    expect(screen.queryByRole("button", { name: "Simpan" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Buat Caption" }));
    await waitFor(() => expect(screen.getByLabelText("Caption")).toHaveValue("Caption AI"));
    expect(mockGenerate).toHaveBeenCalledWith({
      productKode: "D-01-OSK",
      theme: "promo",
      contentType: "carousel",
      extraNotes: "diskon 10%",
      additionalProductKodes: [],
    });
    expect(mockCreate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(mockCreate).toHaveBeenCalledWith({
        productKode: "D-01-OSK",
        imageUrls: ["a.jpg", "b.jpg"],
        contentType: "carousel",
        theme: "promo",
        caption: "Caption AI",
        hashtags: ["#gamis"],
        extraNotes: "diskon 10%",
      }),
    );
    expect(mockGenerate).toHaveBeenCalledTimes(1);
    expect(mockToast.success).toHaveBeenCalledWith("Draft konten tersimpan");
    expect(onClose).toHaveBeenCalled();
  });

  it("keeps one photo for a single feed post and allows a hand-written caption", async () => {
    render(<NewPostPanel onClose={vi.fn()} />);
    pickProduct();
    fireEvent.click(screen.getByRole("button", { name: "Detail 1" }));
    fireEvent.change(screen.getByLabelText("Caption"), { target: { value: "Tulisan sendiri" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({ imageUrls: ["b.jpg"], contentType: "feed_single" }),
      ),
    );
    expect(mockGenerate).not.toHaveBeenCalled();
  });

  it("does not save when the AI caption fails, and shows save errors", async () => {
    mockGenerate.mockRejectedValueOnce(new Error("Kredit fal.ai habis."));
    mockCreate.mockRejectedValueOnce(new Error("Gagal simpan"));
    const onClose = vi.fn();
    render(<NewPostPanel onClose={onClose} />);
    pickProduct();
    fireEvent.click(screen.getByRole("button", { name: "Buat Caption" }));
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Kredit fal.ai habis."));
    expect(mockCreate).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Caption"), { target: { value: "Halo" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Gagal simpan"));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes on cancel", () => {
    const onClose = vi.fn();
    render(<NewPostPanel onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(onClose).toHaveBeenCalled();
  });
});

describe("NewPostPanel poster", () => {
  it("adds a rendered poster as the selected photo", async () => {
    mockPoster.mockResolvedValueOnce({ url: "https://img/poster.png" });
    render(<NewPostPanel onClose={vi.fn()} />);
    pickProduct();
    fireEvent.click(screen.getByRole("button", { name: "Poster" }));
    fireEvent.change(screen.getByLabelText("Judul baris 1"), { target: { value: "Anggun" } });
    fireEvent.click(screen.getByRole("button", { name: "Buat Poster" }));
    await waitFor(() => expect(screen.getByAltText("Pratinjau poster")).toBeInTheDocument());
    expect(mockPoster.mock.calls[0][0]).toMatchObject({
      photoUrl: "a.jpg",
      headline: [{ text: "Anggun", script: false }],
      productCode: "D-01-OSK",
      colors: [],
    });
    fireEvent.click(screen.getByRole("button", { name: "Pakai Foto" }));
    expect(screen.getByRole("button", { name: "Poster 1" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Utama" })).toHaveAttribute("aria-pressed", "false");
  });
});

describe("NewPostPanel marketing photo", () => {
  it("replaces the source photo with the marketing photo", async () => {
    render(<NewPostPanel onClose={vi.fn()} />);
    pickProduct();
    fireEvent.click(screen.getByRole("button", { name: "Marketing" }));
    fireEvent.change(screen.getByLabelText("Arahan suasana foto 1"), {
      target: { value: "a sunlit courtyard" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Buat Foto" }));
    fireEvent.click(await screen.findByRole("button", { name: "Pakai Foto Ini" }));
    expect(screen.getByRole("button", { name: "Foto Marketing 1" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Utama" })).toHaveAttribute("aria-pressed", "false");
  });
});

describe("NewPostPanel group photo", () => {
  it("opens the group photo panel with the chosen product", () => {
    render(<NewPostPanel onClose={vi.fn()} />);
    pickProduct();
    fireEvent.click(screen.getByRole("button", { name: "Gabungan" }));
    expect(screen.getByText("Foto gabungan beberapa produk")).toBeInTheDocument();
    expect(screen.getByText("Pilih minimal 2 produk yang punya foto utama.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tutup foto gabungan" }));
    expect(screen.getByRole("button", { name: "Gabungan" })).toBeInTheDocument();
  });

  it("tells the caption which other products are in the group photo", async () => {
    mockGenerate.mockResolvedValue({ caption: "Halo", hashtags: [] });
    render(<NewPostPanel onClose={vi.fn()} />);
    pickProduct();
    fireEvent.click(screen.getByRole("button", { name: "Gabungan" }));
    fireEvent.click(screen.getByRole("button", { name: /D-02-SFN/ }));
    fireEvent.change(screen.getByLabelText("Foto gabungan 1"), { target: { value: "garden" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Buat Foto" })[0] as HTMLElement);
    fireEvent.click(await screen.findByRole("button", { name: "Pakai Foto Ini" }));
    fireEvent.click(screen.getByRole("button", { name: "Tutup foto gabungan" }));
    fireEvent.click(screen.getByRole("button", { name: /Caption/ }));
    await waitFor(() =>
      expect(mockGenerate).toHaveBeenCalledWith(
        expect.objectContaining({ additionalProductKodes: ["D-02-SFN"] }),
      ),
    );
  });
});

describe("NewPostPanel changing the product", () => {
  const change = () => fireEvent.click(screen.getByRole("button", { name: "Ganti" }));

  it("keeps a paid marketing photo and the caption when the change is cancelled", async () => {
    render(<NewPostPanel onClose={vi.fn()} />);
    pickProduct();
    fireEvent.change(screen.getByLabelText("Caption"), { target: { value: "Halo" } });
    fireEvent.click(screen.getByRole("button", { name: "Marketing" }));
    fireEvent.change(screen.getByLabelText("Arahan suasana foto 1"), {
      target: { value: "a sunlit courtyard" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Buat Foto" }));
    const use = await screen.findByRole("button", { name: "Pakai Foto Ini" });
    change();
    expect(use).not.toBeVisible();
    expect(screen.getByText(/video, dan caption D-01-OSK di sini dibuang/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Batal ganti" }));
    expect(screen.queryByRole("button", { name: "D-02-SFN" })).toBeNull();
    expect(screen.getByLabelText("Caption")).toHaveValue("Halo");
    fireEvent.click(screen.getByRole("button", { name: "Pakai Foto Ini" }));
    expect(screen.getByRole("button", { name: "Foto Marketing 1" })).toBeInTheDocument();
  });

  it("keeps the video through a cancelled change and another format, not for another product", () => {
    render(<NewPostPanel onClose={vi.fn()} />);
    pickProduct();
    fireEvent.click(screen.getByRole("button", { name: "Reel" }));
    const video = document.querySelector("video");
    expect(video).toBeVisible();
    change();
    fireEvent.click(screen.getByRole("button", { name: "Batal ganti" }));
    fireEvent.click(screen.getByRole("button", { name: "Feed 1 foto" }));
    expect(video).not.toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Reel" }));
    expect(document.querySelector("video")).toBe(video);
    change();
    fireEvent.click(screen.getByRole("button", { name: "D-02-SFN" }));
    expect(video).not.toBeInTheDocument();
  });

  it("keeps running marketing photos when every photo is unticked", () => {
    render(<NewPostPanel onClose={vi.fn()} />);
    pickProduct();
    fireEvent.click(screen.getByRole("button", { name: "Marketing" }));
    fireEvent.click(screen.getByRole("button", { name: "Utama" }));
    expect(screen.getByLabelText("Arahan suasana foto 1")).toBeInTheDocument();
  });
});

describe("NewPostPanel reel", () => {
  it("saves a reel with its video", async () => {
    mockGenerate.mockResolvedValueOnce({ caption: "Halo", hashtags: [] });
    render(<NewPostPanel onClose={vi.fn()} />);
    pickProduct();
    fireEvent.click(screen.getByRole("button", { name: "Reel" }));
    fireEvent.change(screen.getByLabelText("Caption"), { target: { value: "Halo reel" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    expect(mockCreate.mock.calls[0][0]).toMatchObject({
      contentType: "reel",
      videoUrl: "https://v.mp4",
    });
  });
});
