import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";
import { createWrapper } from "../../../../../../test/utils";
import { api, kirimRow, PRODUCTS, resetApi } from "./cmtTestKit";

const h = vi.hoisted(() => ({ toast: { success: vi.fn(), error: vi.fn(), warn: vi.fn() } }));

vi.mock("../api", async () => (await import("./cmtTestKit")).api);
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: h.toast }));
vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "a@b.com" } }),
}));
vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: () => ({ products: PRODUCTS }),
}));
vi.mock("@deera/shared/features/search/hooks", () => ({
  useSearchDialog: () => ({ hasHeaderButton: false }),
  useSearchTarget: vi.fn(),
  highlightRecord: vi.fn(),
}));
vi.mock("@deera/shared/lib/bepUtils", () => ({ localDateStr: () => "2026-12-29" }));
vi.mock("../../../shared/components/ProduksiLayout", () => ({
  default: ({ children }: { children: unknown }) => <div>{children as never}</div>,
}));

import CmtPage from "./CmtPage";

const user = userEvent.setup();
const press = async (name: string | RegExp) =>
  user.click(await screen.findByRole("button", { name }));
const tab = (name: RegExp) => user.click(screen.getByRole("tab", { name }));
const row = (name: RegExp) => screen.findByRole("row", { name });

beforeEach(() => {
  vi.clearAllMocks();
  resetApi();
  stubScreenWidth(1440);
  api.fetchCmtJahitKirim.mockResolvedValue([
    kirimRow({ estimasi_selesai: "2026-12-26" }),
    kirimRow({ id: "r2", kirim_no: "CMT-2", nama_vendor: "Pak Ebot", kode_produk: "D-02-SFN" }),
    kirimRow({
      id: "r3",
      kirim_no: "CMT-3",
      nama_vendor: "Bu Ani",
      status: "setor",
      qty_setor: 8,
    }),
  ]);
  render(<CmtPage />, { wrapper: createWrapper() });
});
afterEach(() => vi.unstubAllGlobals());

describe("CMT on a laptop", () => {
  it("shows the shipments as a table, and swaps the one that stands beside it", async () => {
    expect(await row(/Bu Tini/)).toHaveTextContent("Bu TiniD-01-OSK 101 DesTelat 3 hari");
    await user.click(within(await row(/Bu Tini/)).getByText("Telat 3 hari"));
    expect(screen.getByRole("region", { name: "Bu Tini" })).toHaveAttribute("data-docked", "true");
    await press("Buka kiriman Pak Ebot, CMT-2");
    expect(screen.queryByRole("region", { name: "Bu Tini" })).toBeNull();
    const detail = within(screen.getByRole("region", { name: "Pak Ebot" }));
    expect(detail.getByRole("heading", { name: "D-02-SFN" })).toBeInTheDocument();
  });

  it("keeps a wage that is typed but not saved when another row is clicked", async () => {
    await press("Buka kiriman Bu Tini, CMT-1");
    const wage = screen.getByLabelText("Upah per pcs");
    await user.clear(wage);
    await user.type(wage, "9000");
    await press("Buka kiriman Pak Ebot, CMT-2");
    await tab(/^Belum dibayar/);
    expect(h.toast.warn).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("region", { name: "Bu Tini" })).toBeInTheDocument();
    expect(screen.getByLabelText("Upah per pcs")).toHaveValue("9.000");
    await press("Tutup");
    await press("Buka kiriman Pak Ebot, CMT-2");
    expect(screen.getByRole("region", { name: "Pak Ebot" })).toBeInTheDocument();
    expect(screen.getByLabelText("Upah per pcs")).toHaveValue("7.000");
  });

  it("has the money and the pay button on Belum dibayar", async () => {
    await row(/Bu Tini/);
    await tab(/^Belum dibayar/);
    const ani = await row(/Bu Ani/);
    expect(ani).toHaveTextContent("Rp 56.000");
    await user.click(within(ani).getByRole("button", { name: "Dibayar" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("lists CMT Full in columns", async () => {
    api.fetchCmtFullKirim.mockResolvedValue([
      {
        id: "f1",
        nama_vendor: "Bu Sari",
        tanggal_kirim: "2026-12-20",
        estimasi_selesai: null,
        bahan: [{ nama_bahan: "Wolfis", kode_bahan: null, satuan: "yard", jumlah: 40 }],
        catatan: null,
      },
    ]);
    await row(/Bu Tini/);
    await tab(/^CMT Full/);
    expect(await row(/Bu Sari/)).toHaveTextContent("Wolfis, 40 yard20 Des-");
    await press("Hapus kiriman bahan Bu Sari");
    await press("Ya, hapus");
    await waitFor(() => expect(api.deleteCmtFullKirim).toHaveBeenCalled());
  });
});
