import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../pelanggan", () => ({ useReturnableSales: vi.fn() }));

import type { LocalSale } from "../../../lib/db";
import { useReturnableSales } from "../../pelanggan";
import ReturModal from "./ReturModal";

const sale = {
  id: 1,
  client_ref: "ref-1",
  date: "2026-12-27",
  created_at: "2026-12-27T02:00:00Z",
  location: "gudang",
  buyer_name: "SITI",
  items: [{ kode: "D-01", size: "Midi", harga: 100000, qty: 2, warna: null }],
} as LocalSale;
const other = {
  ...sale,
  id: "s2",
  client_ref: "ref-2",
  date: "2026-10-08",
  location: "cideng",
  discount: 20000,
  total: 180000,
  items: [{ kode: "D-02", size: "Midi", harga: 100000, qty: 2, warna: null }],
} as unknown as LocalSale;

function found(sales: LocalSale[], extra = {}) {
  vi.mocked(useReturnableSales).mockReturnValue({
    sales,
    loading: false,
    isLocalOnly: false,
    ...extra,
  });
}

function open(props = {}) {
  const onConfirm = vi.fn();
  render(
    <ReturModal
      sale={sale}
      onClose={vi.fn()}
      onConfirm={onConfirm}
      saving={false}
      canCombine
      {...props}
    />,
  );
  return onConfirm;
}

const addButton = () => screen.queryByRole("button", { name: "Tambah dari transaksi lain" });
const picker = () => within(screen.getByRole("dialog", { name: "Transaksi lain" }));

function pickOther() {
  fireEvent.click(addButton() as HTMLElement);
  fireEvent.click(picker().getByRole("button", { name: /8 Okt 2026/ }));
}

beforeEach(() => {
  vi.clearAllMocks();
  found([{ ...sale, id: "s1" } as unknown as LocalSale, other]);
});

describe("ReturModal over several sales", () => {
  it("adds another sale of the buyer and confirms both, each with its own discount", () => {
    const onConfirm = open();
    fireEvent.click(screen.getByRole("button", { name: "Tambah D-01 Midi" }));
    fireEvent.click(addButton() as HTMLElement);
    expect(picker().getAllByRole("article")).toHaveLength(1);
    fireEvent.click(picker().getByRole("button", { name: /8 Okt 2026/ }));
    fireEvent.click(screen.getByRole("button", { name: "Tambah D-02 Midi" }));

    expect(screen.getByText("Kembali ke Gudang, Cideng")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Total retur, 2 pcsRp 190.000");
    fireEvent.click(screen.getByRole("button", { name: "Konfirmasi Retur" }));
    expect(onConfirm).toHaveBeenCalledWith([
      expect.objectContaining({ originalSale: sale, total: 100000 }),
      expect.objectContaining({ originalSale: other, total: 90000 }),
    ]);
    const [parts] = onConfirm.mock.calls[0];
    expect(parts[0].clientRef).not.toBe(parts[1].clientRef);
  });

  it("leaves out a sale nothing was taken from, and lets an added one be cancelled", () => {
    const onConfirm = open();
    pickOther();
    fireEvent.click(screen.getByRole("button", { name: "Tambah D-02 Midi" }));
    fireEvent.click(screen.getByRole("button", { name: "Konfirmasi Retur" }));
    expect(onConfirm.mock.calls[0][0]).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: /Batalkan transaksi/ }));
    expect(screen.queryByText("D-02")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Konfirmasi Retur" })).toBeDisabled();
  });

  it("finds a sale by code when there are many", () => {
    found(
      Array.from({ length: 7 }, (_, i) => ({
        ...other,
        id: `x${i}`,
        client_ref: `x${i}`,
        items: [{ kode: `D-1${i}`, size: "Midi", harga: 1000, qty: 1 }],
      })) as unknown as LocalSale[],
    );
    open();
    fireEvent.click(addButton() as HTMLElement);
    fireEvent.change(picker().getByLabelText("Cari kode barang"), { target: { value: "d-13" } });
    expect(picker().getAllByRole("article")).toHaveLength(1);
    expect(picker().getByText("D-13")).toBeInTheDocument();
  });

  it("says when only this phone's sales are shown, and when there are none", () => {
    found([], { isLocalOnly: true });
    open();
    fireEvent.click(addButton() as HTMLElement);
    expect(picker().getByText(/cuma transaksi yang ada di HP ini/)).toBeInTheDocument();
    expect(picker().getByText(/Tidak ada transaksi lain/)).toBeInTheDocument();
  });

  it("is not offered for Tukar Tambah or a sale without a buyer", () => {
    open({ canCombine: false });
    expect(addButton()).not.toBeInTheDocument();
    open({ sale: { ...sale, buyer_name: " " } });
    expect(addButton()).not.toBeInTheDocument();
  });
});
