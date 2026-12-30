import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../../test/utils";
import { api, kirimRow, PRODUCTS, resetApi } from "./cmtTestKit";

const h = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), warn: vi.fn() },
  target: vi.fn(),
  highlight: vi.fn(),
}));

vi.mock("../api", async () => (await import("./cmtTestKit")).api);
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: h.toast }));
vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "a@b.com" } }),
}));
vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: () => ({ products: PRODUCTS }),
}));
vi.mock("@deera/shared/features/search/hooks", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useSearchDialog: () => ({ hasHeaderButton: false }),
  useSearchTarget: h.target,
  highlightRecord: h.highlight,
}));
vi.mock("@deera/shared/lib/bepUtils", () => ({ localDateStr: () => "2026-12-29" }));
vi.mock("../../../shared/components/ProduksiLayout", () => ({
  default: ({ headerAction, children }: { headerAction: unknown; children: unknown }) => (
    <div>
      {headerAction as never}
      {children as never}
    </div>
  ),
}));
vi.mock("./KirimForm", () => ({ default: () => <div>KirimForm</div> }));
vi.mock("./KirimBahanForm", () => ({ default: () => <div>KirimBahanForm</div> }));
vi.mock("./SetoranFullForm", () => ({ default: () => <div>SetoranFullForm</div> }));
vi.mock("../../../shared/components/PdfModal", () => ({
  default: ({ title, spec }: { title: string; spec: { total: { value: string } } }) => (
    <div>
      {title} {spec.total.value}
    </div>
  ),
}));

import { ADMIN_PLACES } from "../../search/places";
import { groupRecords } from "../../search/records";
import CmtPage from "./CmtPage";

const user = userEvent.setup();
const press = async (name: string | RegExp) =>
  user.click(await screen.findByRole("button", { name }));
const tab = (name: RegExp) => user.click(screen.getByRole("tab", { name }));
const menu = async (item: string) => {
  await press("Aksi lain untuk kiriman ini");
  await user.click(screen.getByRole("menuitem", { name: item }));
};

function open(rows: unknown[] = [kirimRow()]) {
  api.fetchCmtJahitKirim.mockResolvedValue(rows);
  return render(<CmtPage />, { wrapper: createWrapper() });
}

const two = [
  kirimRow(),
  kirimRow({ id: "r2", warna: "PUTIH", qty: 5 }),
  kirimRow({ id: "r3", kode_produk: "D-02-SFN", warna: "_", qty: 3 }),
];
const back = (o = {}) => kirimRow({ status: "setor", qty_setor: 8, ...o });

beforeEach(() => {
  vi.clearAllMocks();
  resetApi();
});

