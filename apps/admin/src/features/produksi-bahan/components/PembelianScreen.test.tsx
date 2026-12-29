import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../../test/utils";

vi.mock("../api", async () => (await import("./bahanTestKit")).api);
vi.mock("./FotoUpload", () => ({
  default: ({ onChange }: { onChange: (url: string) => void }) => (
    <button type="button" onClick={() => onChange("https://foto.jpg")}>
      Set Foto
    </button>
  ),
}));

import { localDateStr } from "@deera/shared/lib/bepUtils";
import { addFourMonths } from "../utils";
import { bahanRow, resetApi } from "./bahanTestKit";
import PembelianScreen from "./PembelianScreen";

const today = localDateStr();

function setup(onSave = vi.fn().mockResolvedValue(undefined)) {
  const onClose = vi.fn();
  render(<PembelianScreen onSave={onSave} onClose={onClose} />, { wrapper: createWrapper() });
  return { onSave, onClose, user: userEvent.setup() };
}

beforeEach(() =>
  resetApi({
    pembelian: [
      bahanRow(),
      bahanRow({ id: "b2", tanggal: "2026-02-01", harga_satuan: 16000, total_harga: 160000 }),
      bahanRow({ id: "b3", nama_bahan: "Sifon", kode_bahan: null, harga_satuan: 9000 }),
    ],
  }),
);

describe("PembelianScreen", () => {
  it("saves a fabric bought before with its last price, untouched payload", async () => {
    const { user, onSave } = setup();
    await user.click(await screen.findByRole("button", { name: "Wolfis WLF-01" }));
    expect(screen.getByLabelText("Harga per yard")).toHaveValue("16.000");
    expect(screen.getByText(/Harga terakhir, bisa diubah/)).toBeInTheDocument();
    await user.type(screen.getByLabelText("Jumlah (yard)"), "12.5");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    expect(onSave).toHaveBeenCalledWith([
      {
        tanggal: today,
        nama_bahan: "Wolfis",
        kode_bahan: "WLF-01",
        satuan: "yard",
        jumlah: 12.5,
        harga_satuan: 16000,
        total_harga: 200000,
        jatuh_tempo: addFourMonths(today),
        catatan: null,
        foto_url: null,
        status_bayar: "belum",
      },
    ]);
  });

  it("saves several new fabrics with one date, due date and note", async () => {
    const { user, onSave } = setup();
    await user.click(await screen.findByRole("button", { name: "+ Bahan baru" }));
    await user.type(screen.getByLabelText("Nama bahan"), " Katun ");
    await user.type(screen.getByLabelText("Kode, kalau ada"), "KTN");
    await user.type(screen.getByLabelText("Jumlah (yard)"), "3");
    await user.type(screen.getByLabelText("Harga per yard"), "10500");
    await user.click(screen.getByRole("button", { name: "Set Foto" }));
    await user.click(screen.getByRole("button", { name: "+ Bahan lain" }));
    const second = within(screen.getByRole("region", { name: "Bahan 2" }));
    await user.click(second.getByRole("button", { name: "Sifon" }));
    await user.type(second.getByLabelText("Jumlah (yard)"), "2");
    expect(screen.getByText("Rp 49.500")).toBeInTheDocument();

    await user.click(screen.getByText("Tanggal dan catatan"));
    fireEvent.change(screen.getByLabelText("Tanggal terima"), { target: { value: "2026-03-10" } });
    expect(screen.getByLabelText("Jatuh tempo")).toHaveValue("2026-07-10");
    await user.type(screen.getByLabelText("Catatan buat semua bahan ini"), "Toko A");
    await user.click(screen.getByRole("button", { name: "Simpan" }));

    const shared = {
      tanggal: "2026-03-10",
      satuan: "yard",
      jatuh_tempo: "2026-07-10",
      catatan: "Toko A",
      status_bayar: "belum",
    };
    expect(onSave).toHaveBeenCalledWith([
      {
        ...shared,
        nama_bahan: "Katun",
        kode_bahan: "KTN",
        jumlah: 3,
        harga_satuan: 10500,
        total_harga: 31500,
        foto_url: "https://foto.jpg",
      },
      {
        ...shared,
        nama_bahan: "Sifon",
        kode_bahan: null,
        jumlah: 2,
        harga_satuan: 9000,
        total_harga: 18000,
        foto_url: null,
      },
    ]);
  });

  it("asks for a fabric and an amount before saving", async () => {
    const { user, onSave } = setup();
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Isi minimal 1 bahan dan jumlahnya.");
    expect(onSave).not.toHaveBeenCalled();
  });

  it("removes an extra fabric, but never the only one", async () => {
    const { user } = setup();
    expect(screen.queryByRole("button", { name: /Hapus bahan/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "+ Bahan lain" }));
    await user.click(screen.getByRole("button", { name: "Hapus bahan 2" }));
    expect(screen.queryByRole("region", { name: "Bahan 2" })).not.toBeInTheDocument();
  });

  it("keeps the form and says so when saving fails", async () => {
    const { user } = setup(vi.fn().mockRejectedValue(new Error("Server error")));
    await user.click(await screen.findByRole("button", { name: "Sifon" }));
    await user.type(screen.getByLabelText("Jumlah (yard)"), "1");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/Gagal menyimpan pembelian bahan/),
    );
    expect(screen.getByLabelText("Jumlah (yard)")).toHaveValue("1");
  });

  it("closes without saving", async () => {
    const { user, onClose, onSave } = setup();
    await user.click(screen.getByRole("button", { name: "Kembali" }));
    expect(onClose).toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });
});
