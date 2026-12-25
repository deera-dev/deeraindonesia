import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../../../../../test/helpers/renderWithRouter.jsx";

const signOut = vi.fn();
vi.mock("@deera/shared/features/auth/hooks", () => ({
  signOut: (...args) => signOut(...args),
  displayName: (user) => (user ? "DENNY" : "-"),
  useAuth: () => ({ user: { email: "denny@deera.id" } }),
}));

const mockUseDashboard = vi.fn();
vi.mock("../hooks", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useDashboard: () => mockUseDashboard() };
});
vi.mock("./FalCreditCard", () => ({ FalCreditCard: () => <div>kartu kredit fal</div> }));

const { default: DashboardPage } = await import("./DashboardPage");

const stats = {
  skuThisMonth: 4,
  contentThisMonth: 2,
  costThisMonth: 25000,
  activeModels: 3,
  breakdown: [{ label: "Foto produk (Generate/History)", rp: 25000 }],
  attention: [{ key: "set-1", label: "Set D-01", sub: "Generate foto gagal" }],
  recent: [
    {
      key: "set-1",
      kind: "generate",
      label: "Set foto D-01",
      sub: "Gagal",
      createdAt: new Date().toISOString(),
      tone: "danger",
    },
    {
      key: "post-1",
      kind: "content",
      label: "Konten D-02",
      sub: "Draft",
      createdAt: new Date().toISOString(),
      tone: "muted",
    },
  ],
};

const render = () =>
  renderWithRouter({
    initialPath: "/",
    routes: { "/": DashboardPage, "/hasil-foto": () => null, "/content": () => null },
  });

beforeEach(() => mockUseDashboard.mockReset());

describe("DashboardPage", () => {
  it("menyapa user yang login", async () => {
    mockUseDashboard.mockReturnValue({ stats: null, loading: true, error: null });
    await render();
    expect(screen.getByText(/, DENNY$/)).toBeInTheDocument();
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("tombol Keluar memanggil signOut", async () => {
    mockUseDashboard.mockReturnValue({ stats: null, loading: true, error: null });
    await render();
    fireEvent.click(screen.getByRole("button", { name: "Keluar" }));
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it("menampilkan pesan kalau gagal memuat", async () => {
    mockUseDashboard.mockReturnValue({ stats: null, loading: false, error: new Error("x") });
    await render();
    expect(screen.getByText(/Gagal memuat ringkasan/)).toBeInTheDocument();
  });

  it("menampilkan angka, rincian, perhatian, dan aktivitas", async () => {
    mockUseDashboard.mockReturnValue({ stats, loading: false, error: null });
    await render();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getAllByText("Rp 25.000")).toHaveLength(2);
    expect(screen.getByText("kartu kredit fal")).toBeInTheDocument();
    expect(screen.getByText("Generate foto gagal")).toBeInTheDocument();
    expect(screen.getByText("Set foto D-01").closest("a")).toHaveAttribute("href", "/hasil-foto");
    expect(screen.getByText("Konten D-02").closest("a")).toHaveAttribute("href", "/content");
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("menampilkan keadaan kosong", async () => {
    mockUseDashboard.mockReturnValue({
      stats: { ...stats, breakdown: [], attention: [], recent: [] },
      loading: false,
      error: null,
    });
    await render();
    expect(screen.getByText("Belum ada biaya tercatat bulan ini.")).toBeInTheDocument();
    expect(screen.getByText(/Semua lancar/)).toBeInTheDocument();
    expect(screen.getByText("Belum ada aktivitas.")).toBeInTheDocument();
  });
});
