import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BatchCard from "./BatchCard";

const baseBatch = {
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
  catatan: "Test catatan",
};

describe("BatchCard", () => {
  let onEdit, onDelete;
  beforeEach(() => {
    onEdit = vi.fn();
    onDelete = vi.fn();
  });

  it("renders kode_produk only, never the old nama_produk", () => {
    render(
      <BatchCard
        onSync={undefined as never}
        batch={baseBatch as never}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );
    expect(screen.getByText("D-07-OSK")).toBeInTheDocument();
    expect(screen.queryByText("Gamis Oskelin")).not.toBeInTheDocument();
  });

  it("shows batch_no and total_kain", () => {
    render(
      <BatchCard
        onSync={undefined as never}
        batch={baseBatch as never}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );
    expect(screen.getByText(/PROD-20240101-123/)).toBeInTheDocument();
    expect(screen.getByText(/50 potong/)).toBeInTheDocument();
  });

  it("shows hpp_per_item when > 0", () => {
    render(
      <BatchCard
        onSync={undefined as never}
        batch={baseBatch as never}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );
    expect(screen.getByText(/85\.000/)).toBeInTheDocument();
  });

  it("does not show hpp when hpp_per_item is 0", () => {
    render(
      <BatchCard
        onSync={undefined as never}
        batch={{ ...baseBatch, hpp_per_item: 0 } as never}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );
    expect(screen.queryByText(/baju/)).not.toBeInTheDocument();
  });

  it("shows upah_jahit when > 0", () => {
    render(
      <BatchCard
        onSync={undefined as never}
        batch={{ ...baseBatch, upah_jahit: 25000 } as never}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );
    expect(screen.getByText(/Upah Jahit/)).toBeInTheDocument();
    expect(screen.getByText(/25\.000\/pcs/)).toBeInTheDocument();
  });

  it("does not show upah_jahit when 0 or missing", () => {
    render(
      <BatchCard
        onSync={undefined as never}
        batch={{ ...baseBatch, upah_jahit: 0 } as never}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );
    expect(screen.queryByText(/Upah Jahit/)).not.toBeInTheDocument();
  });

  it("calls onEdit when Edit clicked", async () => {
    const user = userEvent.setup();
    render(
      <BatchCard
        onSync={undefined as never}
        batch={baseBatch as never}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );
    await user.click(screen.getByText("Edit"));
    expect(onEdit).toHaveBeenCalledWith(baseBatch);
  });

  it("calls onDelete when × clicked", async () => {
    const user = userEvent.setup();
    render(
      <BatchCard
        onSync={undefined as never}
        batch={baseBatch as never}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );
    await user.click(screen.getByText("×"));
    expect(onDelete).toHaveBeenCalledWith(baseBatch);
  });

  it("expands detail when Detail clicked", async () => {
    const user = userEvent.setup();
    render(
      <BatchCard
        onSync={undefined as never}
        batch={baseBatch as never}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );
    await user.click(screen.getByText("Detail"));
    expect(screen.getByText(/Wolfis/)).toBeInTheDocument();
    expect(screen.getByText(/HITAM/)).toBeInTheDocument();
    expect(screen.getByText("Test catatan")).toBeInTheDocument();
  });

  it("shows Tutup when expanded", async () => {
    const user = userEvent.setup();
    render(
      <BatchCard
        onSync={undefined as never}
        batch={baseBatch as never}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );
    await user.click(screen.getByText("Detail"));
    expect(screen.getByText("Tutup")).toBeInTheDocument();
  });

  it("collapses when Tutup clicked", async () => {
    const user = userEvent.setup();
    render(
      <BatchCard
        onSync={undefined as never}
        batch={baseBatch as never}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );
    await user.click(screen.getByText("Detail"));
    await user.click(screen.getByText("Tutup"));
    expect(screen.queryByText("Test catatan")).not.toBeInTheDocument();
  });

  it("shows tanpa warna label when warna is _", async () => {
    const user = userEvent.setup();
    const batchWithBlankWarna = {
      ...baseBatch,
      sizes: [{ size: "Midi", warna: [{ warna: "_", qty: 10 }] }],
    };
    render(
      <BatchCard
        onSync={undefined as never}
        batch={batchWithBlankWarna as never}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );
    await user.click(screen.getByText("Detail"));
    expect(screen.getByText(/tanpa warna/)).toBeInTheDocument();
  });

  it("shows no bahan section when bahan_dipakai is empty", async () => {
    const user = userEvent.setup();
    render(
      <BatchCard
        onSync={undefined as never}
        batch={{ ...baseBatch, bahan_dipakai: [] } as never}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );
    await user.click(screen.getByText("Detail"));
    expect(screen.queryByText(/Bahan Dipakai/)).not.toBeInTheDocument();
  });

  it("shows no catatan when catatan is empty", async () => {
    const user = userEvent.setup();
    render(
      <BatchCard
        onSync={undefined as never}
        batch={{ ...baseBatch, catatan: "" } as never}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );
    await user.click(screen.getByText("Detail"));
    expect(screen.queryByText("Test catatan")).not.toBeInTheDocument();
  });
});

