import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";
import { createWrapper } from "../../../../../../test/utils";
import { api, bahanRow, resetApi } from "./bahanTestKit";

const h = vi.hoisted(() => ({ toast: { success: vi.fn(), error: vi.fn(), undo: vi.fn() } }));

vi.mock("../api", async () => (await import("./bahanTestKit")).api);
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: h.toast }));
vi.mock("@deera/shared/features/auth/hooks", () => ({ useAuth: () => ({ user: null }) }));
vi.mock("@deera/shared/features/search/hooks", () => ({
  useSearchDialog: () => ({ hasHeaderButton: false }),
  useSearchTarget: vi.fn(),
}));
vi.mock("@deera/shared/lib/bepUtils", () => ({ localDateStr: () => "2026-04-20" }));
vi.mock("../../../shared/components/ProduksiLayout", () => ({
  default: ({ children }: { children: unknown }) => <div>{children as never}</div>,
}));

import ProduksiBahanPage from "./ProduksiBahanPage";

const user = userEvent.setup();
const tab = (name: RegExp) => user.click(screen.getByRole("tab", { name }));
const row = (name: RegExp) => screen.findByRole("row", { name });

const wolfis = bahanRow({ catatan: "Buat Lebaran" });
const late = bahanRow({ id: "b3", nama_bahan: "Katun", jatuh_tempo: "2026-04-01" });
const loan = bahanRow({
  id: "p1",
  nama_bahan: "Rayon",
  arah_pinjam: "masuk",
  nama_pemberi: "Toko A",
  jumlah_warna: 3,
});

beforeEach(() => {
  vi.clearAllMocks();
  resetApi({ pembelian: [wolfis, late], pinjam: [loan] });
  api.fetchStokBahan.mockResolvedValue([
    { nama_bahan: "Wolfis", satuan: "yard", stok_sisa: -5, total_masuk: 10, total_keluar: 15 },
    { nama_bahan: "Katun", satuan: "yard", stok_sisa: 20, total_masuk: 30, total_keluar: 10 },
  ]);
  stubScreenWidth(1440);
  render(<ProduksiBahanPage />, { wrapper: createWrapper() });
});
afterEach(() => vi.unstubAllGlobals());

describe("Bahan on a laptop", () => {
  it("puts the bills in one table with a heading per month, and pays from the row", async () => {
    expect(await row(/^Lewat jatuh tempo/)).toHaveTextContent("Rp 150.000");
    expect(screen.getByText("3 tagihan").parentElement).toHaveTextContent("Belum lunasRp 450.000");
    const wolfisRow = await row(/Wolfis/);
    for (const text of ["WLF-01", "10 yard", "Rp 15.000", "Rp 150.000", "Buat Lebaran"]) {
      expect(within(wolfisRow).getByText(text)).toBeInTheDocument();
    }
    expect(within(await row(/Rayon/)).getByText("Pinjam dari Toko A")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Lunas Wolfis, Rp 150.000" }));
    await waitFor(() => expect(api.toggleLunas).toHaveBeenCalledWith("bahan_pembelian", wolfis));
    expect(screen.queryByRole("region", { name: "Wolfis" })).toBeNull();
  });

  it("opens the form from anywhere in a row", async () => {
    await row(/Wolfis/);
    await tab(/^Pinjam/);
    await user.click(within(await row(/Rayon/)).getByText("3 warna"));
    expect(screen.getByRole("region", { name: "Rayon" })).toBeInTheDocument();
  });

  it("shows what came in, what was used and what is left side by side", async () => {
    await row(/Wolfis/);
    await tab(/^Stok/);
    expect(
      within(await screen.findByRole("region", { name: "Stok minus" })).getByRole("row", {
        name: /Wolfis/,
      }),
    ).toHaveTextContent("Wolfis1015-5 yard");
    expect(await row(/Katun/)).toHaveTextContent("Katun301020 yard");
  });
});
