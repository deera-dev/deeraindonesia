import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("./FotoUpload", () => ({
  default: ({ value, onChange }: { value: string; onChange: (url: string) => void }) => (
    <button type="button" data-foto={value} onClick={() => onChange("https://new-foto.jpg")}>
      Set Foto
    </button>
  ),
}));

import type { BahanItemRow } from "../schema";
import BahanForm from "./BahanForm";
import { bahanRow } from "./bahanTestKit";

const loan = bahanRow({
  satuan: "meter",
  arah_pinjam: "masuk",
  nama_pemberi: "Toko A",
  nama_peminjam: null,
  jumlah_warna: 2,
});

function setup(
  mode: "pembelian" | "pinjam",
  initial: BahanItemRow,
  onSave = vi.fn().mockResolvedValue(undefined),
) {
  const onClose = vi.fn();
  render(
    <BahanForm
      mode={mode}
      initial={initial}
      menu={[{ key: "hapus", label: "Hapus", onClick: vi.fn() }]}
      onSave={onSave}
      onClose={onClose}
    />,
  );
  const save = () => userEvent.click(screen.getByRole("button", { name: "Simpan" }));
  return { onSave, onClose, save, user: userEvent.setup() };
}

describe("BahanForm, a purchase", () => {
  it("saves an untouched row back as it was", async () => {
    const { onSave, save } = setup("pembelian", bahanRow());
    await save();
    expect(onSave).toHaveBeenCalledWith({
      tanggal: "2026-01-05",
      nama_pemberi: undefined,
      nama_peminjam: undefined,
      nama_bahan: "Wolfis",
      kode_bahan: "WLF-01",
      satuan: "yard",
      jumlah: 10,
      jumlah_warna: undefined,
      harga_satuan: 15000,
      total_harga: 150000,
      jatuh_tempo: "2026-05-05",
      catatan: null,
      foto_url: null,
    });
    expect(onSave.mock.calls[0]![0]).not.toHaveProperty("arah_pinjam");
    expect(onSave.mock.calls[0]![0]).not.toHaveProperty("status_bayar");
  });

  it("saves the corrected amount, price, photo and note", async () => {
    const { onSave, save, user } = setup("pembelian", bahanRow());
    await user.clear(screen.getByLabelText("Jumlah (yard)"));
    await user.type(screen.getByLabelText("Jumlah (yard)"), "2.5");
    await user.clear(screen.getByLabelText("Harga per yard"));
    await user.type(screen.getByLabelText("Harga per yard"), "9999");
    await user.type(screen.getByLabelText("Catatan"), "cacat 1");
    await user.click(screen.getByRole("button", { name: "Set Foto" }));
    await save();
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        jumlah: 2.5,
        harga_satuan: 9999,
        total_harga: 24998,
        catatan: "cacat 1",
        foto_url: "https://new-foto.jpg",
      }),
    );
  });

  it("moves the due date along with the date", () => {
    setup("pembelian", bahanRow());
    fireEvent.change(screen.getByLabelText("Tanggal terima"), { target: { value: "2024-01-01" } });
    expect(screen.getByLabelText("Jatuh tempo")).toHaveValue("2024-05-01");
  });

  it("asks for a name and an amount", async () => {
    const { onSave, save, user } = setup("pembelian", bahanRow());
    await user.clear(screen.getByLabelText("Nama bahan"));
    await save();
    expect(screen.getByRole("alert")).toHaveTextContent("Isi nama bahannya dulu.");
    await user.type(screen.getByLabelText("Nama bahan"), "Wolfis");
    await user.clear(screen.getByLabelText("Jumlah (yard)"));
    await save();
    expect(screen.getByRole("alert")).toHaveTextContent("Jumlahnya harus lebih dari 0.");
    expect(onSave).not.toHaveBeenCalled();
  });

  it("stays open with a message when saving fails, and closes on back", async () => {
    const { save, user, onClose } = setup(
      "pembelian",
      bahanRow(),
      vi.fn().mockRejectedValue(new Error("Server error")),
    );
    await save();
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/Gagal menyimpan data bahan/),
    );
    await user.click(screen.getByRole("button", { name: "Kembali" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("BahanForm, a loan", () => {
  it("saves an untouched loan back as it was", async () => {
    const { onSave, save } = setup("pinjam", loan);
    await save();
    expect(onSave).toHaveBeenCalledWith({
      tanggal: "2026-01-05",
      arah_pinjam: "masuk",
      nama_pemberi: "Toko A",
      nama_peminjam: "",
      nama_bahan: "Wolfis",
      kode_bahan: "WLF-01",
      satuan: "meter",
      jumlah: 10,
      jumlah_warna: 2,
      harga_satuan: 15000,
      total_harga: 150000,
      jatuh_tempo: "2026-05-05",
      catatan: null,
      foto_url: null,
    });
  });

  it("needs a name on the side that applies", async () => {
    const { onSave, save, user } = setup("pinjam", { ...loan, nama_pemberi: null });
    await save();
    expect(screen.getByRole("alert")).toHaveTextContent("Isi pinjam dari siapa dulu.");
    await user.click(screen.getByRole("button", { name: "Kita pinjamin" }));
    await save();
    expect(screen.getByRole("alert")).toHaveTextContent("Isi siapa yang pinjam dulu.");
    await user.type(screen.getByLabelText("Nama yang pinjam"), "Bu Sri");
    await save();
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ arah_pinjam: "keluar", nama_peminjam: "Bu Sri" }),
    );
  });
});
