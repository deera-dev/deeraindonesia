import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";
import { createWrapper } from "../../../../../../test/utils";
import { api, PRODUCTS, resetApi } from "./batchTestKit";

const h = vi.hoisted(() => ({ navigate: vi.fn(), setTarget: vi.fn() }));

vi.mock("../api", async () => (await import("./batchTestKit")).api);
vi.mock("@deera/shared/features/products/hooks", () => ({
  useInvalidateProducts: () => vi.fn(),
  useProducts: () => ({ products: PRODUCTS }),
}));
vi.mock("@deera/shared/features/search/hooks", () => ({
  useSearchDialog: () => ({ hasHeaderButton: false, setTarget: h.setTarget }),
  useSearchTarget: vi.fn(),
  highlightRecord: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => h.navigate,
  useSearch: () => ({}),
}));
vi.mock("../../../shared/components/ProduksiLayout", () => ({
  default: ({ children }: { children: unknown }) => <div>{children as never}</div>,
}));
vi.mock("../../produksi-hpp", async () => ({
  useBahanOptions: () => [],
  useHppTemplates: () => ({ templates: [{ kode_produk: "D-07-OSK" }], loading: false }),
  hasHpp: () => true,
  BahanPickerModal: () => null,
}));
vi.mock("../../produksi-bahan/hooks", () => ({ useInvalidateStokBahan: () => vi.fn() }));
vi.mock("../../produksi-sampel/hooks", async () => import("../../produksi-sampel/utils"));

import ProduksiRecordPage from "./ProduksiRecordPage";

const batch = (o: object) => ({
  tanggal_produksi: "2026-12-01",
  bahan_dipakai: [{ nama_bahan: "Wolfis", kode_bahan: "WLF", satuan: "yard", jumlah: 16 }],
  hpp_snapshot: null,
  created_at: "2026-12-01",
  ...o,
});
const user = userEvent.setup();
const press = async (name: string | RegExp) =>
  user.click(await screen.findByRole("button", { name }));

function open(width: number) {
  stubScreenWidth(width);
  render(<ProduksiRecordPage />, { wrapper: createWrapper() });
}

beforeEach(() => {
  vi.clearAllMocks();
  resetApi();
  api.fetchBatches.mockResolvedValue([
    batch({
      id: "b1",
      batch_no: "PROD-1",
      kode_produk: "D-07-OSK",
      total_kain: 8,
      hpp_per_item: 98000,
      sizes: [
        { size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] },
        { size: "Gamis", warna: [{ warna: "NAVY", qty: 3 }] },
      ],
    }),
    batch({
      id: "b2",
      batch_no: "PROD-2",
      kode_produk: "D-90-WLF",
      total_kain: 6,
      hpp_per_item: 0,
      sizes: [{ size: "Midi", warna: [{ warna: "_", qty: 6 }] }],
    }),
  ]);
});
afterEach(() => vi.unstubAllGlobals());

describe("Batch Produksi on a laptop", () => {
  it("lists the batches as a table and shows a clicked one beside it", async () => {
    open(1440);
    const row = await screen.findByRole("row", { name: /D-07-OSK/ });
    expect(row).toHaveTextContent("01 Des 20268Midi, Gamis2Rp 98.000");
    expect(row).toHaveAttribute("data-record", "b1");

    await user.click(within(row).getByText("Midi, Gamis"));
    const detail = within(screen.getByRole("dialog", { name: "D-07-OSK" }));
    expect(detail.getByRole("row", { name: /NAVY/ })).toHaveTextContent("NAVY033");
    expect(detail.getByText("16 yard")).toBeInTheDocument();

    await press("Buka D-90-WLF, PROD-2");
    expect(screen.queryByRole("dialog", { name: "D-07-OSK" })).toBeNull();
    expect(screen.getByRole("dialog", { name: "D-90-WLF" })).toBeInTheDocument();
  });

  it("changes a batch in its own form, from the row or from the detail", async () => {
    open(1440);
    await press("Ubah jumlah D-90-WLF, PROD-2");
    expect(screen.getByRole("region", { name: "D-90-WLF" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Kembali" }));

    await press("Buka D-07-OSK, PROD-1");
    await press("Ubah jumlah");
    expect(screen.getByRole("region", { name: "D-07-OSK" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.getByLabelText("HITAM Midi")).toHaveValue("5");
    expect(screen.getByRole("dialog", { name: "D-07-OSK" })).toBeInTheDocument();
  });

  it("opens the form right away where there is no room beside the table", async () => {
    open(1100);
    await press("Buka D-07-OSK, PROD-1");
    expect(screen.getByRole("region", { name: "D-07-OSK" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
