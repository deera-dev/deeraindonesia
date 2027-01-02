import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));

const settle = vi.fn();
const retry = vi.fn();
const loaded = vi.hoisted(() => ({ stocks: {}, loading: false, error: null as unknown }));
vi.mock("../hooks", () => ({
  useFinishingStock: vi.fn(() => ({ ...loaded, retry })),
  useSettleFinishingStock: vi.fn(() => ({ settle, saving: false })),
}));

import type { StockRow } from "../finishingStock";
import { useFinishingStock } from "../hooks";
import FinishingStockModal from "./FinishingStockModal";

const row = (warna: string, cut: number, gudang: number, extra: Partial<StockRow> = {}) => ({
  size: "Midi",
  warna,
  cut,
  gudang,
  out: 0,
  other: 0,
  reject: 0,
  recorded: 0,
  ...extra,
});
const stock = (finished: number, rows: StockRow[], extra = {}) => ({
  finished,
  here: finished,
  counted: null,
  rows,
  stamp: "s",
  ...extra,
});
const D132 = stock(20, [
  row("HITAM", 8, 5, { out: 1 }),
  row("KREM", 5, 6, { out: 1 }),
  row("MERAH", 7, 5, { out: 1 }),
]);

const onClose = vi.fn();
function open(stocks: Record<string, unknown>, more = {}) {
  Object.assign(loaded, { stocks, loading: false, error: null }, more);
  const items = Object.keys(stocks).map((kode_produk) => ({ kode_produk, jumlah: 1 }));
  render(<FinishingStockModal items={items as never} gajianFinishingId="gf-1" onClose={onClose} />);
}
const code = (kode: string) => within(screen.getByRole("region", { name: kode }));
const save = () => screen.getByRole("button", { name: /^Simpan/ });
const sent = () => settle.mock.calls[0][0];

beforeEach(() => {
  vi.clearAllMocks();
  settle.mockResolvedValue({ ditambahkan: 3, dikurangi: 2 });
});

describe("finishing is complete", () => {
  it("D-132-JTB: shows what is left and what changes, and saves without a question", async () => {
    open({ "D-132-JTB": D132 });
    const c = code("D-132-JTB");
    expect(c.getByText("Produksi 20, finishing 20, terjual atau dikirim 3")).toBeInTheDocument();
    expect(c.getByText("Sisa 17 pcs")).toBeInTheDocument();
    const list = c.getByRole("list", { name: "Perubahan Gudang D-132-JTB" });
    expect(within(list).getAllByRole("listitem")[1]).toHaveTextContent("KREMGudang 6 jadi 4");
    expect(screen.getByText("Gudang +3, −2 pcs")).toBeInTheDocument();
    fireEvent.click(save());
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(sent()).toEqual({
      gajianFinishingId: "gf-1",
      codes: [
        {
          kode: "D-132-JTB",
          stamp: "s",
          reject: [],
          later: [],
          gudang: [
            { size: "Midi", warna: "HITAM", qty: 7 },
            { size: "Midi", warna: "KREM", qty: 4 },
            { size: "Midi", warna: "MERAH", qty: 6 },
          ],
        },
      ],
    });
    expect(mockToast.success).toHaveBeenCalledWith("Stok Gudang tersimpan (+3, −2 pcs).");
  });

  it("says so when nothing changes, and when goods lie elsewhere", () => {
    open({ "D-1": stock(20, [row("A", 20, 8, { other: 12 })]) });
    expect(code("D-1").getByText(/Stoknya sudah sama/)).toBeInTheDocument();
    expect(code("D-1").getByText(", 12 di luar Gudang")).toBeInTheDocument();
    expect(screen.getByText("Tidak ada stok yang berubah")).toBeInTheDocument();
    expect(save()).toBeEnabled();
  });
});

