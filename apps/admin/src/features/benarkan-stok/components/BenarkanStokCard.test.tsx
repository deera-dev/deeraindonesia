import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import BenarkanStokCard from "./BenarkanStokCard";

const ITEM = {
  id: "D-116-MIL|Midi",
  kode: "D-116-MIL",
  image: null,
  size: "Midi",
  multiSize: false,
  stok: 72,
  terjual: 28,
  dikirim: 0,
  produksi: 86,
  sudahLaku: 28,
  target: 58,
  deficit: 14,
  sisaKurang: 0,
  hasilAkhir: 58,
  adaBelumDibagi: true,
  changes: [{ warna: "PUTIH", location: "gudang", from: 15, to: 1 }],
  ambil: [{ loc: "gudang", total: 14, warna: [{ warna: "PUTIH", jumlah: 14 }] }],
  warna: [
    {
      warna: "PUTIH",
      belumDibagi: false,
      total: 27,
      totalBaru: 13,
      updatedAt: "2026-09-01",
      lokasi: [
        { loc: "gudang", from: 15, to: 1, berubah: true },
        { loc: "tegalgubug", from: 12, to: 12, berubah: false },
      ],
    },
    {
      warna: "_",
      belumDibagi: true,
      total: 2,
      totalBaru: 2,
      updatedAt: null,
      lokasi: [{ loc: "gudang", from: 2, to: 2, berubah: false }],
    },
  ],
};

describe("BenarkanStokCard", () => {
  it("menampilkan stok dari berapa jadi berapa; asal angkanya di rincian", () => {
    render(<BenarkanStokCard item={ITEM as never} dipilih terbuka onToggle={vi.fn()} />);
    expect(screen.getByText("D-116-MIL")).toBeInTheDocument();
    expect(screen.getByText("72 → 58")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Produksi 86, sudah laku 28 (terjual 28, dikirim 0). Stok harusnya 58, tercatat 72.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/belum dibagi ke warna/)).toBeInTheDocument();
  });

  it("langsung menampilkan stok diambil dari lokasi & warna mana", () => {
    render(<BenarkanStokCard item={ITEM as never} dipilih onToggle={vi.fn()} />);
    expect(screen.getByTestId("ambil-info")).toHaveTextContent("Gudang −14: Putih 14");
  });

  it("mode Gudang saja dgn gudang kosong -> info selisih ada di pasar, tidak bisa dipilih", () => {
    render(
      <BenarkanStokCard
        item={
          {
            ...ITEM,
            hanyaGudang: true,
            changes: [],
            ambil: [],
            sisaKurang: 14,
            hasilAkhir: 72,
          } as never
        }
        onToggle={vi.fn()}
      />,
    );
    expect(screen.getByText(/Stok Gudang kosong, tidak ada yang dikurangi/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pilih/ })).toBeNull();
    expect(screen.getByText("72")).toBeInTheDocument();
  });

  it("tap barisnya memanggil onToggle dgn id", () => {
    const onToggle = vi.fn();
    render(<BenarkanStokCard item={ITEM as never} dipilih onToggle={onToggle} />);
    fireEvent.click(screen.getByRole("button", { name: "Pilih D-116-MIL" }));
    expect(onToggle).toHaveBeenCalledWith("D-116-MIL|Midi");
  });

  it("rincian per warna tampil saat terbuka, angka yang berubah ditandai", () => {
    const onToggleDetail = vi.fn();
    const { rerender } = render(
      <BenarkanStokCard item={ITEM as never} onToggleDetail={onToggleDetail} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Rincian D-116-MIL" }));
    expect(onToggleDetail).toHaveBeenCalledWith("D-116-MIL|Midi");
    rerender(<BenarkanStokCard item={ITEM as never} terbuka onToggleDetail={onToggleDetail} />);
    expect(screen.getByTestId("warna-detail")).toBeInTheDocument();
    expect(screen.getByText("Gudang 15 → 1")).toBeInTheDocument();
    expect(screen.getByText("Tegalgubug 12")).toBeInTheDocument();
    expect(screen.getByText("Belum dibagi warna")).toBeInTheDocument();
    expect(screen.getByText(/belum pernah/)).toBeInTheDocument();
  });

  it("mode cek: tidak bisa dipilih, menjelaskan Terjual + Dikirim melebihi Produksi", () => {
    render(
      <BenarkanStokCard
        item={{ ...ITEM, target: -3, sudahLaku: 89, changes: [] } as never}
        mode="cek"
      />,
    );
    expect(screen.queryByRole("button", { name: /^Pilih/ })).toBeNull();
    expect(screen.getByText("Yang laku 89, lebih 3 dari produksi 86")).toBeInTheDocument();
  });
});
