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
vi.mock("./PostCard", () => ({ PostCard: ({ post }) => <div>{post.product_kode}</div> }));
vi.mock("./NewPostPanel", () => ({
  NewPostPanel: ({ onClose }) => (
    <button type="button" onClick={onClose}>
      panel baru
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

  it("lists posts with pagination", () => {
    mockUseContentPosts.mockReturnValue(page([{ id: "p1", product_kode: "D-01" }], 15));
    render(<ContentPage />);
    expect(screen.getByText("D-01")).toBeInTheDocument();
    expect(screen.getByText("15 konten · halaman 1 dari 2")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Berikutnya/ }));
    expect(mockUseContentPosts).toHaveBeenLastCalledWith("", 1);
  });

  it("debounces search and resets the page", () => {
    mockUseContentPosts.mockReturnValue(page([{ id: "p1", product_kode: "D-01" }], 15));
    render(<ContentPage />);
    fireEvent.click(screen.getByRole("button", { name: /Berikutnya/ }));
    fireEvent.change(screen.getByLabelText("Cari konten"), { target: { value: "D-09" } });
    act(() => vi.advanceTimersByTime(300));
    expect(mockUseContentPosts).toHaveBeenLastCalledWith("D-09", 0);
  });

  it("opens and closes the new post panel", () => {
    mockUseContentPosts.mockReturnValue(page([]));
    render(<ContentPage />);
    fireEvent.click(screen.getByRole("button", { name: /Buat Konten Baru/ }));
    expect(screen.queryByRole("button", { name: /Buat Konten Baru/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "panel baru" }));
    expect(screen.getByRole("button", { name: /Buat Konten Baru/ })).toBeInTheDocument();
  });
  it("opens and closes the monthly schedule panel", () => {
    mockUseContentPosts.mockReturnValue(page([]));
    render(<ContentPage />);
    fireEvent.click(screen.getByRole("button", { name: "Jadwal Sebulan" }));
    expect(screen.getByText("Jadwal Konten Sebulan")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Jadwal Sebulan" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tutup jadwal" }));
    expect(screen.queryByText("Jadwal Konten Sebulan")).toBeNull();
  });
});
