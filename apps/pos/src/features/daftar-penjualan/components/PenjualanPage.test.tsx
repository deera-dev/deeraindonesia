import { useSearchDialog } from "@deera/shared/features/search/hooks";
import { act, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../penjualan", () => ({
  useSalesReport: vi.fn(),
  useCreateReturs: vi.fn(),
  useDeleteSale: vi.fn(),
  useUpdateSale: vi.fn(),
  loadSaleForEdit: vi.fn(async (sale) => sale),
}));
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));
vi.mock("../../keep", () => ({
  KeepList: ({ onPaid }) => (
    <div data-testid="keep-list">
      <button onClick={onPaid} data-testid="keep-paid" />
    </div>
  ),
}));
vi.mock("../../surat-jalan", () => ({
  SuratJalanModal: ({ sale }) => <div data-testid="surat-jalan-modal">{sale.id}</div>,
}));
vi.mock("../../foto-cantik", () => ({
  FotoCantikModal: ({ sale }) => <div data-testid="foto-modal">{sale.id}</div>,
}));
vi.mock("../../pelanggan", () => ({
  PelangganRiwayatModal: ({ pelanggan }) => (
    <div data-testid="riwayat-modal">
      <span data-testid="riwayat-id">{pelanggan?.id ?? "none"}</span>
      <span data-testid="riwayat-nama">{pelanggan?.nama}</span>
    </div>
  ),
}));
vi.mock("../../../shared/components/Struk", () => ({
  default: ({ sale }) => <div data-testid="struk">{sale.id}</div>,
}));
vi.mock("./ReturModal", () => ({
  default: ({ onConfirm }) => (
    <div data-testid="retur-modal">
      <button
        onClick={() =>
          onConfirm([{ originalSale: { id: 1 }, clientRef: "r1", items: [], total: 0 }])
        }
        data-testid="confirm-retur"
      />
    </div>
  ),
}));
vi.mock("./EditSaleModal", () => ({
  default: ({ onSave }) => (
    <div data-testid="edit-modal">
      <button onClick={() => onSave({ id: "s1" })} data-testid="save-edit" />
    </div>
  ),
}));

import { toast } from "@deera/shared/features/toast/hooks";
import { useCreateReturs, useDeleteSale, useSalesReport, useUpdateSale } from "../../penjualan";
import PenjualanPage from "./PenjualanPage";

const sale = {
  id: "s1",
  type: "sale",
  date: "2026-12-25",
  created_at: "2026-12-25T03:15:00.000Z",
  location: "cideng",
  buyer_name: "BUDI",
  buyer_hp: "081",
  pelanggan_id: "p1",
  total: 150000,
  items: [{ kode: "D-07-OSK", size: "Midi", harga: 150000, hpp: 90000, qty: 1 }],
  status: "pending",
};

let reload;
beforeEach(() => {
  vi.clearAllMocks();
  reload = vi.fn();
  vi.mocked(useSalesReport).mockReturnValue({
    sales: [sale as never],
    returs: [],
    loading: false,
    reload,
  });
  vi.mocked(useCreateReturs).mockReturnValue(vi.fn().mockResolvedValue([1]));
  vi.mocked(useDeleteSale).mockReturnValue(vi.fn().mockResolvedValue(undefined));
  vi.mocked(useUpdateSale).mockReturnValue(vi.fn().mockResolvedValue(undefined));
});

function openFirstRow() {
  fireEvent.click(screen.getByRole("button", { name: /^BUDI/ }));
}

function openDetail() {
  render(<PenjualanPage />);
  openFirstRow();
}