describe("fewer finished than cut", () => {
  const short = stock(18, [row("A", 10, 0), row("B", 10, 0)]);

  it("is a reject: only the color is asked", async () => {
    open({ "D-1": short });
    const c = code("D-1");
    expect(c.getByRole("button", { name: "2 pcs reject" })).toHaveAttribute("aria-pressed", "true");
    expect(c.getByText(/pilih 2 pcs lagi/)).toBeInTheDocument();
    expect(save()).toBeDisabled();
    const add = c.getByRole("button", { name: "Tambah D-1 B" });
    fireEvent.click(add);
    fireEvent.click(add);
    expect(c.getByText("Sisa 18 pcs")).toBeInTheDocument();
    fireEvent.click(save());
    await waitFor(() => expect(settle).toHaveBeenCalled());
    expect(sent().codes[0]).toMatchObject({
      reject: [{ size: "Midi", warna: "B", qty: 2 }],
      later: [],
    });
  });

  it("keeps its place while it is being answered", () => {
    open({ "D-132-JTB": D132, "D-1": stock(9, [row("A", 10, 0), row("B", 0, 0)]), "D-2": short });
    const order = () => screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(order()).toEqual(["D-2", "D-132-JTB", "D-1"]);
    const add = code("D-2").getByRole("button", { name: "Tambah D-2 B" });
    fireEvent.click(add);
    fireEvent.click(add);
    expect(code("D-2").getByText("Siap")).toBeInTheDocument();
    expect(order()).toEqual(["D-2", "D-132-JTB", "D-1"]);
  });

  it("isn't finished yet: a batch already in Gudang is left alone", () => {
    const rows = [row("A", 10, 10, { recorded: 10 }), row("B", 10, 10, { recorded: 10 })];
    open({ "D-1": stock(10, rows), "D-132-JTB": D132 });
    expect(screen.getByText("Gudang +3, −2 pcs, 1 kode belum ikut")).toBeInTheDocument();
    fireEvent.click(code("D-1").getByRole("button", { name: "Sisanya belum selesai" }));
    expect(code("D-1").getByText(/Stoknya tidak diubah dulu/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Simpan 1 kode" }));
    expect(sent().codes.map((c: { kode: string }) => c.kode)).toEqual(["D-132-JTB"]);
  });

  it("isn't finished yet, and not in Gudang: the unfinished color stays out", async () => {
    open({ "D-1": stock(19, [row("A", 10, 0), row("B", 10, 0)]) });
    const c = code("D-1");
    fireEvent.click(c.getByRole("button", { name: "Sisanya belum selesai" }));
    expect(c.getByText(/kode ini belum ikut disimpan/)).toBeInTheDocument();
    fireEvent.click(c.getByRole("button", { name: "Tambah D-1 A" }));
    fireEvent.click(save());
    await waitFor(() => expect(settle).toHaveBeenCalled());
    expect(sent().codes[0]).toMatchObject({ reject: [], later: [{ warna: "A", qty: 1 }] });
  });
});

describe("a newer stock count", () => {
  const counted = stock(20, [row("A", 20, 17)], { counted: "after" });

  it("is only replaced when finishing is chosen", () => {
    open({ "D-1": counted });
    expect(save()).toBeDisabled();
    fireEvent.click(code("D-1").getByRole("button", { name: "Hasil hitung, 17" }));
    expect(code("D-1").getByText("Stok tetap pakai hasil hitung.")).toBeInTheDocument();
    expect(code("D-1").getByText("Sisa 17 pcs")).toBeInTheDocument();
    fireEvent.click(code("D-1").getByRole("button", { name: "Finishing, sisa 20" }));
    fireEvent.click(save());
    expect(sent().codes[0].gudang).toEqual([{ size: "Midi", warna: "A", qty: 20 }]);
  });
});

describe("when it can't go on", () => {
  it("gives the reason for numbers that can't be right", () => {
    open({ "D-1": stock(47, [row("A", 40, 0)]) });
    expect(code("D-1").getByRole("alert")).toHaveTextContent("lebih banyak dari produksi 40 pcs");
    expect(save()).toBeDisabled();
  });

  it("shows why the numbers can't be read, with a way to try again", () => {
    open({}, { error: new Error("Jalankan finishing-stok.sql di Supabase dulu.") });
    expect(screen.getByRole("alert")).toHaveTextContent("Jalankan finishing-stok.sql");
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(retry).toHaveBeenCalled();
  });

  it("stays open and loads again when saving is refused", async () => {
    settle.mockRejectedValue(new Error("D-132-JTB: angkanya baru saja berubah."));
    open({ "D-132-JTB": D132 });
    fireEvent.click(save());
    await waitFor(() => expect(retry).toHaveBeenCalled());
    expect(mockToast.error).toHaveBeenCalledWith(
      "Stok belum tersimpan. D-132-JTB: angkanya baru saja berubah.",
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it("asks for each code once", () => {
    Object.assign(loaded, { stocks: {}, loading: true, error: null });
    const items = [{ kode_produk: "D-1" }, { kode_produk: "D-1" }, { kode_produk: "" }];
    render(
      <FinishingStockModal items={items as never} gajianFinishingId={null} onClose={onClose} />,
    );
    expect(useFinishingStock).toHaveBeenLastCalledWith(["D-1"], null);
    expect(screen.getByText("Menghitung sisa stok...")).toBeInTheDocument();
  });
});
