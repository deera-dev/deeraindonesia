import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "denny@deera.id" } }),
  displayName: () => "DENNY",
  signOut: vi.fn(),
}));
const mockNavigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, params, search, className }) => {
    const path = params?.setId ? to.replace("$setId", params.setId) : to;
    return (
      <a className={className} href={search?.set ? `${path}?set=${search.set}` : path}>
        {children}
      </a>
    );
  },
  useRouterState: () => "/hasil-foto",
  useNavigate: () => mockNavigate,
}));

vi.mock("../../presets", () => ({
  useBackgroundPresets: () => ({ presets: [], loading: false, error: null }),
}));

vi.mock("../../reuse", () => ({
  ReuseForOtherCode: ({ setId }: { setId: string }) => <div data-testid="reuse">{setId}</div>,
}));

const mockUseGenerationSets = vi.fn();
const mockUngenerated = vi.fn(() => []);
const mockProductPhotos = vi.fn(() => []);
const mockEnsureSet = vi.fn();
const mockDeleteGeneration = vi.fn();
const mockPublish = vi.fn();
const mockRegenerate = vi.fn();
vi.mock("../hooks", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    useGenerationSets: (...args) => mockUseGenerationSets(...args),
    usePublishSet: () => ({ publish: mockPublish, publishing: false }),
    useTransferSet: () => ({ transfer: vi.fn(), transferring: false }),
    useDeleteGeneration: () => ({ deleteGeneration: mockDeleteGeneration, deletingId: null }),
    useAddSeri: () => ({ addSeri: vi.fn(), adding: false }),
    useRegenerate: () => ({ regenerate: mockRegenerate, regenerating: false }),
    useProductColors: () => ["HITAM", "NAVY"],
    useProductSizes: () => ({ sizes: "Gamis", loading: false, failed: false }),
    useCreateCollage: () => ({ createCollage: vi.fn(), creating: false }),
    useTransferTargets: () => ({ targets: [], searching: false, error: null }),
    useUngeneratedProducts: () => ({ products: mockUngenerated(), error: null }),
    useEnsureProductSet: () => ({ ensureSet: mockEnsureSet, ensuring: false, ensuringKode: null }),
    useProductPhotos: () => ({ photos: mockProductPhotos(), loading: false }),
  };
});

const mockConfirm = vi.fn();
vi.mock("../../../shared/components/ui/ConfirmDialog", () => ({
  confirmDialog: (...args) => mockConfirm(...args),
}));

vi.mock("../../../shared/lib/download", () => ({
  downloadImage: (...args) => mockDownload(...args),
}));
const mockDownload = vi.fn();

import { GenerationSetDetail } from "./GenerationSetDetail";

const gen = (over = {}) => ({
  id: "g1",
  image_role: "utama",
  status: "completed",
  output_image_url: "https://img/full.jpg",
  output_thumb_url: "https://img/thumb.jpg",
  error_message: null,
  variant_warna: null,
  video_status: null,
  video_url: null,
  created_at: "2026-01-01T00:00:00Z",
  ...over,
});

const set = (over = {}) => ({
  id: "s1",
  product_kode: "D-01-OSK",
  sampel_nomor: null,
  status: "completed",
  total_cost: 15000,
  video_cost: null,
  published_at: null,
  created_at: "2026-01-01T00:00:00Z",
  ai_generations: [gen()],
  ...over,
});

beforeEach(() => {
  vi.useFakeTimers();
  mockUseGenerationSets.mockReset();
  mockUngenerated.mockReturnValue([]);
  mockProductPhotos.mockReturnValue([]);
  mockEnsureSet.mockReset();
  mockNavigate.mockReset();
  mockDownload.mockReset();
  mockDeleteGeneration.mockReset();
  mockConfirm.mockReset();
  mockPublish.mockReset();
  mockRegenerate.mockReset();
});

afterEach(() => vi.useRealTimers());

const openPhoto = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

