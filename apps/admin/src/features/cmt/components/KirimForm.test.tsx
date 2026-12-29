import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../../test/utils";
import { api, kirimRow, PRODUCTS, resetApi } from "./cmtTestKit";

const h = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() },
  openCards: [] as unknown[],
}));

vi.mock("../api", async () => (await import("./cmtTestKit")).api);
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: h.toast }));
vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: () => ({ products: PRODUCTS }),
}));
vi.mock("@deera/shared/lib/bepUtils", () => ({ localDateStr: () => "2026-12-29" }));
vi.mock("../../produksi-jahit/hooks", () => ({
  useJahitCards: () => ({ cards: h.openCards, loading: false }),
}));

import KirimForm from "./KirimForm";

const card = (id: string, o = {}) => ({
  id,
  kode_produk: "D-01-OSK",
  size: "Midi",
  warna: "HITAM",
  qty: 10,
  status: "belum_assign",
  ...o,
});
const C1 = card("c1");
const C2 = card("c2", { warna: "PUTIH", qty: 4 });
const S1 = card("s1", { kode_produk: "D-02-SFN", warna: "_", qty: 6 });
const VENDORS = [
  { nama: "Bu Ani", lokasi: null, upahTerakhir: null },
  { nama: "Pak Ebot", lokasi: "Cideng", upahTerakhir: 27000 },
];

const user = userEvent.setup();
const press = async (name: string | RegExp) =>
  user.click(await screen.findByRole("button", { name }));

function open() {
  const onClose = vi.fn();
  render(<KirimForm onClose={onClose} />, { wrapper: createWrapper() });
  return { onClose };
}
const sent = async () => {
  await waitFor(() => expect(api.createKirimCmtJahit).toHaveBeenCalled());
  return api.createKirimCmtJahit.mock.calls[0]?.[0];
};

beforeEach(() => {
  vi.clearAllMocks();
  resetApi();
  h.openCards = [C1, C2, S1];
  api.fetchCmtVendors.mockResolvedValue(VENDORS);
  api.fetchAvailablePotonganByKode.mockImplementation(async (kode: string) =>
    kode === "D-01-OSK" ? [C1, C2] : [S1],
  );
});

