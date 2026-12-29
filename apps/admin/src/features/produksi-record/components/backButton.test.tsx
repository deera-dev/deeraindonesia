import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../../test/utils";
import { api, PRODUCTS, resetApi } from "./batchTestKit";

vi.mock("../api", async () => (await import("./batchTestKit")).api);
vi.mock("@deera/shared/features/products/hooks", () => ({
  useInvalidateProducts: () => vi.fn(),
  useProducts: () => ({ products: PRODUCTS }),
}));
vi.mock("@deera/shared/features/search/hooks", () => ({
  useSearchDialog: () => ({ hasHeaderButton: false, setTarget: vi.fn() }),
  useSearchTarget: vi.fn(),
  highlightRecord: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn(), useSearch: () => ({}) }));
vi.mock("../../../shared/components/ProduksiLayout", () => ({
  default: ({ children }: { children: unknown }) => <div>{children as never}</div>,
}));
vi.mock("../../produksi-hpp", async () => ({
  useBahanOptions: () => [],
  useHppTemplates: () => ({ templates: [], loading: false }),
  hasHpp: () => false,
  BahanPickerModal: () => null,
}));
vi.mock("../../produksi-bahan/hooks", () => ({ useInvalidateStokBahan: () => vi.fn() }));
vi.mock("../../produksi-sampel/hooks", async () => import("../../produksi-sampel/utils"));

import ProduksiRecordPage from "./ProduksiRecordPage";

beforeEach(resetApi);

it("the phone's back closes the delete question, then the batch", async () => {
  const user = userEvent.setup();
  api.fetchBatches.mockResolvedValue([
    {
      id: "b1",
      batch_no: "PROD-1",
      kode_produk: "D-07-OSK",
      tanggal_produksi: "2026-12-01",
      total_kain: 5,
      sizes: [{ size: "Midi", warna: [{ warna: "_", qty: 5 }] }],
      bahan_dipakai: [],
      hpp_snapshot: null,
      hpp_per_item: 0,
      created_at: "2026-12-01",
    },
  ]);
  render(<ProduksiRecordPage />, { wrapper: createWrapper() });
  await user.click(await screen.findByRole("button", { name: /^Buka D-07-OSK/ }));
  await user.click(screen.getByRole("button", { name: "Aksi lain untuk D-07-OSK" }));
  await user.click(screen.getByRole("menuitem", { name: "Hapus batch dan produk" }));
  expect(screen.getByRole("dialog", { name: "Hapus batch dan produk?" })).toBeInTheDocument();

  act(() => window.history.back());
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(screen.getByRole("region", { name: "D-07-OSK" })).toBeInTheDocument();

  act(() => window.history.back());
  await waitFor(() => expect(screen.queryByRole("region", { name: "D-07-OSK" })).toBeNull());
  expect(api.deleteBatchAndProduct).not.toHaveBeenCalled();
});
