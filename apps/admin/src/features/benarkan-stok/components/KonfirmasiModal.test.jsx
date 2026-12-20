import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("@deera/shared/hooks/useBackButtonClose", () => ({ useBackButtonClose: () => {} }));
const { default: KonfirmasiModal } = await import("./KonfirmasiModal");

const ITEMS = [
  { id: "A|Midi", kode: "A", size: "Midi", stok: 10, hasilAkhir: 6 },
  { id: "B|Gamis", kode: "B", size: "Gamis", stok: 5, hasilAkhir: 2 },
];
const RINGKASAN = { produk: 2, ukuran: 2, totalKurang: 7, sisaKurang: 0, bisaDiterapkan: 2 };

describe("KonfirmasiModal", () => {
  it("menampilkan ringkasan dan daftar sebelum simpan", () => {
    const onConfirm = vi.fn();
    render(<KonfirmasiModal items={ITEMS} ringkasan={RINGKASAN} onConfirm={onConfirm} onClose={vi.fn()} />);
    expect(screen.getByText("Periksa Sebelum Simpan")).toBeInTheDocument();
    expect(screen.getByText("7 pcs")).toBeInTheDocument();
    expect(screen.getByText("10 → 6")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Benarkan 2 Ukuran"));
    expect(onConfirm).toHaveBeenCalled();
  });

  it("menampilkan progres saat menyimpan, tombol terkunci", () => {
    render(<KonfirmasiModal items={ITEMS} ringkasan={RINGKASAN} applying progress={{ done: 1, total: 2 }} onConfirm={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText("Menyimpan 1 dari 2...")).toBeInTheDocument();
    expect(screen.getByText("Batal")).toBeDisabled();
  });

  it("menampilkan hasil per ukuran setelah selesai", () => {
    const onClose = vi.fn();
    render(
      <KonfirmasiModal
        items={ITEMS}
        ringkasan={RINGKASAN}
        hasil={[
          { id: "A|Midi", kode: "A", size: "Midi", status: "berhasil", dari: 10, ke: 6 },
          { id: "B|Gamis", kode: "B", size: "Gamis", status: "berubah", stokSekarang: 3 },
        ]}
        onConfirm={vi.fn()}
        onClose={onClose}
      />,
    );
    expect(screen.getByText("Hasil Benarkan Stok")).toBeInTheDocument();
    expect(screen.getByTestId("hasil-ringkas")).toHaveTextContent("1 berhasil dibenarkan, 1 dilewati");
    expect(screen.getByText(/stok sudah berubah sejak dicek \(sekarang 3\)/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Selesai"));
    expect(onClose).toHaveBeenCalled();
  });
});
