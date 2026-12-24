import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "denny@deera.id" } }),
  displayName: () => "DENNY",
  signOut: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, search }) => (
    <a href={search?.set ? `${to}?set=${search.set}` : to}>{children}</a>
  ),
  useRouterState: () => "/history",
  useNavigate: () => vi.fn(),
}));

vi.mock("../../presets", () => ({
  useBackgroundPresets: () => ({ presets: [], loading: false, error: null }),
}));

const mockUseGenerationSets = vi.fn();
const mockUngenerated = vi.fn(() => []);
const mockProductPhotos = vi.fn(() => []);
const mockEnsureSet = vi.fn();
vi.mock("../hooks", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useGenerationSets: (...args) => mockUseGenerationSets(...args),
    usePublishSet: () => ({ publish: vi.fn(), publishing: false }),
    useTransferSet: () => ({ transfer: vi.fn(), transferring: false }),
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

const gen = (over) => ({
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

const set = (over) => ({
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
    expect(screen.getByText(/Gagal memuat riwayat/)).toBeInTheDocument();
  });

  it("shows the empty state", () => {
    mockUseGenerationSets.mockReturnValue(page([]));
    render(<HistoryPage />);
    expect(screen.getByText("Belum ada riwayat generate.")).toBeInTheDocument();
  });

  it("lists sets and shows the first one in detail", () => {
    mockUseGenerationSets.mockReturnValue(
      page([set(), set({ id: "s2", product_kode: null, sampel_nomor: "SMP-7", status: "failed" })]),
    );
    render(<HistoryPage />);
    expect(screen.getAllByText("D-01-OSK")).toHaveLength(2);
    expect(screen.getByText("SMP-7")).toBeInTheDocument();
    expect(screen.getByText(/Biaya foto: Rp/)).toBeInTheDocument();
    expect(screen.getByTitle("Buka ukuran penuh")).toHaveAttribute("href", "https://img/full.jpg");
  });

  it("links an unfinished set to its progress page", () => {
    mockUseGenerationSets.mockReturnValue(page([set({ id: "s9", status: "processing" })]));
    render(<HistoryPage />);
    expect(screen.getByText("Lihat progres")).toHaveAttribute("href", "/generate?set=s9");
  });

  it("hides the progress link for finished sets", () => {
    mockUseGenerationSets.mockReturnValue(page([set()]));
    render(<HistoryPage />);
    expect(screen.queryByText("Lihat progres")).not.toBeInTheDocument();
  });

  it("hides Tambah Warna Seri while a set is running", () => {
    mockUseGenerationSets.mockReturnValue(page([set({ status: "processing" })]));
    render(<HistoryPage />);
    expect(screen.queryByText("Tambah Warna Seri")).not.toBeInTheDocument();
  });

  it("opens the add seri panel on a finished set", () => {
    mockUseGenerationSets.mockReturnValue(page([set()]));
    render(<HistoryPage />);
    fireEvent.click(screen.getByText("Tambah Warna Seri"));
    expect(screen.getByLabelText("Nama warna seri baru")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(screen.queryByLabelText("Nama warna seri baru")).not.toBeInTheDocument();
  });

  it("opens the regenerate panel for a finished photo", () => {
    mockUseGenerationSets.mockReturnValue(page([set()]));
    render(<HistoryPage />);
    fireEvent.click(screen.getByText("Generate ulang"));
    expect(screen.getByText("Generate ulang: Utama")).toBeInTheDocument();
  });

  it("hides regenerate while the set is running", () => {
    mockUseGenerationSets.mockReturnValue(page([set({ status: "processing" })]));
    render(<HistoryPage />);
    expect(screen.queryByText("Generate ulang")).not.toBeInTheDocument();
  });

  it("offers the collage only when a set has 2 finished photos", () => {
    mockUseGenerationSets.mockReturnValue(page([set()]));
    const { unmount } = render(<HistoryPage />);
    expect(screen.queryByText("Kolase 2 Foto")).not.toBeInTheDocument();
    unmount();
    mockUseGenerationSets.mockReturnValue(
      page([set({ ai_generations: [gen(), gen({ id: "g2", image_role: "angle" })] })]),
    );
    render(<HistoryPage />);
    fireEvent.click(screen.getByText("Kolase 2 Foto"));
    expect(screen.getByText("Kolase 2 foto: pilih foto kiri lalu foto kanan")).toBeInTheDocument();
  });

  it("offers the collage from product photos even without generated photos", () => {
    mockProductPhotos.mockReturnValue([
      { url: "https://res/u.jpg", thumb: "https://res/u-t.jpg", label: "Foto Utama" },
      { url: "https://res/d.jpg", thumb: "https://res/d-t.jpg", label: "Foto Detail 1" },
    ]);
    mockUseGenerationSets.mockReturnValue(page([set({ ai_generations: [] })]));
    render(<HistoryPage />);
    fireEvent.click(screen.getByText("Kolase 2 Foto"));
    expect(screen.getByText("Foto di produk")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pilih Foto Detail 1" })).toBeInTheDocument();
  });

  it("lists products with photos that were never generated and filters them by search", () => {
    mockUngenerated.mockReturnValue([
      { kode: "D-90-SFN", nama: "Gamis Sifon", image: "https://res/a.jpg" },
      { kode: "D-91-OSK", nama: null, image: "https://res/b.jpg" },
    ]);
    mockUseGenerationSets.mockReturnValue(page([set()]));
    render(<HistoryPage />);
    expect(screen.getByText("Sudah ada foto, belum pernah digenerate (2)")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Cari riwayat"), { target: { value: "sifon" } });
    expect(screen.getByText("Sudah ada foto, belum pernah digenerate (1)")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Buka D-91-OSK" })).not.toBeInTheDocument();
  });

  it("opens a never-generated product and searches for it", async () => {
    mockUngenerated.mockReturnValue([{ kode: "D-90-SFN", nama: null, image: "https://res/a.jpg" }]);
    mockEnsureSet.mockResolvedValueOnce("s-new");
    mockUseGenerationSets.mockReturnValue(page([set()]));
    render(<HistoryPage />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Buka D-90-SFN" }));
    });
    expect(mockEnsureSet).toHaveBeenCalledWith("D-90-SFN");
    expect(screen.getByLabelText("Cari riwayat")).toHaveValue("D-90-SFN");
    act(() => vi.advanceTimersByTime(300));
    expect(mockUseGenerationSets).toHaveBeenLastCalledWith("D-90-SFN", 0);
  });

  it("switches the detail when another set is picked", () => {
    mockUseGenerationSets.mockReturnValue(
      page([
        set(),
        set({
          id: "s2",
          product_kode: null,
          sampel_nomor: "SMP-7",
          status: "failed",
          ai_generations: [
            gen({ status: "failed", output_image_url: null, error_message: "Timeout" }),
          ],
        }),
      ]),
    );
    render(<HistoryPage />);
    fireEvent.click(screen.getByText("SMP-7"));
    expect(screen.getByText("Sampel")).toBeInTheDocument();
    expect(screen.getByText("Timeout")).toBeInTheDocument();
  });

  it("debounces search and goes back to the first page", () => {
    mockUseGenerationSets.mockReturnValue(page([set()], 25));
    render(<HistoryPage />);
    fireEvent.click(screen.getByRole("button", { name: /Berikutnya/ }));
    expect(mockUseGenerationSets).toHaveBeenLastCalledWith("", 1);
    fireEvent.change(screen.getByLabelText("Cari riwayat"), { target: { value: "D-01" } });
    act(() => vi.advanceTimersByTime(300));
    expect(mockUseGenerationSets).toHaveBeenLastCalledWith("D-01", 0);
  });

  it("shows pagination and disables the edges", () => {
    mockUseGenerationSets.mockReturnValue(page([set()], 25));
    render(<HistoryPage />);
    expect(screen.getByText("25 riwayat · halaman 1 dari 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sebelumnya/ })).toBeDisabled();
  });
});