describe("KirimForm", () => {
  it("vendor, codes, Kirim: sends every free piece of the ticked codes, with the last wage", async () => {
    const { onClose } = open();
    await press("Pak Ebot");
    await press("D-01-OSK");
    await press("D-02-SFN");
    expect(await screen.findByText("2 kode, 20 pcs")).toBeInTheDocument();
    expect(screen.getByText("Midi: HITAM 10, PUTIH 4")).toBeInTheDocument();
    await press("Kirim");
    expect(await sent()).toEqual({
      namaVendor: "Pak Ebot",
      tanggalKirim: "2026-12-29",
      estimasiSelesai: "",
      hargaUpah: "27000",
      catatan: "",
      cards: [C1, C2, S1],
    });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(api.saveCmtVendor.mock.calls[0]?.[0]).toEqual({ nama: "Pak Ebot", lokasi: "Cideng" });
  });

  it("a second tap leaves a code out again", async () => {
    open();
    await press("Bu Ani");
    await press("D-01-OSK");
    await press("D-02-SFN");
    await press("D-01-OSK");
    await press("Kirim");
    expect((await sent()).cards).toEqual([S1]);
  });

  it("the wage can be changed or left for later", async () => {
    open();
    await press("Pak Ebot");
    const wage = screen.getByLabelText("Upah per pcs, boleh nyusul");
    expect(wage).toHaveValue("27.000");
    expect(screen.getByText(/Dari upah terakhir vendor ini/)).toBeInTheDocument();
    await user.clear(wage);
    expect(screen.queryByText(/Dari upah terakhir vendor ini/)).toBeNull();
    await press("D-02-SFN");
    await press("Kirim");
    expect((await sent()).hargaUpah).toBe("");
  });

  it("a new vendor typed in another case of a known one uses the known name", async () => {
    open();
    await press("Vendor lain");
    await user.type(screen.getByLabelText("Nama vendor"), "pak ebot");
    await press("D-02-SFN");
    await press("Kirim");
    expect((await sent()).namaVendor).toBe("Pak Ebot");
  });

  it("the vendor who was sent to last comes first", async () => {
    api.fetchCmtJahitKirim.mockResolvedValue([kirimRow({ nama_vendor: "Pak Ebot" })]);
    open();
    await waitFor(() => {
      const names = [...screen.getByRole("group", { name: "Vendor" }).querySelectorAll("button")];
      expect(names.map((b) => b.textContent)).toEqual(["Pak Ebot", "Bu Ani"]);
    });
  });

  it("pieces an own tailor already has stay behind until they are ticked", async () => {
    h.openCards = [C1, { ...C2, karyawan_nama: "Mbak Sri" }];
    open();
    await press("Bu Ani");
    await press("D-01-OSK");
    expect(await screen.findByText("1 kode, 10 pcs")).toBeInTheDocument();
    await press("4 pcs lagi di Mbak Sri. Ikutin?");
    expect(screen.getByText("1 kode, 14 pcs")).toBeInTheDocument();
    await press("4 pcs dari Mbak Sri ikut dikirim");
    await press("Kirim");
    expect((await sent()).cards).toEqual([C1]);
  });

  it("pieces that own tailors handed in are named and never sent", async () => {
    api.fetchAvailablePotonganByKode.mockResolvedValue([C1, { ...C2, status: "ready_finishing" }]);
    open();
    await press("Bu Ani");
    await press("D-01-OSK");
    expect(await screen.findByText(/^4 pcs udah diterima tim sendiri/)).toBeInTheDocument();
    await press("Kirim");
    expect((await sent()).cards).toEqual([C1]);
  });

  it("a code without cut pieces can still be looked up, and says there is nothing", async () => {
    h.openCards = [S1];
    api.fetchAvailablePotonganByKode.mockResolvedValue([]);
    open();
    expect(screen.queryByRole("button", { name: "D-01-OSK" })).toBeNull();
    await user.type(screen.getByPlaceholderText("Cari kode"), "d-01");
    await press("D-01-OSK");
    expect(api.fetchAvailablePotonganByKode).toHaveBeenCalledWith("D-01-OSK", expect.anything());
    expect(await screen.findByText("Nggak ada potongan yang bisa dikirim.")).toBeInTheDocument();
    await press("Bu Ani");
    await press("Kirim");
    expect(screen.getByRole("alert")).toHaveTextContent("Pilih potongan");
    expect(api.createKirimCmtJahit).not.toHaveBeenCalled();
  });

  it("asks for the vendor and the pieces before sending", async () => {
    open();
    await press("Kirim");
    expect(screen.getByRole("alert")).toHaveTextContent("Pilih vendornya dulu.");
    await press("Bu Ani");
    await press("Kirim");
    expect(screen.getByRole("alert")).toHaveTextContent("Pilih potongan yang mau dikirim dulu.");
  });

  it("stays open when sending fails, and says so when the pieces can't be read", async () => {
    api.createKirimCmtJahit.mockRejectedValue(new Error("Failed to fetch"));
    const { onClose } = open();
    await press("Bu Ani");
    await press("D-02-SFN");
    await press("Kirim");
    await waitFor(() =>
      expect(h.toast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal menyimpan pengiriman ke CMT"),
      ),
    );
    expect(onClose).not.toHaveBeenCalled();
    api.fetchAvailablePotonganByKode.mockRejectedValue(new Error("x"));
    await press("D-01-OSK");
    await waitFor(() =>
      expect(h.toast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal mengambil buku potongan"),
      ),
    );
  });

  it("date, expected date and note are one tap away and are sent along", async () => {
    open();
    await press("Bu Ani");
    await press("D-02-SFN");
    await press(/^Tanggal dan catatan/);
    await user.type(screen.getByLabelText("Catatan"), "Rapihin");
    await user.type(screen.getByLabelText("Perkiraan balik"), "2027-01-05");
    await press("Kirim");
    expect(await sent()).toMatchObject({ catatan: "Rapihin", estimasiSelesai: "2027-01-05" });
  });

  it("back closes the form", async () => {
    const { onClose } = open();
    await press("Kembali");
    expect(onClose).toHaveBeenCalled();
  });
});
