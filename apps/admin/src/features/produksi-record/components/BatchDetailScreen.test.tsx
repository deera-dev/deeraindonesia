import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../../test/utils";
import { api, BAHAN_OPTIONS, PRODUCTS, resetApi } from "./batchTestKit";

const h = vi.hoisted(() => ({ toast: { success: vi.fn(), error: vi.fn(), warn: vi.fn() } }));

vi.mock("../api", async () => (await import("./batchTestKit")).api);
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: h.toast }));
vi.mock("@deera/shared/features/products/hooks", () => ({
  useInvalidateProducts: () => vi.fn(),
  useProducts: () => ({ products: PRODUCTS }),
}));
vi.mock("../../produksi-hpp", async () => ({
  useBahanOptions: () => BAHAN_OPTIONS,
  BahanPickerModal: (await import("../../produksi-hpp/components/BahanPickerModal")).default,
}));
vi.mock("../../produksi-sampel/hooks", async () => import("../../produksi-sampel/utils"));

import { PartialBatchError } from "../utils";
import BatchDetailScreen from "./BatchDetailScreen";

const batch = {
  id: "b1",
  batch_no: "PROD-20240101-111",
  tanggal_produksi: "2024-01-01",
  kode_produk: "D-07-OSK",
  sizes: [
    {
      size: "Midi",
      warna: [
        { warna: "HITAM", qty: 5 },
        { warna: "MERAH", qty: 3 },
      ],
    },
  ],
  total_kain: 8,
  hpp_per_item: 98000,
  bahan_dipakai: [{ nama_bahan: "Wolfis", kode_bahan: "WLF", satuan: "yard", jumlah: 16 }],
  hpp_snapshot: null,
  upah_jahit: 25000,
  tukang_potong_id: "k1",
  catatan: "Potong pagi",
  created_at: "2024-01-01T00:00:00Z",
};

const user = userEvent.setup();
const field = (name: string | RegExp) => screen.getByLabelText(name);
const press = (name: string | RegExp) => user.click(screen.getByRole("button", { name }));
const menu = async (item: string) => {
  await press("Aksi lain untuk D-07-OSK");
  await user.click(screen.getByRole("menuitem", { name: item }));
};

function open(patch = {}) {
  const props = { onSaved: vi.fn(), onDelete: vi.fn(), onClose: vi.fn() };
  render(<BatchDetailScreen batch={{ ...batch, ...patch } as never} {...props} />, {
    wrapper: createWrapper(),
  });
  return props;
}

async function saved() {
  await waitFor(() => expect(api.updateBatch).toHaveBeenCalledTimes(1));
  return api.updateBatch.mock.calls[0] as [Record<string, unknown>, unknown[], unknown];
}

beforeEach(() => {
  vi.clearAllMocks();
  resetApi();
});

