import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));

const mockGenerate = vi.fn();
const mockCreate = vi.fn();
const mockPoster = vi.fn();
const product = {
  kode: "D-01-OSK",
  nama: "Gamis Osaka",
  image: "a.jpg",
  detail: ["b.jpg"],
  warna_images: null,
};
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
    useProductSearch: () => ({ products: [product], loading: false, error: null }),
    useGenerateCaption: () => ({ generate: mockGenerate, generating: false }),
    useCreateContentPost: () => ({ create: mockCreate, creating: false }),
    useCreatePoster: () => ({ createPoster: mockPoster, creating: false }),
    useSuggestHeadline: () => ({ suggest: vi.fn(), suggesting: false }),
    useSuggestBottomCaption: () => ({ suggestBottom: vi.fn(), suggestingBottom: false }),
    useSuggestStoryboard: () => ({ suggestStoryboard: vi.fn(), suggestingStoryboard: false }),
    useSuggestGroupStoryboard: () => ({ suggestGroup: vi.fn(), suggestingGroup: false }),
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

function next() {
  fireEvent.click(screen.getByRole("button", { name: "Lanjut" }));
}

describe("NewPostPanel", () => {
  it("starts at the product step and holds Lanjut until a product is chosen", () => {
    render(<NewPostPanel onClose={vi.fn()} />);
    expect(screen.getByRole("list", { name: "Langkah buat konten" })).toBeInTheDocument();
    expect(screen.getByText("Pilih produk dulu.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lanjut" })).toBeDisabled();
    expect(screen.queryByLabelText("Caption")).toBeNull();
    pickProduct();
    expect(screen.getByRole("button", { name: "Lanjut" })).toBeEnabled();
  });

  it("walks format, photo and caption steps, then saves the draft", async () => {
    const onClose = vi.fn();
    mockGenerate.mockResolvedValueOnce({ caption: "Caption AI", hashtags: ["#gamis"] });
    render(<NewPostPanel onClose={onClose} />);
    pickProduct();
    next();
    fireEvent.change(screen.getByLabelText("Format"), { target: { value: "carousel" } });
    fireEvent.change(screen.getByLabelText("Tema"), { target: { value: "promo" } });
    next();
    fireEvent.click(screen.getByRole("button", { name: "Detail 1" }));
    next();
    fireEvent.change(screen.getByLabelText(/Catatan tambahan/), {
      target: { value: "diskon 10%" },
    });
    expect(screen.getByRole("button", { name: "Simpan sebagai Draft" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Buat Caption dengan AI" }));
    await waitFor(() => expect(screen.getByLabelText("Caption")).toHaveValue("Caption AI"));
    expect(mockGenerate).toHaveBeenCalledWith({
      productKode: "D-01-OSK",
      theme: "promo",
      contentType: "carousel",
      extraNotes: "diskon 10%",
    });
    fireEvent.click(screen.getByRole("button", { name: "Simpan sebagai Draft" }));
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
    expect(mockToast.success).toHaveBeenCalledWith("Draft konten tersimpan");
    expect(onClose).toHaveBeenCalled();
  });

  it("keeps one photo for a single feed post and allows a hand-written caption", async () => {
    render(<NewPostPanel onClose={vi.fn()} />);
    pickProduct();
    next();
    next();
    fireEvent.click(screen.getByRole("button", { name: "Detail 1" }));
    next();
    fireEvent.change(screen.getByLabelText("Caption"), { target: { value: "Tulisan sendiri" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan sebagai Draft" }));
    await waitFor(() =>
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({ imageUrls: ["b.jpg"], contentType: "feed_single" }),
      ),
    );
  });

  it("goes back a step with Kembali", () => {
    render(<NewPostPanel onClose={vi.fn()} />);
    pickProduct();
    next();
    expect(screen.getByLabelText("Format")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Kembali" }));
    expect(screen.queryByRole("button", { name: "Kembali" })).toBeNull();
  });

  it("shows errors from AI and saving", async () => {
    mockGenerate.mockRejectedValueOnce(new Error("Kredit fal.ai habis."));
    mockCreate.mockRejectedValueOnce(new Error("Gagal simpan"));
    const onClose = vi.fn();
    render(<NewPostPanel onClose={onClose} />);
    pickProduct();
    next();
    next();
    next();
    fireEvent.click(screen.getByRole("button", { name: "Buat Caption dengan AI" }));
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Kredit fal.ai habis."));
    fireEvent.change(screen.getByLabelText("Caption"), { target: { value: "Halo" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan sebagai Draft" }));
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
    next();
    next();
    fireEvent.click(screen.getByRole("button", { name: "Buat Poster dari Foto" }));
    fireEvent.change(screen.getByLabelText("Judul baris 1"), { target: { value: "Anggun" } });
    fireEvent.click(screen.getByRole("button", { name: "Buat Poster" }));
    await waitFor(() => expect(screen.getByAltText("Pratinjau poster")).toBeInTheDocument());
    expect(mockPoster.mock.calls[0][0]).toMatchObject({
      photoUrl: "a.jpg",
      headline: [{ text: "Anggun", script: false }],
      productCode: "D-01-OSK",
      colors: [],
    });
    fireEvent.click(screen.getByRole("button", { name: "Pakai sebagai Foto" }));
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
    next();
    next();
    fireEvent.click(screen.getByRole("button", { name: "Foto Marketing AI" }));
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
    next();
    next();
    fireEvent.click(screen.getByRole("button", { name: "Foto Gabungan Produk" }));
    expect(screen.getByText("Foto gabungan beberapa produk")).toBeInTheDocument();
    expect(screen.getByText("Pilih minimal 2 produk yang punya foto utama.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tutup foto gabungan" }));
    expect(screen.getByRole("button", { name: "Foto Gabungan Produk" })).toBeInTheDocument();
  });
});

describe("NewPostPanel reel", () => {
  it("saves a reel with its video", async () => {
    mockGenerate.mockResolvedValueOnce({ caption: "Halo", hashtags: [] });
    render(<NewPostPanel onClose={vi.fn()} />);
    pickProduct();
    next();
    fireEvent.change(screen.getByLabelText("Format"), { target: { value: "reel" } });
    next();
    next();
    fireEvent.change(screen.getByLabelText("Caption"), { target: { value: "Halo reel" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan sebagai Draft" }));
    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    expect(mockCreate.mock.calls[0][0]).toMatchObject({
      contentType: "reel",
      videoUrl: "https://v.mp4",
    });
  });
});
