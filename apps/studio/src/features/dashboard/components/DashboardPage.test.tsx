import { screen } from "@testing-library/react";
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
  const actual = await importOriginal<Record<string, unknown>>();
  return { ...actual, useDashboard: () => mockUseDashboard() };
});
const mockUngenerated = vi.fn(() => ({ products: [] }));
vi.mock("../../history", () => ({ useUngeneratedProducts: () => mockUngenerated() }));
vi.mock("./FalCreditCard", () => ({ FalCreditCard: () => <div>kartu kredit fal</div> }));

const { default: DashboardPage } = await import("./DashboardPage");

const stats = {
  skuThisMonth: 4,
  contentThisMonth: 2,
  costThisMonth: 25000,
  activeModels: 3,
  breakdown: [{ label: "Foto produk (Generate)", rp: 25000 }],
  attention: [
    {
      key: "set-1",
      label: "Set D-01",
      sub: "Generate foto gagal",
      to: "/hasil-foto/$setId",
      setId: "s1",
    },
  ],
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
      tone: "neutral",
    },
  ],
};

const render = () =>
  renderWithRouter({
    initialPath: "/",
    routes: {
      "/": DashboardPage,
      "/hasil-foto": () => null,
      "/hasil-foto/$setId": () => null,
      "/content": () => null,
      "/generate": () => null,
      "/generate-bebas": () => null,
    },
  });

beforeEach(() => {
  mockUseDashboard.mockReset();
  mockUngenerated.mockReturnValue({ products: [] });
});

describe("DashboardPage", () => {
  it("menyapa user yang login", async () => {
    mockUseDashboard.mockReturnValue({ stats: null, loading: true, error: null });
    await render();
    expect(screen.getByText(/, DENNY$/)).toBeInTheDocument();
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("tidak memasang menu sendiri; tombol Keluar ada di kerangka aplikasi", async () => {
    mockUseDashboard.mockReturnValue({ stats: null, loading: true, error: null });
    await render();
    expect(screen.queryByRole("button", { name: "Keluar" })).toBeNull();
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
    expect(screen.getByText("Rp 25.000")).toBeInTheDocument();
    expect(screen.getByText("25 rb")).toBeInTheDocument();
    expect(screen.getByText("kartu kredit fal")).toBeInTheDocument();
    expect(screen.getByText("Generate foto gagal").closest("a")).toHaveAttribute(
      "href",
      "/hasil-foto/s1",
    );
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

  it("puts products without AI photos first in Perlu tindakan", async () => {
    mockUseDashboard.mockReturnValue({ stats, loading: false, error: null });
    mockUngenerated.mockReturnValue({
      products: ["D-01", "D-02", "D-03", "D-04"].map((kode) => ({ kode })),
    } as never);
    await render();
    const item = screen.getByText("4 produk tanpa foto AI").closest("a");
    expect(item).toHaveAttribute("href", "/generate");
    expect(screen.getByText("D-01, D-02, D-03, dll")).toBeInTheDocument();
    const failed = screen.getByText("Set D-01").closest("a");
    expect(
      item!.compareDocumentPosition(failed as never) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("shows the four work tiles even while loading", async () => {
    mockUseDashboard.mockReturnValue({ stats: null, loading: true, error: null });
    await render();
    expect(screen.getByRole("link", { name: "Generate Produk" })).toHaveAttribute(
      "href",
      "/generate",
    );
    expect(screen.getByRole("link", { name: "Generate Bebas" })).toHaveAttribute(
      "href",
      "/generate-bebas",
    );
    expect(screen.getByRole("link", { name: "Hasil Foto" })).toHaveAttribute("href", "/hasil-foto");
    expect(screen.getByRole("link", { name: "Konten" })).toHaveAttribute("href", "/content");
  });

  it("counts the items in Perlu tindakan", async () => {
    mockUseDashboard.mockReturnValue({ stats, loading: false, error: null });
    await render();
    const panel = screen.getByRole("region", { name: "Perlu tindakan" });
    expect(panel).toHaveTextContent("Perlu tindakan1");
  });
});
