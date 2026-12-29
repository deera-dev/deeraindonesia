import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/hooks/useBackButtonClose", () => ({ useBackButtonClose: () => {} }));
const { default: KonfirmasiModal } = await import("./KonfirmasiModal");

const ITEMS = [
  {
    id: "A|Midi",
    kode: "A",
    size: "Midi",
    stok: 10,
    hasilAkhir: 6,
    ambil: [
      { loc: "gudang", total: 3, warna: [{ warna: "HITAM", jumlah: 3 }] },
      { loc: "cideng", total: 1, warna: [{ warna: "MERAH", jumlah: 1 }] },
    ],
  },
  { id: "B|Gamis", kode: "B", size: "Gamis", stok: 5, hasilAkhir: 2 },
];
const RINGKASAN = { produk: 2, ukuran: 2, totalKurang: 7, sisaKurang: 0, bisaDiterapkan: 2 };

describe("KonfirmasiModal", () => {
  it("menampilkan ringkasan dan daftar sebelum simpan", () => {
    const onConfirm = vi.fn();
    render(
      <KonfirmasiModal
        applying={undefined as never}
        progress={undefined as never}
        hasil={undefined as never}
        items={ITEMS as never}
        ringkasan={RINGKASAN}
        onConfirm={onConfirm}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText("Periksa sebelum simpan")).toBeInTheDocument();
    expect(screen.getByText("2 ukuran dari 2 produk, kurang 7 pcs")).toBeInTheDocument();
    expect(screen.getByText("10 → 6")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Benarkan 2 ukuran"));
    expect(onConfirm).toHaveBeenCalled();
  });

  it("tiap ukuran menampilkan diambil dari lokasi & warna mana", () => {
    render(
      <KonfirmasiModal
        applying={undefined as never}
        progress={undefined as never}
        hasil={undefined as never}
        items={ITEMS as never}
        ringkasan={RINGKASAN}
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText("Gudang −3")).toBeInTheDocument();
    expect(screen.getByText("Cideng −1")).toBeInTheDocument();
  });

  it("mode Gudang saja: menjelaskan stok pasar tidak diubah dan sisa dicek manual", () => {
    render(
      <KonfirmasiModal
        applying={undefined as never}
        progress={undefined as never}
        hasil={undefined as never}
        items={ITEMS as never}
        ringkasan={{ ...RINGKASAN, sisaKurang: 4 }}
        hanyaGudang
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText(/Hanya stok Gudang yang dikurangi/)).toBeInTheDocument();
    expect(
      screen.getByText(/4 pcs tidak dikurangi karena stok Gudang tidak cukup/),
    ).toBeInTheDocument();
  });

  it("menampilkan progres saat menyimpan, tombol terkunci", () => {
    render(
      <KonfirmasiModal
        hasil={undefined as never}
        items={ITEMS as never}
        ringkasan={RINGKASAN}
        applying
        progress={{ done: 1, total: 2 }}
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText("Menyimpan 1 dari 2...")).toBeInTheDocument();
    expect(screen.getByText("Batal")).toBeDisabled();
  });

  it("menampilkan hasil per ukuran setelah selesai", () => {
    const onClose = vi.fn();
    render(
      <KonfirmasiModal
        applying={undefined as never}
        progress={undefined as never}
        items={ITEMS as never}
        ringkasan={RINGKASAN}
        hasil={[
          { id: "A|Midi", kode: "A", size: "Midi", status: "berhasil", dari: 10, ke: 6 },
          { id: "B|Gamis", kode: "B", size: "Gamis", status: "berubah", stokSekarang: 3 },
        ]}
        onConfirm={vi.fn()}
        onClose={onClose}
      />,
    );
    expect(screen.getByText("Hasil benarkan stok")).toBeInTheDocument();
    expect(screen.getByTestId("hasil-ringkas")).toHaveTextContent(
      "1 berhasil dibenarkan, 1 dilewati",
    );
    expect(screen.getByText(/stok sudah berubah sejak dicek \(sekarang 3\)/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Selesai"));
    expect(onClose).toHaveBeenCalled();
  });
});
