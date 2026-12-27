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

const mockUseGenerationSets = vi.fn();
const mockUngenerated = vi.fn(() => []);
const mockProductPhotos = vi.fn(() => []);
const mockEnsureSet = vi.fn();
const mockDeleteGeneration = vi.fn();
vi.mock("../hooks", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    useGenerationSets: (...args) => mockUseGenerationSets(...args),
    usePublishSet: () => ({ publish: vi.fn(), publishing: false }),
    useTransferSet: () => ({ transfer: vi.fn(), transferring: false }),
    useDeleteGeneration: () => ({ deleteGeneration: mockDeleteGeneration, deletingId: null }),
    useAddSeri: () => ({ addSeri: vi.fn(), adding: false }),
    useRegenerate: () => ({ regenerate: vi.fn(), regenerating: false }),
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

const page = (sets, total = sets.length) => ({
  sets,
  total,
  loading: false,
  fetching: false,
  error: null,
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
});
afterEach(() => vi.useRealTimers());

describe("GenerationSetDetail", () => {
  it("shows the photos, cost and a full-size link on the Foto tab", () => {
    render(<GenerationSetDetail set={set() as never} />);
    expect(screen.getByRole("heading", { name: "D-01-OSK" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Foto" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText(/Biaya foto: Rp/)).toBeInTheDocument();
    expect(screen.getByTitle("Buka ukuran penuh")).toHaveAttribute("href", "https://img/full.jpg");
  });

  it("downloads a photo with a readable file name", () => {
    render(<GenerationSetDetail set={set() as never} />);
    fireEvent.click(screen.getByRole("button", { name: "Unduh Utama" }));
    expect(mockDownload).toHaveBeenCalledWith("https://img/full.jpg", "d-01-osk-utama.jpg");
  });

  it("links an unfinished set to its progress page and hides the extra tabs", () => {
    render(<GenerationSetDetail set={set({ id: "s9", status: "processing" }) as never} />);
    expect(screen.getByText("Lihat progres")).toHaveAttribute("href", "/generate?set=s9");
    expect(screen.queryByRole("radio", { name: "Warna Seri" })).not.toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: "Jejer Warna" })).not.toBeInTheDocument();
    expect(screen.queryByText("Generate Ulang")).not.toBeInTheDocument();
  });

  it("opens Warna Seri as its own tab and goes back to Foto on close", () => {
    render(<GenerationSetDetail set={set() as never} />);
    fireEvent.click(screen.getByRole("radio", { name: "Warna Seri" }));
    expect(screen.getByLabelText("Nama warna seri baru")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(screen.queryByLabelText("Nama warna seri baru")).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Foto" })).toHaveAttribute("aria-checked", "true");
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
    expect(screen.queryByRole("button", { name: "Hapus Utama" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Hapus Kolase/ }));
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
    fireEvent.click(screen.getByRole("button", { name: /^Hapus / }));
    await vi.waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockDeleteGeneration).not.toHaveBeenCalled();
  });

  it("opens the Generate Ulang panel for a finished photo", () => {
    render(<GenerationSetDetail set={set() as never} />);
    fireEvent.click(screen.getByText("Generate Ulang"));
    expect(screen.getByText("Generate Ulang: Utama")).toBeInTheDocument();
  });

  it("offers the Kolase tab only when 2 photos are available", () => {
    const { unmount } = render(<GenerationSetDetail set={set() as never} />);
    expect(screen.queryByRole("radio", { name: "Kolase" })).not.toBeInTheDocument();
    unmount();
    render(
      <GenerationSetDetail
        set={set({ ai_generations: [gen(), gen({ id: "g2", image_role: "angle" })] }) as never}
      />,
    );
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

  it("has one main button to put the set in the catalog and moves Pindah Produk into the menu", () => {
    render(<GenerationSetDetail set={set() as never} />);
    expect(screen.getByRole("button", { name: "Pasang di Katalog" })).toBeInTheDocument();
    expect(screen.queryByText("Pindah Produk")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Aksi lain" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Pindah Produk" }));
    expect(screen.getByText("Pindah set ini ke kode produk lain")).toBeInTheDocument();
  });

  it("marks a published set and a sample set", () => {
    const { unmount } = render(
      <GenerationSetDetail set={set({ published_at: "2026-02-01T00:00:00Z" }) as never} />,
    );
    expect(screen.getByText(/Terpasang/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pasang di Katalog" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pasang Ulang" })).toBeInTheDocument();
    unmount();
    render(
      <GenerationSetDetail set={set({ product_kode: null, sampel_nomor: "SMP-7" }) as never} />,
    );
    expect(screen.getByText("Sampel")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Aksi lain" })).not.toBeInTheDocument();
  });
});