describe("BatchDetailScreen", () => {
  it("opens on the quantities, with what the old detail showed", async () => {
    open();
    expect(field("HITAM Midi")).toHaveValue("5");
    expect(field("MERAH Midi")).toHaveValue("3");
    expect(screen.getByText(/PROD-20240101-111/)).toHaveTextContent("HPP Rp 98.000");
    expect(screen.getByText("Wolfis: 16 yard")).toBeInTheDocument();
    expect(screen.getByText("Potong pagi")).toBeInTheDocument();
    expect(field("Upah jahit per potong, boleh nyusul")).toHaveValue("25.000");
    expect(await screen.findByRole("button", { name: "Pak Udin" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("saving without a change sends the batch back untouched", async () => {
    const { onSaved } = open();
    await screen.findByRole("button", { name: "Pak Udin" });
    await press("Simpan 8 pcs");
    const [payload, extra, shared] = await saved();
    const info = {
      batchNo: "PROD-20240101-111",
      tanggal: "2024-01-01",
      tukangPotongId: "k1",
      tukangPotongNama: "Pak Udin",
    };
    expect(payload).toEqual({
      initial: batch,
      kode: "D-07-OSK",
      totalKain: 8,
      sizes: batch.sizes,
      bahanDipakai: batch.bahan_dipakai,
      upahJahit: 25000,
      catatan: "Potong pagi",
      ...info,
    });
    expect(extra).toEqual([]);
    expect(shared).toEqual({ ...info, bahanList: [] });
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(h.toast.success).toHaveBeenCalledTimes(1);
    expect(h.toast.warn).not.toHaveBeenCalled();
  });

  it("one corrected quantity and wage: only those change, the fabric follows the total", async () => {
    open({
      hpp_snapshot: {
        bahan_items: [
          { nama_bahan: "Wolfis", kode_bahan: null, satuan: "yard", qty_per_baju: 2.15 },
        ],
      },
    });
    await user.clear(field("MERAH Midi"));
    await user.type(field("MERAH Midi"), "7");
    expect(screen.getByText("Tadinya 8 pcs")).toBeInTheDocument();
    await user.clear(field(/^Upah jahit/));
    await user.type(field(/^Upah jahit/), "30000");
    await press("Simpan 12 pcs");
    const [payload] = await saved();
    expect(payload).toMatchObject({
      totalKain: 12,
      upahJahit: 30000,
      sizes: [
        {
          size: "Midi",
          warna: [
            { warna: "HITAM", qty: 5 },
            { warna: "MERAH", qty: 7 },
          ],
        },
      ],
      bahanDipakai: [{ nama_bahan: "Wolfis", kode_bahan: "", satuan: "yard", jumlah: 25.8 }],
    });
  });

  it("a removed color and a new size are saved as shown", async () => {
    open();
    await press("Hapus warna MERAH");
    await press("Gamis");
    await user.type(field("HITAM Gamis"), "6");
    await press("Simpan 11 pcs");
    const [payload] = await saved();
    expect(payload).toMatchObject({
      totalKain: 11,
      sizes: [
        { size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] },
        { size: "Gamis", warna: [{ warna: "HITAM", qty: 6 }] },
      ],
    });
  });

  it("keeps a color name that holds a comma in one piece", async () => {
    const sizes = [{ size: "Midi", warna: [{ warna: "HITAM, PUTIH", qty: 4 }] }];
    open({ sizes, total_kain: 4 });
    await press("Simpan 4 pcs");
    expect((await saved())[0]).toMatchObject({ sizes, totalKain: 4 });
  });

  it("the wage is empty, not 0, when the batch has none", () => {
    open({ upah_jahit: 0 });
    expect(field(/^Upah jahit/)).toHaveValue("");
  });

  it("changing the code says what it was", async () => {
    open();
    await press(/Kode, nomor, tanggal/);
    await user.clear(field("Nomor kode"));
    await user.type(field("Nomor kode"), "08");
    expect(screen.getByText("Kodenya berubah dari D-07-OSK.")).toBeInTheDocument();
    await press("Simpan 8 pcs");
    expect((await saved())[0]).toMatchObject({ kode: "D-08-OSK", initial: batch });
  });

  it("says when the code has no HPP", async () => {
    open();
    expect(await screen.findByText(/belum ada HPP/)).toBeInTheDocument();
  });

  it("uses the HPP for the fabric when the batch has no snapshot", async () => {
    api.fetchHppTemplate.mockResolvedValue({
      total_hpp: 90000,
      bahan_items: [{ nama_bahan: "Wolfis", kode_bahan: "WLF", satuan: "yard", qty_per_baju: 2 }],
    });
    open();
    await waitFor(() => expect(screen.queryByText("Ngecek HPP...")).toBeNull());
    expect(screen.queryByText(/belum ada HPP/)).toBeNull();
    await press("Simpan 8 pcs");
    expect((await saved())[0]).toMatchObject({
      bahanDipakai: [{ nama_bahan: "Wolfis", kode_bahan: "WLF", satuan: "yard", jumlah: 16 }],
    });
  });

  it("a code added from the menu is saved apart from the batch itself", async () => {
    open();
    expect(screen.queryByText("Kode tambahan di batch ini")).toBeNull();
    await menu("Tambah kode ke batch ini");
    await press("Pilih bahan");
    await user.click(within(screen.getByRole("dialog")).getByText("Wolfis Premium"));
    await user.type(field("Nomor kode 1"), "91");
    await user.type(field("Warna kode tambahan, pisah pakai koma"), "navy");
    await user.type(field("Upah jahit kode tambahan"), "20000");
    const card = within(screen.getByRole("region", { name: "D-91-WLF" }));
    await user.click(card.getByRole("button", { name: "Gamis" }));
    await user.type(card.getByLabelText("D-91-WLF NAVY Gamis"), "10");
    await press("Simpan 18 pcs");
    const [payload, extra, shared] = await saved();
    expect(payload).toMatchObject({ kode: "D-07-OSK", totalKain: 8, sizes: batch.sizes });
    expect(extra).toMatchObject([
      {
        kode: "D-91-WLF",
        bahan: "Wolfis Premium",
        warnaList: ["NAVY"],
        sizes: [{ size: "Gamis", warna: [{ warna: "NAVY", qty: 10 }] }],
        totalKain: 10,
        upahJahit: 20000,
      },
    ]);
    expect(shared).toMatchObject({ bahanList: [BAHAN_OPTIONS[0]] });
  });

  it("warns about sewing cards that failed, for the batch and the added code", async () => {
    api.updateBatch.mockResolvedValue({
      jahitCardsError: new Error("RLS violation"),
      extraFailures: ["D-09-OSK"],
    });
    open();
    await press("Simpan 8 pcs");
    await waitFor(() => expect(h.toast.success).toHaveBeenCalled());
    expect(h.toast.warn).toHaveBeenCalledWith(expect.stringContaining("D-07-OSK, D-09-OSK"));
  });

  it("stays open and says so when saving fails", async () => {
    api.updateBatch.mockRejectedValue(new Error("Network error"));
    const { onSaved } = open();
    await press("Simpan 8 pcs");
    expect(await screen.findByRole("alert")).toHaveTextContent("Periksa internet");
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("keeps the cutter who no longer works here", async () => {
    open({ tukang_potong_id: "k9", tukang_potong_nama: "Pak Lama" });
    await screen.findByRole("button", { name: "Pak Udin" });
    expect(screen.getByRole("button", { name: "Pak Lama" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await press("Simpan 8 pcs");
    expect((await saved())[0]).toMatchObject({
      tukangPotongId: "k9",
      tukangPotongNama: "Pak Lama",
    });
  });

  it("a retry after an added code failed neither renames nor saves again", async () => {
    api.updateBatch.mockRejectedValueOnce(
      new PartialBatchError(new Error("Failed to fetch"), 1, { failures: [] }),
    );
    open();
    await press(/Kode, nomor, tanggal/);
    await user.clear(field("Nomor kode"));
    await user.type(field("Nomor kode"), "08");
    await menu("Tambah kode ke batch ini");
    await press("+ Kode lain");
    await user.type(field("Huruf bahan 1"), "SFN");
    for (const [i, angka] of [
      [1, "91"],
      [2, "92"],
    ] as const) {
      await user.type(field(`Nomor kode ${i}`), angka);
      const card = within(screen.getByRole("region", { name: `D-${angka}-SFN` }));
      await user.click(card.getByRole("button", { name: "Midi" }));
      await user.type(card.getByLabelText(`D-${angka}-SFN Midi`), "2");
    }
    await press("Simpan 12 pcs");
    expect(await screen.findByRole("alert")).toHaveTextContent(/D-08-OSK, D-91-SFN udah kesimpan/);
    await press("Simpan 10 pcs");
    await waitFor(() => expect(api.updateBatch).toHaveBeenCalledTimes(2));
    const [payload, extra] = api.updateBatch.mock.calls[1] as [object, object[]];
    expect(payload).toMatchObject({ kode: "D-08-OSK", initial: { kode_produk: "D-08-OSK" } });
    expect(extra).toMatchObject([{ kode: "D-92-SFN", totalKain: 2 }]);
    expect(extra).toHaveLength(1);
  });

  it("deletes only from the menu", async () => {
    const { onDelete } = open();
    await menu("Hapus batch dan produk");
    expect(onDelete).toHaveBeenCalledWith(batch);
  });
});
