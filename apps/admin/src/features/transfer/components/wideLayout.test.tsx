import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";
import { TestRouter } from "../../../shared/testing/TestRouter";

vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));
vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "admin@deera.id" } }),
}));
vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: () => ({ products: [] }),
}));

const h = vi.hoisted(() => ({ create: vi.fn(), approve: vi.fn() }));
const transfer = (id: string, to: string) => ({
  id,
  transfer_no: `SJ-${id}`,
  from_location: "gudang",
  to_location: to,
  status: "pending",
  created_by: "kasir@deera.id",
  created_at: "2026-12-29T03:00:00Z",
  items: [{ kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 5 }],
});
const transfers = [transfer("t1", "cideng"), transfer("t2", "tegalgubug")];
vi.mock("@deera/shared/features/transfers/hooks", () => ({
  useTransfers: () => ({ transfers, loading: false, reload: vi.fn() }),
  usePendingTransferCount: () => 2,
  useApproveTransfer: () => h.approve,
  useRejectTransfer: () => vi.fn(),
  useDeleteTransfer: () => vi.fn(),
  useCreateTransfer: () => h.create,
  useUpdateTransfer: () => vi.fn(),
}));
const stock = ["HITAM", "NAVY"].map((warna, i) => ({
  id: `s${i}`,
  kode: "D-01-OSK",
  size: "Midi",
  warna,
  gudang: 5,
  cideng: 0,
  tegalgubug: 0,
}));
vi.mock("@deera/shared/features/stok/hooks", () => ({
  useStokByLocation: () => ({ items: stock, loading: false }),
}));

const { default: TransferPage } = await import("./TransferPage");
const { default: TransferForm } = await import("./TransferForm");

beforeEach(() => {
  localStorage.clear();
  stubScreenWidth(1440);
});
afterEach(() => vi.unstubAllGlobals());

it("a transfer opens beside the list, another click swaps it", async () => {
  render(
    <TestRouter>
      <TransferPage />
    </TestRouter>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Lihat isi SJ-t1" }));
  expect(screen.getByRole("dialog", { name: "Gudang → Cideng" })).toHaveTextContent("SJ-t1");
  expect(document.documentElement.dataset.dock).toBe("default");
  await userEvent.click(screen.getByRole("button", { name: "Lihat isi SJ-t2" }));
  const detail = screen.getByRole("dialog", { name: "Gudang → Tegalgubug" });
  expect(screen.getAllByRole("dialog")).toHaveLength(1);
  await userEvent.click(within(detail).getByRole("button", { name: "Setujui 5 pcs" }));
  expect(h.approve).toHaveBeenCalledWith(transfers[1]);
});

it("the form keeps the picked list and its total beside the products", async () => {
  h.create.mockResolvedValue(transfers[0]);
  render(<TransferForm onClose={vi.fn()} onSaved={vi.fn()} />);
  const pick = (group: string, name: string) =>
    userEvent.click(
      within(screen.getByRole("group", { name: group })).getByRole("button", { name }),
    );
  await pick("Dari", "Gudang");
  await pick("Ke", "Cideng");
  const panel = screen.getByRole("complementary", { name: "Isi transfer" });
  expect(panel).toHaveTextContent("Belum ada barang");
  await userEvent.click(screen.getByRole("button", { name: "Tambah 1 seri D-01-OSK Midi" }));
  expect(panel).toHaveTextContent("Midi: Hitam 1, Navy 1");
  expect(within(panel).getByRole("status")).toHaveTextContent("1 kode2 pcs");
  await userEvent.click(within(panel).getByRole("button", { name: "Buat Surat Jalan" }));
  await waitFor(() => expect(h.create).toHaveBeenCalled());
});
