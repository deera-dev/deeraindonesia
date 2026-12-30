import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";
import { createWrapper } from "../../../../../../test/utils";
import { useHppTemplateFilterStore } from "../store";
import { api, batch, resetKit, template } from "./hppTestKit";

vi.mock("../api", async () => (await import("./hppTestKit")).api);
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("@deera/shared/features/products/hooks", async () => {
  const { data } = await import("./hppTestKit");
  return {
    useProducts: () => ({ products: data.products }),
    useInvalidateProducts: () => vi.fn(),
  };
});
vi.mock("../../produksi-record/hooks", async () => {
  const { data } = await import("./hppTestKit");
  return { useBatches: () => ({ batches: data.batches, loading: false }) };
});
vi.mock("@deera/shared/features/search/hooks", () => ({
  useSearchDialog: () => ({ hasHeaderButton: false }),
  useSearchTarget: vi.fn(),
}));
vi.mock("../../../shared/components/ProduksiLayout", () => ({
  default: ({ children }: { children: unknown }) => <div>{children as never}</div>,
}));

import ProduksiHPPPage from "./ProduksiHPPPage";

const user = userEvent.setup();
const press = async (name: string | RegExp) =>
  user.click(await screen.findByRole("button", { name }));

beforeEach(async () => {
  useHppTemplateFilterStore.getState().resetAll();
  resetKit({
    products: [
      { kode: "D-07-OSK", bahan: "Oskelin", warna: ["HITAM", "MERAH"] },
      { kode: "D-02-SFN", bahan: "Sifon" },
    ],
    templates: [
      template(),
      template({ id: "t2", kode_produk: "D-02-SFN", total_hpp: 60000, bordir: 0 }),
    ],
    batches: [batch("D-07-OSK")],
  });
  stubScreenWidth(1440);
  render(<ProduksiHPPPage />, { wrapper: createWrapper() });
  await waitFor(() => expect(screen.queryByText("Memuat...")).not.toBeInTheDocument());
  await user.click(screen.getByRole("tab", { name: "Semua HPP" }));
});
afterEach(() => vi.unstubAllGlobals());

describe("Semua HPP on a laptop", () => {
  it("is a table whose clicked row shows its costs beside it", async () => {
    const row = await screen.findByRole("row", { name: /D-07-OSK/ });
    expect(row).toHaveTextContent("Rp 85.000Oskelin, Wolfis");
    await user.click(within(row).getByText("Rp 85.000"));
    const detail = screen.getByRole("dialog", { name: "D-07-OSK" });
    expect(within(detail).getByText("Bordir")).toBeInTheDocument();
    await press("Lihat HPP D-02-SFN");
    expect(screen.queryByRole("dialog", { name: "D-07-OSK" })).toBeNull();
    expect(
      within(screen.getByRole("dialog", { name: "D-02-SFN" })).queryByText("Bordir"),
    ).toBeNull();
  });

  it("keeps the detail while its form is open, and drops it once deleted", async () => {
    await press("Lihat HPP D-02-SFN");
    const detail = () => screen.queryByRole("dialog", { name: "D-02-SFN" });
    await user.click(within(detail()!).getByRole("button", { name: "Ubah" }));
    expect(screen.getByRole("region", { name: "HPP D-02-SFN" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(detail()).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Kembali" }));

    api.fetchHppTemplates.mockResolvedValue([template()]);
    await user.click(within(detail()!).getByRole("button", { name: "Aksi lain untuk D-02-SFN" }));
    await user.click(screen.getByRole("menuitem", { name: "Hapus" }));
    const ask = within(screen.getByRole("dialog", { name: "Hapus HPP?" }));
    await user.click(ask.getByRole("button", { name: "Hapus" }));
    await waitFor(() => expect(detail()).toBeNull());
  });
});
