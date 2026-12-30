import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../../../../../test/helpers/renderWithRouter.jsx";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";

vi.mock("@deera/shared/features/auth/hooks", () => ({
  displayName: () => "DENNY",
  useAuth: () => ({ user: {} }),
}));
const stats = {
  skuThisMonth: 4,
  contentThisMonth: 2,
  costThisMonth: 25000,
  activeModels: 3,
  breakdown: [{ label: "Foto produk", rp: 25000 }],
  attention: [{ key: "p", label: "Konten D-01", sub: "Terlambat", to: "/content" }],
  recent: [],
};
vi.mock("../hooks", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useDashboard: () => ({ stats, loading: false, error: null }),
}));
vi.mock("../../history", () => ({
  useUngeneratedProducts: () => ({ products: [{ kode: "D-09" }] }),
  UngeneratedRow: ({ limit }) => <section aria-label="Belum punya foto">{limit} foto</section>,
}));
vi.mock("./FalCreditCard", () => ({ FalCreditCard: () => <div>kredit</div> }));

const { default: DashboardPage } = await import("./DashboardPage");

beforeEach(() => stubScreenWidth(1440));
afterEach(() => vi.unstubAllGlobals());

describe("DashboardPage on a laptop", () => {
  it("puts what needs doing beside the missing photos, with this month's numbers open", async () => {
    const page = () => null;
    await renderWithRouter({
      initialPath: "/",
      routes: {
        "/": DashboardPage,
        "/hasil-foto": page,
        "/content": page,
        "/generate": page,
        "/generate-bebas": page,
      },
    });
    const todo = screen.getByRole("region", { name: "Perlu tindakan" });
    const missing = screen.getByRole("region", { name: "Belum punya foto" });
    expect(todo.nextElementSibling).toContainElement(missing);
    expect(missing).toHaveTextContent("9 foto");
    expect(screen.getByText("Rp 25.000")).toBeInTheDocument();
  });
});