describe("CmtPage, tabs", () => {
  it("sorts every shipment under what still has to happen", async () => {
    api.fetchGajiCmtFinalizedIds.mockResolvedValue(["g1"]);
    open([
      kirimRow(),
      back({ id: "r2", kirim_no: "CMT-2", nama_vendor: "Pak Ebot" }),
      back({ id: "r3", kirim_no: "CMT-3", nama_vendor: "Bu Ani", gaji_cmt_id: "g1" }),
      kirimRow({ id: "r4", kirim_no: "CMT-4", nama_vendor: "Mang Udin", status: "batal" }),
      back({ id: "r5", kirim_no: "CMT-5", nama_vendor: "Bu Sari", status: "selesai" }),
    ]);
    expect(await screen.findByText("Bu Tini")).toBeInTheDocument();
    expect(screen.getAllByRole("tab")[0]).toHaveTextContent(/^Semua$/);
    expect(screen.getByRole("tab", { name: "Semua" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getAllByRole("article")).toHaveLength(5);
    await tab(/^Di vendor/);
    expect(screen.getAllByRole("article")).toHaveLength(1);
    await tab(/^Belum dibayar/);
    expect(screen.getByText("Pak Ebot")).toBeInTheDocument();
    expect(screen.getByText("Bu Sari")).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(2);
    await tab(/^Selesai/);
    expect(screen.getByText("Bu Ani")).toBeInTheDocument();
    expect(screen.getByText("Udah dibayar")).toBeInTheDocument();
    expect(screen.getByText("Dibatalkan")).toBeInTheDocument();
  });

  it("an empty list offers to send", async () => {
    open([]);
    expect(await screen.findByText("Belum ada kiriman ke vendor.")).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "+ Kirim" })[1] as HTMLElement);
    expect(screen.getByText("KirimForm")).toBeInTheDocument();
  });

  it("shows long lists in steps, but never holds back one that still needs something", async () => {
    open([
      ...Array.from({ length: 50 }, (_, i) =>
        kirimRow({ id: `r${i}`, kirim_no: `CMT-${i}`, status: "batal" }),
      ),
      kirimRow({ id: "old", kirim_no: "CMT-OLD", nama_vendor: "Pak Lama" }),
    ]);
    expect(await screen.findByText("Pak Lama")).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(41);
    await press("Tampilkan lebih banyak");
    expect(screen.getAllByRole("article")).toHaveLength(51);
  });

  it("puts the late ones first and says how late", async () => {
    open([
      kirimRow({ id: "a", kirim_no: "CMT-A", nama_vendor: "Tanpa tanggal" }),
      kirimRow({
        id: "b",
        kirim_no: "CMT-B",
        nama_vendor: "Nanti",
        estimasi_selesai: "2026-12-31",
      }),
      kirimRow({
        id: "c",
        kirim_no: "CMT-C",
        nama_vendor: "Telat",
        estimasi_selesai: "2026-12-26",
      }),
      kirimRow({ id: "d", kirim_no: "CMT-D", nama_vendor: "Pas", estimasi_selesai: "2026-12-29" }),
    ]);
    await tab(/^Di vendor/);
    expect(await screen.findByText("Telat 3 hari")).toBeInTheDocument();
    expect(screen.getByText("Balik hari ini")).toBeInTheDocument();
    expect(screen.getByText("Balik 31 Des")).toBeInTheDocument();
    const names = screen.getAllByRole("article").map((a) => a.textContent ?? "");
    expect(names.map((n) => n.match(/^(\+\d)?(Telat|Pas|Nanti|Tanpa)/)?.[2])).toEqual([
      "Telat",
      "Pas",
      "Nanti",
      "Tanpa",
    ]);
  });

  it("the search box opens the tab a shipment is in, the form, or CMT Full", async () => {
    open([back()]);
    await waitFor(() => expect(h.target.mock.lastCall?.[2]).toBe(true));
    const go = (t: object) =>
      act(() => h.target.mock.lastCall?.[1]({ page: "/produksi/vendor", ...t }));
    go({ tab: "jahit", open: "CMT-1" });
    expect(screen.getByRole("tab", { name: /^Belum dibayar/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(h.highlight).toHaveBeenCalledWith("CMT-1");
    go({ tab: "full" });
    expect(screen.getByRole("tab", { name: "CMT Full" })).toHaveAttribute("aria-selected", "true");
    go({ tab: "jahit", create: true });
    expect(screen.getByText("KirimForm")).toBeInTheDocument();
  });

  it("the search box opens the right CMT Full list and the vendor advances", async () => {
    open([back()]);
    await waitFor(() => expect(h.target.mock.lastCall?.[2]).toBe(true));
    const go = (kind: string) => {
      const [group] = groupRecords([
        { kind, id: "f1", title: "Bu Tini", detail: null, status: null, date: null },
      ]);
      act(() => h.target.mock.lastCall?.[1](group!.items[0]!.target));
    };
    go("cmtFinished");
    expect(screen.getByRole("radio", { name: "Barang diterima" })).toBeChecked();
    expect(h.highlight).toHaveBeenLastCalledWith("f1");
    go("cmtFabric");
    expect(screen.getByRole("radio", { name: "Bahan dikirim" })).toBeChecked();
    const kasbon = ADMIN_PLACES.find((p) => p.title === "Kasbon vendor");
    act(() => h.target.mock.lastCall?.[1](kasbon!.target));
    expect(screen.getByRole("dialog", { name: "Kasbon vendor" })).toBeInTheDocument();
  });
});

describe("CmtPage, at the vendor", () => {
  it("receives with one tap when nothing differs", async () => {
    open(two);
    await press("Terima");
    await press("Terima 18 dari 18 pcs");
    await waitFor(() => expect(api.setorKirimCmtJahit).toHaveBeenCalled());
    expect(api.setorKirimCmtJahit.mock.calls[0]?.[0]).toEqual({
      kirimNo: "CMT-1",
      tanggalSetor: "2026-12-29",
      itemsSetor: [
        { id: "r1", qtySetor: 10 },
        { id: "r2", qtySetor: 5 },
        { id: "r3", qtySetor: 3 },
      ],
      catatan: "",
    });
  });

  it("corrects a quantity before receiving", async () => {
    open(two);
    await press("Terima");
    await press("Kurangi D-01-OSK HITAM Midi");
    await press("Terima 17 dari 18 pcs");
    await waitFor(() => expect(api.setorKirimCmtJahit).toHaveBeenCalled());
    expect(api.setorKirimCmtJahit.mock.calls[0]?.[0].itemsSetor[0]).toEqual({
      id: "r1",
      qtySetor: 9,
    });
  });

  it("corrects what was sent, only for rows still at the vendor", async () => {
    open([...two.slice(0, 2), back({ id: "r3", warna: "NAVY" })]);
    await press(/^Buka kiriman Bu Tini/);
    await menu("Ubah jumlah");
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.queryByText("NAVY")).toBeNull();
    await user.clear(dialog.getByLabelText("Jumlah D-01-OSK HITAM Midi"));
    await user.type(dialog.getByLabelText("Jumlah D-01-OSK HITAM Midi"), "7");
    await press("Simpan 12 pcs");
    await waitFor(() =>
      expect(api.updateQtyKirimCmtJahitRows.mock.calls[0]?.[0]).toEqual({
        kirimNo: "CMT-1",
        items: [
          { id: "r1", qty: 7 },
          { id: "r2", qty: 5 },
        ],
      }),
    );
  });

  it("keeps the correction open when saving fails", async () => {
    api.updateQtyKirimCmtJahitRows.mockRejectedValue(new Error("x"));
    open(two);
    await press(/^Buka kiriman Bu Tini/);
    await menu("Ubah jumlah");
    await press("Simpan 18 pcs");
    await waitFor(() =>
      expect(h.toast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal menyimpan jumlah kirim"),
      ),
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("cancels only after a yes, without the finished rows", async () => {
    open([kirimRow(), kirimRow({ id: "r2", warna: "PUTIH", status: "selesai" })]);
    await press(/^Buka kiriman Bu Tini/);
    await menu("Batalkan kiriman");
    await press("Nggak jadi");
    expect(api.batalKirimCmtJahit).not.toHaveBeenCalled();
    await menu("Batalkan kiriman");
    await press("Ya, batalkan");
    await waitFor(() =>
      expect(api.batalKirimCmtJahit.mock.calls[0]?.[0]).toEqual({ kirimNo: "CMT-1", ids: ["r1"] }),
    );
  });

  it("says so when cancelling fails", async () => {
    api.batalKirimCmtJahit.mockRejectedValue(new Error("x"));
    open();
    await press(/^Buka kiriman Bu Tini/);
    await menu("Batalkan kiriman");
    await press("Ya, batalkan");
    await waitFor(() =>
      expect(h.toast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal membatalkan pengiriman"),
      ),
    );
  });
});

describe("CmtPage, wage and payment", () => {
  it("fills in the wage from the list, with the total that follows", async () => {
    open([back({ harga_upah: 0 })]);
    await screen.findByRole("tab", { name: /^Belum dibayar1/ });
    await tab(/^Belum dibayar/);
    expect(screen.getByText("Upah belum diisi")).toBeInTheDocument();
    await press("Isi upah");
    const wage = screen.getByLabelText("Upah per pcs");
    expect(wage).toHaveValue("");
    await user.type(wage, "7000");
    // 8 came back, not the 10 that were sent.
    expect(screen.getAllByText("Rp 56.000")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Dibayar langsung" })).toBeDisabled();
    await press("Simpan");
    await waitFor(() =>
      expect(api.updateHargaUpahKirim.mock.calls[0]?.[0]).toEqual({
        kirimNo: "CMT-1",
        hargaUpah: "7000",
      }),
    );
  });

  it("says so when the wage was not saved", async () => {
    api.updateHargaUpahKirim.mockRejectedValue(new Error("x"));
    open();
    await press(/^Buka kiriman Bu Tini/);
    await user.type(screen.getByLabelText("Upah per pcs"), "0");
    await press("Simpan");
    await waitFor(() =>
      expect(h.toast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal menyimpan harga upah"),
      ),
    );
  });

  it("marks as paid with the vendor's advance taken off, never on one tap", async () => {
    api.fetchCmtKasbon.mockResolvedValue([
      { id: "k1", nama_vendor: "Bu Tini", sisa: 15000, status: "belum", tanggal: "2026-12-01" },
    ]);
    open([back(), back({ id: "r2", warna: "PUTIH", status: "batal" })]);
    await screen.findByRole("tab", { name: /^Belum dibayar1/ });
    await tab(/^Belum dibayar/);
    expect(await screen.findByText("Belum dibayar, Rp 97.000")).toBeInTheDocument();
    await press("Dibayar");
    expect(api.tandaiCmtJahitDibayarLangsung).not.toHaveBeenCalled();
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText("Rp 112.000")).toBeInTheDocument();
    expect(dialog.getByText("-Rp 15.000")).toBeInTheDocument();
    await press("Udah, Rp 97.000");
    await waitFor(() =>
      expect(api.tandaiCmtJahitDibayarLangsung.mock.calls[0]?.[0]).toEqual({
        kirimNo: "CMT-1",
        namaVendor: "Bu Tini",
        ids: ["r1"],
        totalModal: 112000,
        user: { email: "a@b.com" },
      }),
    );
  });

  it("the documents carry the same amounts", async () => {
    open([back()]);
    await screen.findByRole("tab", { name: /^Belum dibayar1/ });
    await tab(/^Belum dibayar/);
    await press(/^Buka kiriman Bu Tini/);
    await menu("Invoice");
    expect(screen.getByText("Invoice CMT Rp 56.000")).toBeInTheDocument();
    await menu("Surat jalan");
    expect(screen.getByText("Surat Jalan CMT 10 pcs")).toBeInTheDocument();
  });

  it("no invoice without a wage, and only the delivery note for a cancelled one", async () => {
    open([kirimRow({ harga_upah: 0 }), kirimRow({ id: "x", kirim_no: "CMT-9", status: "batal" })]);
    await screen.findByRole("tab", { name: /^Di vendor1/ });
    await tab(/^Di vendor/);
    await press(/^Buka kiriman Bu Tini/);
    await press("Aksi lain untuk kiriman ini");
    expect(screen.getAllByRole("menuitem").map((m) => m.textContent)).toEqual([
      "Ubah jumlah",
      "Ubah vendor, tanggal, catatan",
      "Surat jalan",
      "+ Kasbon",
      "Batalkan kiriman",
    ]);
    await user.click(screen.getByRole("menuitem", { name: "Surat jalan" }));
    await press("Kembali");
    await tab(/^Selesai/);
    await press(/^Buka kiriman Bu Tini/);
    expect(screen.getByText("Kiriman ini dibatalkan.")).toBeInTheDocument();
    await press("Aksi lain untuk kiriman ini");
    expect(screen.getAllByRole("menuitem").map((m) => m.textContent)).toEqual(["Surat jalan"]);
  });

  it("shows where the vendor is, what came back, and records an advance", async () => {
    api.fetchCmtVendors.mockResolvedValue([
      { nama: "BU TINI", lokasi: "Cideng", upahTerakhir: null },
    ]);
    open([back({ catatan: "Hati-hati" })]);
    await screen.findByRole("tab", { name: /^Belum dibayar1/ });
    await tab(/^Belum dibayar/);
    await press(/^Buka kiriman Bu Tini/);
    expect(await screen.findByText(/Cideng/)).toBeInTheDocument();
    expect(screen.getAllByText("8 dari 10").length).toBeGreaterThan(0);
    expect(screen.getByText("Hati-hati")).toBeInTheDocument();
    await menu("+ Kasbon");
    await user.type(screen.getByLabelText("Jumlah kasbon"), "75000");
    await press("Simpan Kasbon");
    await waitFor(() =>
      expect(api.createCmtKasbon.mock.calls[0]?.[0]).toMatchObject({
        namaVendor: "Bu Tini",
        jumlah: "75000",
        tanggal: "2026-12-29",
      }),
    );
  });
});

describe("CmtPage, vendor advances", () => {
  const kasbon = [
    {
      id: "kb1",
      nama_vendor: "Pak Erik",
      sisa: 50000,
      status: "belum",
      tanggal: "2026-12-01",
      keterangan: "Buat benang",
    },
    { id: "kb2", nama_vendor: "Pak Wiwit", sisa: 0, status: "lunas", tanggal: "2026-12-01" },
  ];
  const openKasbon = async () => {
    await press("Menu lainnya");
    await user.click(screen.getByRole("menuitem", { name: "Kasbon vendor" }));
  };

  it("lists what is open per vendor and deletes after a yes", async () => {
    api.fetchCmtKasbon.mockResolvedValue(kasbon);
    open();
    await openKasbon();
    expect(await screen.findByText("Pak Erik")).toBeInTheDocument();
    expect(screen.getByText(/Buat benang/)).toBeInTheDocument();
    expect(screen.queryByText("Pak Wiwit")).toBeNull();
    await press("Hapus");
    expect(api.deleteCmtKasbon).not.toHaveBeenCalled();
    await user.click(screen.getAllByRole("button", { name: "Hapus" }).at(-1) as HTMLElement);
    await waitFor(() => expect(api.deleteCmtKasbon.mock.calls[0]?.[0]).toBe("kb1"));
  });

  it("says so when there is none and when deleting fails", async () => {
    open();
    await openKasbon();
    expect(screen.getByText("Nggak ada kasbon yang belum lunas.")).toBeInTheDocument();
  });

  it("a failed delete is reported", async () => {
    api.fetchCmtKasbon.mockResolvedValue(kasbon);
    api.deleteCmtKasbon.mockRejectedValue(new Error("x"));
    open();
    await openKasbon();
    await press("Hapus");
    await user.click(screen.getAllByRole("button", { name: "Hapus" }).at(-1) as HTMLElement);
    await waitFor(() =>
      expect(h.toast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal menghapus kasbon vendor"),
      ),
    );
  });
});

describe("CmtPage, CMT Full", () => {
  beforeEach(() => {
    api.fetchCmtFullKirim.mockResolvedValue([
      {
        id: "b1",
        nama_vendor: "Vendor C",
        tanggal_kirim: "2026-11-18",
        estimasi_selesai: null,
        bahan: [{ nama_bahan: "Wolfis", kode_bahan: "WLF", satuan: "yard", jumlah: 50 }],
      },
    ]);
    api.fetchCmtSetoranFull.mockResolvedValue([
      {
        id: "f1",
        nama_vendor: "Vendor B",
        kode_produk: "D-02-SFN",
        tanggal_setor: "2026-11-18",
        items: [
          { size: "Midi", warna: "HITAM", qty: 5 },
          { size: "Midi", warna: "_", qty: 2 },
        ],
        total_upah: 50000,
      },
    ]);
  });

  it("fabric out and goods in are apart, each with its own button at the top", async () => {
    open();
    await tab(/^CMT Full/);
    expect(await screen.findByText("Wolfis, 50 yard")).toBeInTheDocument();
    expect(screen.queryByText("Vendor B, 18 Nov")).toBeNull();
    await press("+ Kirim bahan");
    expect(screen.getByText("KirimBahanForm")).toBeInTheDocument();
  });

  it("goods in show the pieces per size and the wage", async () => {
    open();
    await tab(/^CMT Full/);
    await user.click(screen.getByRole("radio", { name: "Barang diterima" }));
    expect(await screen.findByText("Vendor B, 18 Nov")).toBeInTheDocument();
    expect(screen.getByText("Midi: HITAM 5, Tanpa warna 2")).toBeInTheDocument();
    expect(screen.getByText("Rp 50.000")).toBeInTheDocument();
    await press("+ Terima");
    expect(screen.getByText("SetoranFullForm")).toBeInTheDocument();
  });

  it("empty lists say what is missing", async () => {
    api.fetchCmtFullKirim.mockResolvedValue([]);
    api.fetchCmtSetoranFull.mockResolvedValue([]);
    open();
    await tab(/^CMT Full/);
    expect(await screen.findByText("Belum ada bahan yang dikirim ke vendor.")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Barang diterima" }));
    expect(screen.getByText("Belum ada barang jadi yang diterima.")).toBeInTheDocument();
  });

  it("deletes a fabric note only after a yes, and reports a failure", async () => {
    api.deleteCmtFullKirim.mockRejectedValueOnce(new Error("x"));
    open();
    await tab(/^CMT Full/);
    await press("Hapus kiriman bahan Vendor C");
    await press("Batal");
    expect(api.deleteCmtFullKirim).not.toHaveBeenCalled();
    await press("Hapus kiriman bahan Vendor C");
    await press("Ya, hapus");
    await waitFor(() =>
      expect(h.toast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal menghapus catatan pengiriman bahan"),
      ),
    );
    await press("Ya, hapus");
    await waitFor(() => expect(h.toast.success).toHaveBeenCalled());
    expect(api.deleteCmtFullKirim.mock.lastCall?.[0]).toBe("b1");
  });
});
