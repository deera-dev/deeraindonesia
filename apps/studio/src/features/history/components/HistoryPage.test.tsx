import { act, fireEvent, render, screen } from "@testing-library/react";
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
      <a className={className} href={search?.bagian ? `${path}?bagian=${search.bagian}` : path}>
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

import HistoryPage from "./HistoryPage";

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
});
afterEach(() => vi.useRealTimers());

describe("HistoryPage", () => {
  it("shows the loading state", () => {
    mockUseGenerationSets.mockReturnValue({ ...page([]), loading: true });
    render(<HistoryPage />);
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("shows an error message", () => {
    mockUseGenerationSets.mockReturnValue({ ...page([]), error: new Error("x") });
    render(<HistoryPage />);
    expect(screen.getByText(/Hasil foto gagal dimuat/)).toBeInTheDocument();
  });

  it("shows the empty state", () => {
    mockUseGenerationSets.mockReturnValue(page([]));
    render(<HistoryPage />);
    expect(screen.getByText("Belum ada hasil foto.")).toBeInTheDocument();
  });

  it("lists sets as links to their own detail page", () => {
    mockUseGenerationSets.mockReturnValue(
      page([set(), set({ id: "s2", product_kode: null, sampel_nomor: "SMP-7", status: "failed" })]),
    );
    render(<HistoryPage />);
    expect(screen.getByRole("heading", { name: "Hasil Foto" })).toBeInTheDocument();
    expect(screen.getByText("D-01-OSK").closest("a")).toHaveAttribute("href", "/hasil-foto/s1");
    expect(screen.getByText("SMP-7").closest("a")).toHaveAttribute("href", "/hasil-foto/s2");
    expect(screen.queryByText(/Biaya foto/)).not.toBeInTheDocument();
  });

  it("lists products with photos that were never generated and filters them by search", () => {
    mockUngenerated.mockReturnValue([
      { kode: "D-90-SFN", bahan: "Sifon", image: "https://res/a.jpg" } as never,
      { kode: "D-91-OSK", bahan: null, image: "https://res/b.jpg" } as never,
    ]);
    mockUseGenerationSets.mockReturnValue(page([set()]));
    render(<HistoryPage />);
    expect(screen.getByText("Belum punya foto (2)")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Cari kode atau nomor sampel"), {
      target: { value: "sifon" },
    });
    expect(screen.getByText("Belum punya foto (1)")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Generate D-91-OSK" })).not.toBeInTheDocument();
  });

  it("opens Generate with the tapped product and saves no empty set", () => {
    mockUngenerated.mockReturnValue([{ kode: "D-90-SFN", image: "https://res/a.jpg" } as never]);
    mockUseGenerationSets.mockReturnValue(page([set()]));
    render(<HistoryPage />);
    fireEvent.click(screen.getByRole("button", { name: "Generate D-90-SFN" }));
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/generate", search: { produk: "D-90-SFN" } });
    expect(mockEnsureSet).not.toHaveBeenCalled();
  });

  it("says in words which sets still have to go to the catalog", () => {
    mockUseGenerationSets.mockReturnValue(
      page([set(), set({ id: "s2", product_kode: "D-02", published_at: "2026-02-01T00:00:00Z" })]),
    );
    render(<HistoryPage />);
    expect(screen.getByText("D-01-OSK").closest("a")).toHaveTextContent("Belum dipasang");
    expect(screen.getByText("D-02").closest("a")).toHaveTextContent(/Terpasang 1 Feb/);
  });

  it("opens a product for a collage from its old photos", async () => {
    mockUngenerated.mockReturnValue([{ kode: "D-90-SFN", image: "https://res/a.jpg" } as never]);
    mockEnsureSet.mockResolvedValueOnce("s-new");
    mockUseGenerationSets.mockReturnValue(page([set()]));
    render(<HistoryPage />);
    fireEvent.click(screen.getByRole("button", { name: "Kolase" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Buka D-90-SFN" }));
    });
    expect(mockEnsureSet).toHaveBeenCalledWith("D-90-SFN");
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/hasil-foto/$setId",
      params: { setId: "s-new" },
      search: { bagian: "kolase" },
    });
  });

  it("offers Jejer Warna for a product that already has results, and can be cancelled", () => {
    mockUseGenerationSets.mockReturnValue(page([set()]));
    render(<HistoryPage />);
    fireEvent.click(screen.getByRole("button", { name: "Jejer Warna" }));
    expect(screen.getByRole("status")).toHaveTextContent("Pilih produknya buat Jejer Warna");
    const row = () => screen.getByText("D-01-OSK").closest("a");
    expect(row()).toHaveAttribute("href", "/hasil-foto/s1?bagian=jejer");
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(row()).toHaveAttribute("href", "/hasil-foto/s1");
    expect(screen.getByRole("button", { name: "Jejer Warna" })).toBeInTheDocument();
  });

  it("debounces search and goes back to the first page", () => {
    mockUseGenerationSets.mockReturnValue(page([set()], 25));
    render(<HistoryPage />);
    fireEvent.click(screen.getByRole("button", { name: /Berikutnya/ }));
    expect(mockUseGenerationSets).toHaveBeenLastCalledWith("", 1);
    fireEvent.change(screen.getByLabelText("Cari kode atau nomor sampel"), {
      target: { value: "D-01" },
    });
    act(() => vi.advanceTimersByTime(300));
    expect(mockUseGenerationSets).toHaveBeenLastCalledWith("D-01", 0);
  });

  it("shows pagination and disables the edges", () => {
    mockUseGenerationSets.mockReturnValue(page([set()], 25));
    render(<HistoryPage />);
    expect(screen.getByText("1 / 3 · 25 hasil foto")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sebelumnya/ })).toBeDisabled();
  });
});