describe("PenjualanPage", () => {
  it("shows the title, period and summary without profit", () => {
    render(<PenjualanPage />);
    expect(screen.getByRole("heading", { name: "Penjualan" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hari ini" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("1 transaksi · 1 pcs")).toBeInTheDocument();
    expect(screen.queryByText(/untung/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/90\.000/)).not.toBeInTheDocument();
  });

  it("asks the sales report for today's range", () => {
    render(<PenjualanPage />);
    const arg = vi.mocked(useSalesReport).mock.calls[0][0];
    const [from, to] = arg.split(":");
    expect(from).toBe(to);
  });

  it("shows the sale with Struk on the row", () => {
    render(<PenjualanPage />);
    expect(screen.getByText("BUDI")).toBeInTheDocument();
    expect(screen.getAllByText("Belum kirim").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Struk" }));
    expect(screen.getByTestId("struk")).toHaveTextContent("s1");
  });

  it("shows an empty message", () => {
    vi.mocked(useSalesReport).mockReturnValue({ sales: [], returs: [], loading: false, reload });
    render(<PenjualanPage />);
    expect(screen.getByText("Belum ada transaksi di periode ini.")).toBeInTheDocument();
  });

  it("opens the detail with every action in one place", () => {
    openDetail();
    for (const label of [
      "Kirim Foto",
      "Surat Jalan",
      "Retur",
      "Ubah",
      "Hapus",
      "Riwayat belanja",
    ]) {
      expect(
        within(screen.getByRole("dialog")).getByRole("button", { name: label }),
      ).toBeInTheDocument();
    }
  });

  it("deletes after confirming", async () => {
    const del = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useDeleteSale).mockReturnValue(del);
    openDetail();
    fireEvent.click(screen.getByRole("button", { name: "Hapus" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Ya, Hapus" }));
    });
    expect(del).toHaveBeenCalledWith(sale);
    expect(reload).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("Transaksi dihapus.");
  });

  it("shows a friendly error when delete fails", async () => {
    vi.mocked(useDeleteSale).mockReturnValue(
      vi.fn().mockRejectedValue(new Error("Failed to fetch")),
    );
    openDetail();
    fireEvent.click(screen.getByRole("button", { name: "Hapus" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Ya, Hapus" }));
    });
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("Gagal menghapus transaksi"));
  });

  it("says that deleting a combined return only takes back this part", () => {
    const items = [{ ...sale.items[0], return_group: "g1" }];
    vi.mocked(useSalesReport).mockReturnValue({
      sales: [{ ...sale, type: "retur", items }],
      returs: [],
      loading: false,
      reload,
    } as never);
    openDetail();
    fireEvent.click(screen.getByRole("button", { name: "Hapus" }));
    expect(screen.getByText(/Yang dihapus cuma bagian ini/)).toBeInTheDocument();
  });

  it("records a return", async () => {
    const retur = vi.fn().mockResolvedValue([1]);
    vi.mocked(useCreateReturs).mockReturnValue(retur);
    openDetail();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Retur" }));
    await act(async () => {
      fireEvent.click(screen.getByTestId("confirm-retur"));
    });
    expect(retur).toHaveBeenCalled();
    expect(reload).toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("retur langsung dari kartu transaksi tanpa buka detail", async () => {
    const retur = vi.fn().mockResolvedValue([1]);
    vi.mocked(useCreateReturs).mockReturnValue(retur);
    render(<PenjualanPage />);
    fireEvent.click(screen.getByRole("button", { name: "Retur" }));
    await act(async () => {
      fireEvent.click(screen.getByTestId("confirm-retur"));
    });
    expect(retur).toHaveBeenCalledWith([
      expect.objectContaining({ originalSale: expect.anything() }),
    ]);
  });

  it("saves an edit", async () => {
    const update = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useUpdateSale).mockReturnValue(update);
    openDetail();
    fireEvent.click(screen.getByRole("button", { name: "Ubah" }));
    const save = await screen.findByTestId("save-edit");
    await act(async () => {
      fireEvent.click(save);
    });
    expect(update).toHaveBeenCalledWith({ id: "s1" });
    expect(reload).toHaveBeenCalled();
    expect(screen.queryByTestId("edit-modal")).not.toBeInTheDocument();
  });

  it("opens surat jalan and foto", () => {
    openDetail();
    fireEvent.click(screen.getByRole("button", { name: "Surat Jalan" }));
    expect(screen.getByTestId("surat-jalan-modal")).toHaveTextContent("s1");
    openFirstRow();
    fireEvent.click(screen.getByRole("button", { name: "Kirim Foto" }));
    expect(screen.getByTestId("foto-modal")).toHaveTextContent("s1");
  });

  it("opens the buyer history with the registered customer", () => {
    openDetail();
    fireEvent.click(screen.getByRole("button", { name: "Riwayat belanja" }));
    expect(screen.getByTestId("riwayat-id")).toHaveTextContent("p1");
    expect(screen.getByTestId("riwayat-nama")).toHaveTextContent("BUDI");
  });

  it("shows keeps in their own tab and reloads after a keep is paid", () => {
    render(<PenjualanPage />);
    fireEvent.click(screen.getByRole("tab", { name: "Keep" }));
    expect(screen.getByTestId("keep-list")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("keep-paid"));
    expect(reload).toHaveBeenCalled();
  });
});

describe("searching sales", () => {
  const other = {
    ...sale,
    id: "s2",
    buyer_name: "SARI",
    items: [{ kode: "D-118-RTW", size: "Gamis", harga: 150000, qty: 3 }],
  };
  const type = (value: string) =>
    fireEvent.change(screen.getByLabelText("Cari pembeli atau kode"), { target: { value } });

  beforeEach(() => {
    vi.mocked(useSalesReport).mockReturnValue({
      sales: [sale as never, other as never],
      returs: [],
      loading: false,
      reload,
    });
  });

  it("finds a sale by buyer or by code", () => {
    render(<PenjualanPage />);
    type("sari");
    expect(screen.queryByText("BUDI")).not.toBeInTheDocument();
    expect(screen.getByText("1 transaksi cocok")).toBeInTheDocument();
    type("d-07");
    expect(screen.getByText("BUDI")).toBeInTheDocument();
    expect(screen.queryByText("SARI")).not.toBeInTheDocument();
  });

  it("offers a longer period when nothing matches", () => {
    render(<PenjualanPage />);
    type("zzz");
    fireEvent.click(screen.getByRole("button", { name: "Cari di 7 hari" }));
    expect(screen.getByRole("button", { name: "7 hari" })).toHaveAttribute("aria-pressed", "true");
    const [from, to] = vi.mocked(useSalesReport).mock.calls.at(-1)![0].split(":");
    expect(from < to).toBe(true);
  });

  it("splits a longer period into days", () => {
    vi.mocked(useSalesReport).mockReturnValue({
      sales: [sale as never, { ...other, date: "2026-12-24" } as never],
      returs: [],
      loading: false,
      reload,
    });
    render(<PenjualanPage />);
    expect(screen.getByRole("heading", { name: /24 Des 2026/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /25 Des 2026/ })).toBeInTheDocument();
  });
});

describe("a result picked in the search", () => {
  const pick = (target: { date?: string; tab?: string; open: string }) => {
    const { result } = renderHook(() => useSearchDialog());
    act(() => result.current.setTarget({ page: "/penjualan", ...target }));
    render(<PenjualanPage />);
  };

  it("opens the sale on its own date", () => {
    pick({ date: "2026-12-25", open: "local-s1" });
    expect(vi.mocked(useSalesReport)).toHaveBeenLastCalledWith("2026-12-25:2026-12-25");
    expect(screen.getByRole("dialog", { name: "Detail Transaksi" })).toBeInTheDocument();
  });

  it("opens the keep tab", () => {
    pick({ tab: "keep", open: "k1" });
    expect(screen.getByTestId("keep-list")).toBeInTheDocument();
  });
});