describe("GenerationSetDetail", () => {
  it("shows clean photos and opens them inside the app", () => {
    render(
      <GenerationSetDetail
        set={set({ product_images: { front: "https://img/flat.jpg" } }) as never}
      />,
    );
    expect(screen.getByRole("heading", { name: "D-01-OSK" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Foto" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText(/Biaya foto Rp/)).toBeInTheDocument();
    openPhoto("Utama");
    expect(screen.getByRole("dialog", { name: "Utama" })).toBeInTheDocument();
    expect(screen.getByAltText("Utama")).toHaveAttribute("src", "https://img/full.jpg");
    expect(screen.getByRole("button", { name: "Asli" })).toBeInTheDocument();
  });

  it("swipes to the next photo with the arrow button", () => {
    render(
      <GenerationSetDetail
        set={set({ ai_generations: [gen(), gen({ id: "g2", image_role: "angle" })] }) as never}
      />,
    );
    openPhoto("Utama");
    fireEvent.click(screen.getByRole("button", { name: "Foto berikutnya" }));
    expect(screen.getByRole("dialog", { name: "Belakang" })).toHaveTextContent("2 dari 2");
  });

  it("downloads a photo with a readable file name and still offers the full size", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<GenerationSetDetail set={set() as never} />);
    openPhoto("Utama");
    fireEvent.click(screen.getByRole("button", { name: "Unduh" }));
    expect(mockDownload).toHaveBeenCalledWith("https://img/full.jpg", "d-01-osk-utama.jpg");
    fireEvent.click(screen.getByRole("button", { name: "Aksi Utama" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Buka ukuran asli" }));
    expect(open).toHaveBeenCalledWith("https://img/full.jpg", "_blank", "noopener,noreferrer");
    open.mockRestore();
  });

  it("links an unfinished set to its progress page and hides the extra parts", () => {
    render(<GenerationSetDetail set={set({ id: "s9", status: "processing" }) as never} />);
    expect(screen.getByText("Lihat progres")).toHaveAttribute("href", "/generate?set=s9");
    expect(screen.queryByText("Tambah warna seri")).not.toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: "Jejer Warna" })).not.toBeInTheDocument();
    openPhoto("Utama");
    expect(screen.queryByText("Generate Ulang")).not.toBeInTheDocument();
  });

  it("adds series colours right under the photos", () => {
    render(<GenerationSetDetail set={set() as never} />);
    fireEvent.click(screen.getByRole("button", { name: /Tambah warna seri/ }));
    expect(screen.getByLabelText("Foto NAVY")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Utama" })).toBeInTheDocument();
  });

  it("says why a photo failed", () => {
    render(
      <GenerationSetDetail
        set={
          set({
            status: "partial",
            ai_generations: [
              gen(),
              gen({
                id: "g2",
                image_role: "seri",
                variant_warna: "NAVY",
                status: "failed",
                output_image_url: null,
                output_thumb_url: null,
                error_message: "Waktu habis.",
              }),
            ],
          }) as never
        }
      />,
    );
    openPhoto(/Seri NAVY\s*Tap/);
    expect(screen.getByText("Gagal. Waktu habis.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Generate Ulang" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Unduh" })).not.toBeInTheDocument();
  });

  it("deletes a non-utama photo after confirming and never offers it for utama", async () => {
    vi.useRealTimers();
    mockConfirm.mockResolvedValue(true);
    mockDeleteGeneration.mockResolvedValue({ deleted: "g2" });
    render(
      <GenerationSetDetail
        set={
          set({
            published_at: "2026-02-01T00:00:00Z",
            ai_generations: [gen(), gen({ id: "g2", image_role: "kolase_pilihan" })],
          }) as never
        }
      />,
    );
    openPhoto("Utama");
    fireEvent.click(screen.getByRole("button", { name: "Aksi Utama" }));
    expect(screen.queryByRole("menuitem", { name: "Hapus foto" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("menuitem", { name: "Buka ukuran asli" }));
    fireEvent.click(screen.getByRole("button", { name: "Foto berikutnya" }));
    fireEvent.click(screen.getByRole("button", { name: "Aksi Kolase Pilihan" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Hapus foto" }));
    await vi.waitFor(() => expect(mockDeleteGeneration).toHaveBeenCalledWith("g2"));
    expect(mockConfirm.mock.calls[0][0].description).toContain("Pasang Ulang");
  });

  it("keeps the photo when the delete is cancelled", async () => {
    vi.useRealTimers();
    mockConfirm.mockResolvedValue(false);
    render(
      <GenerationSetDetail
        set={set({ ai_generations: [gen(), gen({ id: "g2", image_role: "angle" })] }) as never}
      />,
    );
    openPhoto("Belakang");
    fireEvent.click(screen.getByRole("button", { name: "Aksi Belakang" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Hapus foto" }));
    await vi.waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockDeleteGeneration).not.toHaveBeenCalled();
  });

  it("opens Generate Ulang under the photo without starting it", () => {
    render(<GenerationSetDetail set={set() as never} />);
    openPhoto("Utama");
    fireEvent.click(screen.getByRole("button", { name: "Generate Ulang" }));
    expect(screen.getByRole("region", { name: "Generate Ulang Utama" })).toBeInTheDocument();
    expect(screen.getByAltText("Utama")).toBeInTheDocument();
    expect(mockConfirm).not.toHaveBeenCalled();
    expect(mockRegenerate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(screen.getByRole("button", { name: "Unduh" })).toBeInTheDocument();
  });

  it("starts on the part asked for in the address", () => {
    render(
      <GenerationSetDetail
        startTab="kolase"
        set={set({ ai_generations: [gen(), gen({ id: "g2", image_role: "angle" })] }) as never}
      />,
    );
    expect(screen.getByRole("radio", { name: "Kolase" })).toHaveAttribute("aria-checked", "true");
  });

  it("falls back to the photos when that part is not available", () => {
    render(<GenerationSetDetail startTab="kolase" set={set({ status: "processing" }) as never} />);
    expect(screen.getByText("Belum selesai")).toBeInTheDocument();
    expect(screen.queryByText(/^Kolase 2 foto/)).toBeNull();
  });

  it("offers Kolase even with one photo, because the other can be uploaded", () => {
    const { unmount } = render(
      <GenerationSetDetail set={set({ status: "processing" }) as never} />,
    );
    expect(screen.queryByRole("radio", { name: "Kolase" })).not.toBeInTheDocument();
    unmount();
    render(<GenerationSetDetail set={set() as never} />);
    fireEvent.click(screen.getByRole("radio", { name: "Kolase" }));
    expect(screen.getByText("Kolase 2 foto: pilih foto kiri lalu foto kanan")).toBeInTheDocument();
  });

  it("offers Kolase from product photos even without generated photos", () => {
    mockProductPhotos.mockReturnValue([
      { url: "https://res/u.jpg", thumb: "https://res/u-t.jpg", label: "Foto Utama" } as never,
      { url: "https://res/d.jpg", thumb: "https://res/d-t.jpg", label: "Foto Detail 1" } as never,
    ]);
    render(<GenerationSetDetail set={set({ ai_generations: [] }) as never} />);
    fireEvent.click(screen.getByRole("radio", { name: "Kolase" }));
    expect(screen.getByText("Foto di produk")).toBeInTheDocument();
  });

  it("sends a set without photos to Generate instead of the catalog", () => {
    render(<GenerationSetDetail set={set({ ai_generations: [] }) as never} />);
    expect(screen.queryByRole("button", { name: "Pasang di Katalog" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Isi Foto" }));
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/generate", search: { produk: "D-01-OSK" } });
  });

  it("asks first, then puts the set in the catalog from the bar at the bottom", async () => {
    vi.useRealTimers();
    mockConfirm.mockResolvedValue(true);
    mockPublish.mockResolvedValue({ publishedAt: "x" });
    render(<GenerationSetDetail set={set() as never} />);
    expect(screen.getByRole("status")).toHaveTextContent("1 foto siap");
    fireEvent.click(screen.getByRole("button", { name: "Pasang di Katalog" }));
    await vi.waitFor(() =>
      expect(mockPublish).toHaveBeenCalledWith({
        generationSetId: "s1",
        imageIds: { utama: "g1", detail: [], seri: [] },
      }),
    );
    expect(mockConfirm.mock.calls[0][0].title).toBe("Pasang di katalog Deera?");
  });

  it("warns before publishing when the main photo gets another colour's name", async () => {
    vi.useRealTimers();
    mockConfirm.mockResolvedValue(false);
    const seri = gen({ id: "g2", image_role: "seri", variant_warna: "HITAM" });
    render(<GenerationSetDetail set={set({ ai_generations: [gen(), seri] }) as never} />);
    fireEvent.click(screen.getByRole("button", { name: "Pasang di Katalog" }));
    await vi.waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0][0].description).toContain(
      "Awas salah warna: set ini punya foto HITAM sendiri",
    );
    expect(mockPublish).not.toHaveBeenCalled();
  });

  it("does not publish without a yes", async () => {
    vi.useRealTimers();
    mockConfirm.mockResolvedValue(false);
    render(<GenerationSetDetail set={set() as never} />);
    fireEvent.click(screen.getByRole("button", { name: "Pasang di Katalog" }));
    await vi.waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockPublish).not.toHaveBeenCalled();
  });

  it("shows Pindah Produk as a button, and Pasang Ulang only for a set in the catalog", () => {
    render(<GenerationSetDetail set={set() as never} />);
    expect(screen.queryByRole("button", { name: "Pasang Ulang" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Pindah Produk" }));
    const dialog = screen.getByRole("dialog", { name: "Pindah ke kode lain" });
    expect(dialog).toHaveTextContent("Sekarang D-01-OSK");
  });

  it("moves on to Konten once a set is in the catalog, with Pasang Ulang in sight", async () => {
    vi.useRealTimers();
    mockConfirm.mockResolvedValue(true);
    render(<GenerationSetDetail set={set({ published_at: "2026-02-01T00:00:00Z" }) as never} />);
    expect(screen.getAllByText(/Terpasang/).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Pasang di Katalog" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Buat Konten" }));
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/content", search: { produk: "D-01-OSK" } });
    fireEvent.click(screen.getByRole("button", { name: "Pasang Ulang" }));
    await vi.waitFor(() => expect(mockPublish).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0][0].title).toBe("Pasang ulang di katalog Deera?");
  });

  it("marks a sample set and gives it no catalog button", () => {
    render(
      <GenerationSetDetail set={set({ product_kode: null, sampel_nomor: "SMP-7" }) as never} />,
    );
    expect(screen.getByText("Sampel")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pindah Produk" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pasang di Katalog" })).not.toBeInTheDocument();
  });
});
