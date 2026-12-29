import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../../test/utils";

vi.mock("../api", async () => (await import("./bahanTestKit")).api);
vi.mock("./FotoUpload", () => ({ default: () => null }));

import { localDateStr } from "@deera/shared/lib/bepUtils";
import { addFourMonths } from "../utils";
import { bahanRow, resetApi } from "./bahanTestKit";
import PinjamScreen from "./PinjamScreen";

const today = localDateStr();

function setup(onSave = vi.fn().mockResolvedValue(undefined)) {
  render(<PinjamScreen onSave={onSave} onClose={vi.fn()} />, { wrapper: createWrapper() });
  return { onSave, user: userEvent.setup() };
}

beforeEach(() =>
  resetApi({
    pinjam: [
      bahanRow({
        id: "p1",
        nama_bahan: "Sifon",
        kode_bahan: null,
        satuan: "meter",
        harga_satuan: 9000,
        nama_pemberi: "Toko A",
        arah_pinjam: "masuk",
      }),
    ],
  }),
);

describe("PinjamScreen", () => {
  it("saves a loan that comes in from a known lender", async () => {
    const { user, onSave } = setup();
    await user.click(await screen.findByRole("button", { name: "Toko A" }));
    await user.click(screen.getByRole("button", { name: "Sifon" }));
    await user.type(screen.getByLabelText("Jumlah (meter)"), "4");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    expect(onSave).toHaveBeenCalledWith([
      {
        tanggal: today,
        arah_pinjam: "masuk",
        nama_pemberi: "Toko A",
        nama_peminjam: null,
        nama_bahan: "Sifon",
        kode_bahan: null,
        satuan: "meter",
        jumlah: 4,
        harga_satuan: 9000,
        total_harga: 36000,
        jatuh_tempo: addFourMonths(today),
        catatan: null,
        foto_url: null,
        status_bayar: "belum",
      },
    ]);
  });

  it("saves a loan that goes out, in another unit", async () => {
    const { user, onSave } = setup();
    await user.click(screen.getByRole("button", { name: "Kita pinjamin" }));
    await user.type(screen.getByLabelText("Nama yang pinjam"), " Bu Sri ");
    await user.click(screen.getByRole("button", { name: "+ Bahan baru" }));
    await user.type(screen.getByLabelText("Nama bahan"), "Katun");
    await user.click(screen.getByRole("button", { name: "roll" }));
    await user.type(screen.getByLabelText("Jumlah (roll)"), "2");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    expect(onSave).toHaveBeenCalledWith([
      expect.objectContaining({
        arah_pinjam: "keluar",
        nama_pemberi: null,
        nama_peminjam: "Bu Sri",
        nama_bahan: "Katun",
        satuan: "roll",
        jumlah: 2,
        harga_satuan: 0,
        total_harga: 0,
      }),
    ]);
  });

  it("asks who before anything else", async () => {
    const { user, onSave } = setup();
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Isi pinjam dari siapa dulu.");
    await user.click(screen.getByRole("button", { name: "Kita pinjamin" }));
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Isi siapa yang pinjam dulu.");
    await user.type(screen.getByLabelText("Nama yang pinjam"), "Bu Sri");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Isi minimal 1 bahan dan jumlahnya.");
    expect(onSave).not.toHaveBeenCalled();
  });

  it("says so when saving fails", async () => {
    const { user } = setup(vi.fn().mockRejectedValue(new Error("Server error")));
    await user.click(await screen.findByRole("button", { name: "Toko A" }));
    await user.click(screen.getByRole("button", { name: "Sifon" }));
    await user.type(screen.getByLabelText("Jumlah (meter)"), "4");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/Gagal menyimpan bahan pinjam/),
    );
  });
});
