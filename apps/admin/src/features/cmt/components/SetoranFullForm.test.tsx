import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../../test/utils";
import { api, PRODUCTS, resetApi } from "./cmtTestKit";

const h = vi.hoisted(() => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../api", async () => (await import("./cmtTestKit")).api);
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: h.toast }));
vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: () => ({ products: PRODUCTS }),
}));
vi.mock("@deera/shared/lib/bepUtils", () => ({ localDateStr: () => "2026-12-29" }));
vi.mock("../../produksi-record", async () => ({
  QtyGrid: (await import("../../produksi-record/components/QtyGrid")).default,
}));

import SetoranFullForm from "./SetoranFullForm";

const user = userEvent.setup();
const press = async (name: string | RegExp) =>
  user.click(await screen.findByRole("button", { name }));

function open() {
  const onClose = vi.fn();
  render(<SetoranFullForm onClose={onClose} />, { wrapper: createWrapper() });
  return { onClose };
}
const saved = async () => {
  await waitFor(() => expect(api.createSetoranFull).toHaveBeenCalled());
  return api.createSetoranFull.mock.calls[0]?.[0];
};

beforeEach(() => {
  vi.clearAllMocks();
  resetApi();
  api.fetchCmtVendors.mockResolvedValue([{ nama: "Vendor B", lokasi: null, upahTerakhir: 10000 }]);
});

describe("SetoranFullForm", () => {
  it("one table instead of a row per color: saves each filled cell and shows the wage", async () => {
    const { onClose } = open();
    await press("Vendor B");
    await press("Pilih D-01-OSK");
    await user.type(screen.getByLabelText("Jumlah untuk semua"), "5");
    await press("Isi semua");
    await user.clear(screen.getByLabelText("MERAH Gamis"));
    await user.type(screen.getByLabelText("HITAM Midi"), "0");
    expect(screen.getByText("60 pcs masuk stok Gudang")).toBeInTheDocument();
    expect(screen.getByText("Upah Rp 600.000")).toBeInTheDocument();
    await press("Simpan");
    expect(await saved()).toEqual({
      namaVendor: "Vendor B",
      kodeProduk: "D-01-OSK",
      tanggalSetor: "2026-12-29",
      hargaUpah: "10000",
      items: [
        { size: "Midi", warna: "HITAM", qty: "50" },
        { size: "Midi", warna: "MERAH", qty: "5" },
        { size: "Gamis", warna: "HITAM", qty: "5" },
      ],
      catatan: "",
    });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("a code without colors or sizes offers every size and saves an empty color", async () => {
    open();
    await press("Vendor B");
    await press("Pilih D-02-SFN");
    await press("Midi");
    await user.type(screen.getByLabelText("Midi"), "7");
    await press("Simpan");
    expect((await saved()).items).toEqual([{ size: "Midi", warna: "", qty: "7" }]);
  });

  it("a code with colors can still take pieces without a color", async () => {
    open();
    await press("Vendor B");
    await press("Pilih D-01-OSK");
    await press("+ Baris tanpa warna");
    await user.type(screen.getByRole("textbox", { name: "Midi" }), "3");
    await press("Simpan");
    expect((await saved()).items).toEqual([{ size: "Midi", warna: "", qty: "3" }]);
  });

  it("the wage may come later", async () => {
    open();
    await press("Vendor B");
    await user.clear(screen.getByLabelText("Upah per pcs, boleh nyusul"));
    await press("Pilih D-01-OSK");
    await user.type(screen.getByLabelText("HITAM Midi"), "5");
    await press("Simpan");
    expect((await saved()).hargaUpah).toBe("");
  });

  it("a size that is switched off is not saved, another code starts empty", async () => {
    open();
    await press("Vendor B");
    await press("Pilih D-01-OSK");
    await user.type(screen.getByLabelText("HITAM Midi"), "5");
    await user.type(screen.getByLabelText("HITAM Gamis"), "2");
    await press("Midi");
    expect(screen.getByText("2 pcs masuk stok Gudang")).toBeInTheDocument();
    await press("Ganti kode");
    await press("Pilih D-01-OSK");
    expect(screen.getByText("0 pcs masuk stok Gudang")).toBeInTheDocument();
  });

  it("asks for vendor, code and quantity in turn", async () => {
    open();
    const alert = () => screen.getByRole("alert");
    await press("Simpan");
    expect(alert()).toHaveTextContent("Pilih vendornya dulu.");
    await press("Vendor B");
    await press("Simpan");
    expect(alert()).toHaveTextContent("Pilih kodenya dulu.");
    await press("Pilih D-01-OSK");
    await press("Simpan");
    expect(alert()).toHaveTextContent("Isi jumlahnya dulu");
    expect(api.createSetoranFull).not.toHaveBeenCalled();
  });

  it("stays open when saving fails", async () => {
    api.createSetoranFull.mockRejectedValue(new Error("x"));
    const { onClose } = open();
    await press("Vendor B");
    await press("Pilih D-01-OSK");
    await user.type(screen.getByLabelText("HITAM Midi"), "5");
    await press("Simpan");
    await waitFor(() =>
      expect(h.toast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal menyimpan setoran CMT Full"),
      ),
    );
    expect(onClose).not.toHaveBeenCalled();
  });
});