describe("BatchCard — sinkronisasi bahan_dipakai", () => {
  let onEdit, onDelete, onSync;
  beforeEach(() => {
    onEdit = vi.fn();
    onDelete = vi.fn();
    onSync = vi.fn().mockResolvedValue(undefined);
  });

  it("tidak menampilkan peringatan saat bahan_dipakai sudah terisi", () => {
    render(
      <BatchCard batch={baseBatch as never} onEdit={onEdit} onDelete={onDelete} onSync={onSync} />,
    );
    expect(screen.queryByText(/belum tersinkron/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Sinkronkan")).not.toBeInTheDocument();
  });

  it("menampilkan peringatan + tombol Sinkronkan saat bahan_dipakai kosong", () => {
    render(
      <BatchCard
        batch={{ ...baseBatch, bahan_dipakai: [] } as never}
        onEdit={onEdit}
        onDelete={onDelete}
        onSync={onSync}
      />,
    );
    expect(screen.getByText(/belum tersinkron/i)).toBeInTheDocument();
    expect(screen.getByText("Sinkronkan")).toBeInTheDocument();
  });

  it("menampilkan peringatan saat bahan_dipakai null/undefined", () => {
    render(
      <BatchCard
        batch={{ ...baseBatch, bahan_dipakai: undefined } as never}
        onEdit={onEdit}
        onDelete={onDelete}
        onSync={onSync}
      />,
    );
    expect(screen.getByText(/belum tersinkron/i)).toBeInTheDocument();
  });

  it("klik Sinkronkan memanggil onSync dengan batch", async () => {
    const user = userEvent.setup();
    const batch = { ...baseBatch, bahan_dipakai: [] };
    render(
      <BatchCard batch={batch as never} onEdit={onEdit} onDelete={onDelete} onSync={onSync} />,
    );
    await user.click(screen.getByText("Sinkronkan"));
    expect(onSync).toHaveBeenCalledWith(batch);
  });

  it("menampilkan pesan error saat onSync gagal", async () => {
    const user = userEvent.setup();
    onSync.mockRejectedValue(new Error("Produk belum punya Template HPP."));
    render(
      <BatchCard
        batch={{ ...baseBatch, bahan_dipakai: [] } as never}
        onEdit={onEdit}
        onDelete={onDelete}
        onSync={onSync}
      />,
    );
    await user.click(screen.getByText("Sinkronkan"));
    await waitFor(() =>
      expect(screen.getByText("Produk belum punya Template HPP.")).toBeInTheDocument(),
    );
  });

  it("klik Sinkronkan tidak ikut membuka/menutup Detail (stopPropagation)", async () => {
    const user = userEvent.setup();
    render(
      <BatchCard
        batch={{ ...baseBatch, bahan_dipakai: [] } as never}
        onEdit={onEdit}
        onDelete={onDelete}
        onSync={onSync}
      />,
    );
    await user.click(screen.getByText("Sinkronkan"));
    expect(screen.queryByText("Tutup")).not.toBeInTheDocument();
  });
});
