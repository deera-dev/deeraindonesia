import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../../test/utils";
import { api, resetApi } from "./cmtTestKit";

const h = vi.hoisted(() => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../api", async () => (await import("./cmtTestKit")).api);
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: h.toast }));
vi.mock("@deera/shared/lib/bepUtils", () => ({ localDateStr: () => "2026-12-29" }));
vi.mock("../../produksi-hpp", async () => ({
  useBahanOptions: () => [
    {
      id: "b1",
      nama_bahan: "Sifon",
      kode_bahan: null,
      satuan: "meter",
      harga_satuan: 1,
      _type: "beli",
      _label: "Sifon",
    },
  ],
  BahanPickerModal: (await import("../../produksi-hpp/components/BahanPickerModal")).default,
}));

import { fieldPicks } from "@deera/shared/lib/fieldPicks";
import KirimBahanForm from "./KirimBahanForm";

const user = userEvent.setup();
const press = async (name: string | RegExp) =>
  user.click(await screen.findByRole("button", { name }));

function open() {
  const onClose = vi.fn();
  render(<KirimBahanForm onClose={onClose} />, { wrapper: createWrapper() });
  return { onClose };
}

beforeEach(() => {
  vi.clearAllMocks();
  resetApi();
  api.fetchCmtVendors.mockResolvedValue([{ nama: "Vendor C", lokasi: null, upahTerakhir: null }]);
});

describe("KirimBahanForm", () => {
  it("offers known fabrics on the keyboard and takes their unit along", async () => {
    open();
    const nama = screen.getByPlaceholderText("Nama bahan (cth: Wolfis)");
    await user.type(nama, "sif");
    act(() => fieldPicks(nama)?.[0]?.onPick?.());
    expect(nama).toHaveValue("Sifon");
    expect(screen.getByRole("button", { name: "meter" })).toHaveAttribute("aria-pressed", "true");
  });

  it("saves the fabric that was typed and nothing about codes or sizes", async () => {
    const { onClose } = open();
    await press("Vendor C");
    await user.type(screen.getByPlaceholderText("Nama bahan (cth: Wolfis)"), "Wolfis");
    await user.type(screen.getByLabelText("Jumlah bahan 1"), "50");
    await press("Kirim");
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(api.createCmtFullKirim.mock.calls[0]?.[0]).toEqual({
      namaVendor: "Vendor C",
      tanggalKirim: "2026-12-29",
      estimasiSelesai: "",
      bahan: [{ nama_bahan: "Wolfis", kode_bahan: "", satuan: "yard", jumlah: "50" }],
      catatan: "",
    });
  });

  it("a fabric bought before fills in name and unit; rows without an amount are left out", async () => {
    open();
    await press("Vendor C");
    await press("Pilih dari bahan yang ada");
    await user.click(screen.getByText("Sifon"));
    await user.type(screen.getByLabelText("Jumlah bahan 1"), "12.5");
    await press("+ Bahan lain");
    expect(screen.getAllByPlaceholderText("Nama bahan (cth: Wolfis)")).toHaveLength(2);
    await press("Kirim");
    await waitFor(() => expect(api.createCmtFullKirim).toHaveBeenCalled());
    expect(api.createCmtFullKirim.mock.calls[0]?.[0].bahan).toEqual([
      { nama_bahan: "Sifon", kode_bahan: "", satuan: "meter", jumlah: "12.5" },
    ]);
  });

  it("asks for vendor and fabric first", async () => {
    open();
    await press("Kirim");
    expect(screen.getByRole("alert")).toHaveTextContent("Pilih vendornya dulu.");
    await press("Vendor C");
    await press("Kirim");
    expect(screen.getByRole("alert")).toHaveTextContent("Isi minimal 1 bahan");
    expect(api.createCmtFullKirim).not.toHaveBeenCalled();
  });

  it("stays open when saving fails", async () => {
    api.createCmtFullKirim.mockRejectedValue(new Error("x"));
    const { onClose } = open();
    await press("Vendor C");
    await user.type(screen.getByPlaceholderText("Nama bahan (cth: Wolfis)"), "Wolfis");
    await user.type(screen.getByLabelText("Jumlah bahan 1"), "50");
    await press("Kirim");
    await waitFor(() =>
      expect(h.toast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal menyimpan pengiriman bahan"),
      ),
    );
    expect(onClose).not.toHaveBeenCalled();
  });
});
