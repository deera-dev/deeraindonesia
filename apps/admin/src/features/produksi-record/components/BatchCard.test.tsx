import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import BatchCard from "./BatchCard";

const batch = {
  id: "b1",
  kode_produk: "D-07-OSK",
  nama_produk: "Gamis Oskelin",
  batch_no: "PROD-20240101-123",
  tanggal_produksi: "2024-01-01",
  total_kain: 50,
  hpp_per_item: 85000,
  sizes: [
    {
      size: "Midi",
      warna: [
        { warna: "HITAM", qty: 30 },
        { warna: "MERAH", qty: 20 },
      ],
    },
  ],
  bahan_dipakai: [{ nama_bahan: "Wolfis", satuan: "yard", jumlah: 100 }],
};

function show(patch = {}, props = {}) {
  const handlers = { onOpen: vi.fn(), onFillHpp: vi.fn(), onSync: vi.fn() };
  const { container } = render(
    <BatchCard
      batch={{ ...batch, ...patch } as never}
      photo="a.jpg"
      hasHpp
      {...handlers}
      {...props}
    />,
  );
  return { ...handlers, container };
}

describe("BatchCard", () => {
  it("shows the photo, the code, pieces, date, sizes and colors, never the old name", () => {
    const { container } = show();
    expect(container.querySelector("img")).toBeInTheDocument();
    expect(screen.getByText("D-07-OSK")).toBeInTheDocument();
    expect(screen.getByText(/50 potong · 01 Jan 2024/)).toBeInTheDocument();
    expect(screen.getByText("Midi · 2 warna")).toBeInTheDocument();
    expect(screen.getByText("HPP Rp 85.000")).toBeInTheDocument();
    expect(screen.queryByText("Gamis Oskelin")).toBeNull();
  });

  it("no color count or HPP line when there is none", () => {
    show({ hpp_per_item: 0, sizes: [{ size: "Midi", warna: [{ warna: "_", qty: 10 }] }] });
    expect(screen.getByText("Midi")).toBeInTheDocument();
    expect(screen.queryByText(/HPP Rp/)).toBeNull();
  });

  it("opens the batch from the row, which says what a tap does", async () => {
    const { onOpen } = show();
    expect(screen.getByText("Ubah jumlah")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /^Buka D-07-OSK/ }));
    expect(onOpen).toHaveBeenCalledWith(batch);
  });

  it("has no extra button when nothing is missing", () => {
    show();
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("without HPP the one button fills it in", async () => {
    const { onFillHpp, onOpen } = show({ bahan_dipakai: [] }, { hasHpp: false });
    expect(screen.getByText("Belum ada HPP")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Hitung bahan" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Isi HPP" }));
    expect(onFillHpp).toHaveBeenCalled();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it.each([[[]], [null], [undefined]])("fabric use %j: one button counts it", async (bahan) => {
    const { onSync, onOpen } = show({ bahan_dipakai: bahan });
    expect(screen.getByText("Pemakaian bahan belum dihitung")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Hitung bahan" }));
    expect(onSync).toHaveBeenCalledWith({ ...batch, bahan_dipakai: bahan });
    expect(onOpen).not.toHaveBeenCalled();
  });
});
