import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "denny@deera.id" } }),
  displayName: () => "DENNY",
  signOut: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }) => <a href={to}>{children}</a>,
  useRouterState: () => "/content",
}));
vi.mock("./PostRow", () => ({ PostRow: ({ post }) => <div>{post.product_kode}</div> }));
vi.mock("./NewPostPanel", () => ({
  NewPostPanel: ({ productKode, onClose }) => (
    <button type="button" onClick={onClose}>
      panel baru {productKode}
    </button>
  ),
}));

const mockUseContentPosts = vi.fn();
vi.mock("../hooks", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    useContentPosts: (...args) => mockUseContentPosts(...args),
    useContentCalendar: () => ({ run: vi.fn(), running: false, progress: null }),
  };
});

import ContentPage from "./ContentPage";

const page = (posts, total = posts.length) => ({ posts, total, loading: false, error: null });

beforeEach(() => {
  vi.useFakeTimers();
  mockUseContentPosts.mockReset();
});
afterEach(() => vi.useRealTimers());

describe("ContentPage", () => {
  it("shows loading, error and empty states", () => {
    mockUseContentPosts.mockReturnValue({ ...page([]), loading: true });
    const { rerender } = render(<ContentPage />);
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
    mockUseContentPosts.mockReturnValue({ ...page([]), error: new Error("x") });
    rerender(<ContentPage />);
    expect(screen.getByText(/Gagal memuat konten/)).toBeInTheDocument();
    mockUseContentPosts.mockReturnValue(page([]));
    rerender(<ContentPage />);
    expect(screen.getByText("Belum ada konten dibuat.")).toBeInTheDocument();
  });

  it("shows no extra line when every post is in", () => {
    mockUseContentPosts.mockReturnValue(page([{ id: "p1", product_kode: "D-01" }]));
    render(<ContentPage />);
    expect(screen.getByText("D-01")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Muat yang lebih lama" })).toBeNull();
  });

  it("says when older posts are not loaded and loads them on request", () => {
    mockUseContentPosts.mockReturnValue(page([{ id: "p1", product_kode: "D-01" }], 620));
    render(<ContentPage />);
    expect(mockUseContentPosts).toHaveBeenLastCalledWith("", 10);
    expect(screen.getByText(/Baru 1 konten terbaru yang dimuat dari 620/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Muat yang lebih lama" }));
    expect(mockUseContentPosts).toHaveBeenLastCalledWith("", 20);
  });

  it("debounces search and starts again from the newest posts", () => {
    mockUseContentPosts.mockReturnValue(page([{ id: "p1", product_kode: "D-01" }], 60));
    render(<ContentPage />);
    fireEvent.click(screen.getByRole("button", { name: "Muat yang lebih lama" }));
    fireEvent.change(screen.getByLabelText("Cari kode produk"), { target: { value: "D-09" } });
    act(() => vi.advanceTimersByTime(300));
    expect(mockUseContentPosts).toHaveBeenLastCalledWith("D-09", 10);
  });

  it("opens and closes the new post panel", () => {
    mockUseContentPosts.mockReturnValue(page([]));
    render(<ContentPage />);
    fireEvent.click(screen.getByRole("button", { name: /Buat Konten/ }));
    expect(screen.queryByRole("button", { name: /Buat Konten/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "panel baru" }));
    expect(screen.getByRole("button", { name: /Buat Konten/ })).toBeInTheDocument();
  });

  it("starts a post for the product from the result page, only once", () => {
    mockUseContentPosts.mockReturnValue(page([]));
    render(<ContentPage productKode="D-118-RTW" />);
    fireEvent.click(screen.getByRole("button", { name: "panel baru D-118-RTW" }));
    fireEvent.click(screen.getByRole("button", { name: /Buat Konten/ }));
    expect(screen.getByRole("button", { name: "panel baru" })).toBeInTheDocument();
  });

  it("shows a to-do list with today first and posted ones folded", () => {
    const at = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
    const post = (id: string, over: Record<string, unknown>) => ({
      id,
      product_kode: id,
      status: "scheduled",
      scheduled_at: null,
      published_at: null,
      ...over,
    });
    mockUseContentPosts.mockReturnValue(
      page([
        post("D-DRAFT", { status: "draft" }),
        post("D-NEXT", { scheduled_at: at(3) }),
        post("D-LATE", { scheduled_at: at(-3) }),
        post("D-TODAY", { scheduled_at: at(0) }),
        post("D-DONE", { status: "published", published_at: at(-1) }),
      ]),
    );
    render(<ContentPage />);
    const labels = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(labels.slice(0, 4)).toEqual(["Hari ini", "Terlewat", "Terjadwal", "Draft"]);
    expect(screen.queryByText("D-DONE")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Sudah diposting/ }));
    expect(screen.getByText("D-DONE")).toBeInTheDocument();
  });

  it("opens and closes the monthly schedule panel", () => {
    mockUseContentPosts.mockReturnValue(page([]));
    render(<ContentPage />);
    fireEvent.click(screen.getByRole("button", { name: "Aksi lain" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Isi jadwal sebulan" }));
    expect(screen.getByText("Jadwal Konten Sebulan")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Aksi lain" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tutup jadwal" }));
    expect(screen.queryByText("Jadwal Konten Sebulan")).toBeNull();
  });
});
