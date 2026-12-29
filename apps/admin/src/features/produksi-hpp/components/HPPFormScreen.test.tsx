import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../../test/utils";
import { mergeSpreads } from "../extraSpread";
import type { HppFormStart } from "../hooks";
import { batch, CONFIG, oskelin, resetKit, seeded, template, wolfis } from "./hppTestKit";

vi.mock("../api", async () => (await import("./hppTestKit")).api);
vi.mock("@deera/shared/features/products/hooks", async () => {
  const { data } = await import("./hppTestKit");
  return { useProducts: () => ({ products: data.products }) };
});
vi.mock("../../produksi-record/hooks", async () => {
  const { data } = await import("./hppTestKit");
  return { useBatches: () => ({ batches: data.batches, loading: false }) };
});

import { useBahanOptions, useHppConfig, useHppTemplates } from "../hooks";
import HPPFormScreen from "./HPPFormScreen";

const user = userEvent.setup();
const press = (name: string | RegExp) => user.click(screen.getByRole("button", { name }));
const products = [
  { kode: "D-07-OSK", warna: ["HITAM", "MERAH"] },
  { kode: "D-08-OSK", warna: ["HITAM", "BIRU"] },
  { kode: "D-09-OSK", warna: ["PUTIH", "HITAM"] },
  { kode: "D-10-SFN", warna: ["HITAM", "MERAH", "BIRU"], bahan: "Sifon" },
];
const option = (o: object = {}) => ({
  id: "b9",
  _type: "beli",
  _label: "[Beli] Katun",
  nama_bahan: "Katun",
  kode_bahan: "KTN",
  satuan: "yard",
  harga_satuan: 10000,
  jumlah: 10,
  ...o,
});

const want = { templates: 0, options: 0 };

/** The page only opens the form once its data is there. */
function Loaded(props: { start: HppFormStart; onSave: never; onClose: () => void }) {
  const { templates } = useHppTemplates();
  const config = useHppConfig();
  const options = useBahanOptions();
  const isReady =
    "studio" in config && templates.length === want.templates && options.length === want.options;
  return isReady ? <HPPFormScreen {...props} /> : null;
}

async function open(
  start: HppFormStart,
  kit: Parameters<typeof resetKit>[0] = {},
  onSave = vi.fn().mockResolvedValue(undefined),
) {
  resetKit({ products, ...kit });
  want.templates = kit.templates?.length ?? 0;
  want.options = kit.bahanOptions?.length ?? 0;
  const onClose = vi.fn();
  render(<Loaded start={start} onSave={onSave as never} onClose={onClose} />, {
    wrapper: createWrapper(),
  });
  await screen.findByRole("heading", { name: "Ongkos" });
  const save = async () => {
    await press(/^Simpan/);
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    return onSave.mock.calls[0]![0];
  };
  return { onSave, onClose, save };
}
const card = (name: string) => within(screen.getByRole("region", { name }));

beforeEach(() => vi.clearAllMocks());

/** Recorded from the form as it was before the new layout. */
const WARNA = [
  { warna: "HITAM", qty: 4 },
  { warna: "MERAH", qty: 5 },
  { warna: "BIRU", qty: "" },
];
const SAVED_BAHAN = [
  {
    bahan_id: "b1",
    bahan_type: "beli",
    nama_bahan: "Oskelin",
    kode_bahan: "OSK-1",
    satuan: "yard",
    harga_satuan: 21500,
    jenis: "motif",
    qty_dipakai: 9,
    satuan_ukur: "meter",
    untuk_n_baju: 3,
    warna_qtys: WARNA,
    qty_per_baju: 3.2808398950131235,
    subtotal: 70538,
  },
  {
    bahan_id: "p1",
    bahan_type: "pinjam",
    nama_bahan: "Wolfis",
    kode_bahan: "",
    satuan: "yard",
    harga_satuan: 15000,
    jenis: "tambahan",
    qty_dipakai: 1.5,
    satuan_ukur: "yard",
    untuk_n_baju: 2,
    warna_qtys: [],
    qty_per_baju: 0.75,
    subtotal: 11250,
  },
];

describe("HPPFormScreen, correcting a saved HPP", () => {
  const tpl = template();
  const kit = {
    templates: [tpl],
    batches: [batch("D-07-OSK"), batch("D-08-OSK", { sizes: [] })],
  };

  it("saves exactly what the old form saved, for the code and the one cut with it", async () => {
    const { save } = await open({ tpl }, kit);
    expect(await save()).toEqual([
      {
        kode_produk: "D-07-OSK",
        bahan_items: SAVED_BAHAN,
        upah_jahit: 30000,
        bordir: 5000,
        biaya_studio: 6667,
        jumlah_baju_studio: 15,
        kancing_qty: 2,
        kancing_extra: [{ label: "Renda", qty: 30, satuan: "cm", harga_per: 50 }],
        catatan: "",
        config_snapshot: CONFIG,
        total_hpp: 151255,
      },
      {
        kode_produk: "D-08-OSK",
        bahan_items: SAVED_BAHAN,
        upah_jahit: 35000,
        bordir: 0,
        biaya_studio: 0,
        jumlah_baju_studio: 1,
        kancing_qty: 4,
        kancing_extra: [],
        catatan: "",
        config_snapshot: CONFIG,
        total_hpp: 144088,
      },
    ]);
  });

  it("shows every total in the bar that stays on screen", async () => {
    await open({ tpl }, kit);
    const bar = screen.getByRole("group", { name: "Ringkasan HPP" });
    expect(bar).toHaveTextContent("D-07-OSK Rp 151.255");
    expect(bar).toHaveTextContent("D-08-OSK Rp 144.088");
    expect(card("D-07-OSK").getByText("Rp 151.255 per baju")).toBeInTheDocument();
  });

  it("uses the costs a code cut together already has", async () => {
    const other = template({
      id: "t2",
      kode_produk: "D-08-OSK",
      upah_jahit: 25000,
      bordir: 0,
      kancing_qty: 3,
      kancing_extra: [],
      jumlah_baju_studio: 20,
    });
    const { save } = await open({ tpl }, { ...kit, templates: [tpl, other] });
    expect((await save())[1]).toMatchObject({
      kode_produk: "D-08-OSK",
      upah_jahit: 25000,
      kancing_qty: 3,
      jumlah_baju_studio: 20,
      biaya_studio: 5000,
    });
  });

  it("leaves a code with only its fabrics recorded alone, until it is added", async () => {
    const seed = seeded("D-08-OSK");
    const { save, onSave } = await open({ tpl }, { ...kit, templates: [tpl, seed] });
    expect(screen.queryByRole("region", { name: "D-08-OSK" })).not.toBeInTheDocument();
    expect((await save()).map((p: { kode_produk: string }) => p.kode_produk)).toEqual(["D-07-OSK"]);
    onSave.mockClear();
    await press("+ D-08-OSK, belum ada HPP");
    expect(screen.queryByRole("button", { name: /belum ada HPP$/ })).not.toBeInTheDocument();
    expect((await save())[1]).toMatchObject({
      kode_produk: "D-08-OSK",
      upah_jahit: 35000,
      kancing_qty: 4,
      jumlah_baju_studio: 1,
      biaya_studio: 0,
    });
  });

  it("an unknown count saved as 1 stays unknown", async () => {
    const early = template({ jumlah_baju_studio: 1, biaya_studio: 0 });
    const { save } = await open({ tpl: early }, { templates: [early] });
    expect(screen.getByLabelText("Biaya studio dibagi berapa baju")).toHaveValue("");
    expect((await save())[0]).toMatchObject({ jumlah_baju_studio: 1, biaya_studio: 0 });
  });

  it("a real count of 1 is kept", async () => {
    const single = template({ jumlah_baju_studio: 1, biaya_studio: 100000 });
    const { save } = await open({ tpl: single }, { templates: [single] });
    expect((await save())[0]).toMatchObject({ jumlah_baju_studio: 1, biaya_studio: 100000 });
  });

  it("can leave out the other code but never the opened one", async () => {
    const { save } = await open({ tpl }, kit);
    expect(screen.queryByRole("button", { name: "Hapus D-07-OSK" })).not.toBeInTheDocument();
    await press("Hapus D-08-OSK");
    const saved = await save();
    expect(saved).toHaveLength(1);
    expect(saved[0].bahan_items[0].warna_qtys).toEqual(WARNA);
    expect(screen.getByRole("button", { name: "Simpan" })).toBeInTheDocument();
  });

  it("offers no copying over a saved HPP", async () => {
    await open(
      { tpl },
      { ...kit, templates: [tpl, template({ id: "t9", kode_produk: "X-1-OSK" })] },
    );
    expect(screen.queryByRole("region", { name: "Samain" })).not.toBeInTheDocument();
  });

  it("saves changed wages, embroidery, buttons, studio and extras", async () => {
    const { save } = await open({ tpl }, { templates: [tpl] });
    await press("Upah jahit 45rb");
    await user.clear(screen.getByLabelText("Bordir"));
    await user.type(screen.getByLabelText("Bordir"), "7250");
    await press("Tambah Kancing");
    await user.type(screen.getByLabelText("Biaya studio dibagi berapa baju"), "20");
    await press("+ Aksesoris lain");
    const extras = within(screen.getByRole("group", { name: "Aksesoris lain" }));
    await user.type(extras.getAllByLabelText("Nama aksesoris")[2]!, "Kancing hias");
    await user.click(extras.getAllByRole("button", { name: "pcs" })[2]!);
    await user.type(extras.getByLabelText("Pemakaian (pcs)"), "3");
    await user.type(extras.getByLabelText("Harga per pcs"), "700");
    expect((await save())[0]).toMatchObject({
      upah_jahit: 45000,
      bordir: 7250,
      kancing_qty: 3,
      jumlah_baju_studio: 20,
      biaya_studio: 5000,
      kancing_extra: [
        { label: "Renda", qty: 30, satuan: "cm", harga_per: 50 },
        { label: "Kancing hias", qty: 3, satuan: "pcs", harga_per: 700 },
      ],
      total_hpp: 70538 + 11250 + 45000 + 7250 + 1500 + 5000 + 1500 + 2100 + 25300,
    });
  });

  it("saves changed fabric prices and usage", async () => {
    const { save } = await open({ tpl }, { templates: [tpl] });
    const wol = card("Wolfis");
    await user.clear(wol.getByLabelText("Harga per yard"));
    await user.type(wol.getByLabelText("Harga per yard"), "16000");
    await user.clear(wol.getByLabelText("Total pemakaian (yard)"));
    await user.type(wol.getByLabelText("Total pemakaian (yard)"), "3");
    const osk = card("Oskelin");
    await user.click(osk.getByRole("button", { name: "yard" }));
    await user.clear(osk.getByLabelText("MERAH"));
    await user.type(osk.getByLabelText("MERAH"), "2");
    const [{ bahan_items }] = await save();
    expect(bahan_items[0]).toMatchObject({
      satuan_ukur: "yard",
      qty_dipakai: 6,
      qty_per_baju: 2,
      subtotal: 43000,
      warna_qtys: [
        { warna: "HITAM", qty: 4 },
        { warna: "MERAH", qty: "2" },
      ],
    });
    expect(bahan_items[1]).toMatchObject({
      harga_satuan: 16000,
      qty_dipakai: 3,
      qty_per_baju: 1.5,
      subtotal: 24000,
    });
  });

  it("falls back to 1 piece and no studio cost when nothing was cut", async () => {
    const { save } = await open({ tpl }, { templates: [tpl] });
    expect((await save())[0]).toMatchObject({ jumlah_baju_studio: 1, biaya_studio: 0 });
  });

  it("keeps the form and says so when saving fails", async () => {
    await open({ tpl }, kit, vi.fn().mockRejectedValue(new Error("x")));
    await press(/^Simpan/);
    expect(await screen.findByRole("alert")).toHaveTextContent(/Gagal menyimpan HPP/);
  });

  it("closes without saving", async () => {
    const { onSave, onClose } = await open({ tpl }, kit);
    await press("Kembali");
    expect(onClose).toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });
});

describe("HPPFormScreen, a new HPP", () => {
  it("starts with the usual costs and saves a fabric typed from zero", async () => {
    const { save } = await open({ kodes: ["D-07-OSK"] }, { bahanOptions: [option()] });
    await press("+ Bahan");
    await user.click(await screen.findByRole("button", { name: /^Katun/ }));
    const katun = card("Katun");
    await user.type(katun.getByLabelText("HITAM"), "3");
    await user.type(katun.getByLabelText("MERAH"), "3");
    await user.type(katun.getByLabelText("Buat berapa baju"), "4");
    expect((await save())[0]).toEqual({
      kode_produk: "D-07-OSK",
      bahan_items: [
        {
          bahan_id: "b9",
          bahan_type: "beli",
          nama_bahan: "Katun",
          kode_bahan: "KTN",
          satuan: "yard",
          harga_satuan: 10000,
          jenis: "motif",
          qty_dipakai: 6,
          satuan_ukur: "yard",
          untuk_n_baju: 4,
          warna_qtys: [
            { warna: "HITAM", qty: "3" },
            { warna: "MERAH", qty: "3" },
          ],
          qty_per_baju: 1.5,
          subtotal: 15000,
        },
      ],
      upah_jahit: 35000,
      bordir: 0,
      biaya_studio: 0,
      jumlah_baju_studio: 1,
      kancing_qty: 4,
      kancing_extra: [],
      catatan: "",
      config_snapshot: CONFIG,
      total_hpp: 15000 + 35000 + 2000 + 25300,
    });
  });

  it("adds another code of the same fabric, found by fabric name", async () => {
    const { save } = await open({ kodes: ["D-07-OSK"] });
    await press("+ Kode yang bahannya sama");
    await user.type(screen.getByPlaceholderText("Cari kode atau bahan"), "sifon");
    expect(screen.queryByRole("button", { name: "Pilih D-08-OSK" })).not.toBeInTheDocument();
    await press("Pilih D-10-SFN");
    expect((await save()).map((p: { kode_produk: string }) => p.kode_produk)).toEqual([
      "D-07-OSK",
      "D-10-SFN",
    ]);
  });
});

it("a code added with an HPP starts from its saved costs", async () => {
  const saved = template({
    kode_produk: "D-10-SFN",
    upah_jahit: 27000,
    bordir: 1500,
    kancing_qty: 6,
    jumlah_baju_studio: 20,
    biaya_studio: 5000,
  });
  const { save } = await open({ kodes: ["D-07-OSK"] }, { templates: [saved] });
  await press("+ Kode yang bahannya sama");
  await press("Pilih D-10-SFN");
  expect((await save())[1]).toMatchObject({
    kode_produk: "D-10-SFN",
    upah_jahit: 27000,
    bordir: 1500,
    kancing_qty: 6,
    kancing_extra: [{ label: "Renda", qty: 30, satuan: "cm", harga_per: 50 }],
    jumlah_baju_studio: 20,
  });
});

describe("HPPFormScreen, Samain", () => {
  const source = template({ updated_at: "2026-12-01" });
  const older = template({ id: "t0", kode_produk: "D-01-OSK", updated_at: "2026-01-01" });
  const chip = /^D-07-OSK, Rp 85\.000/;

  it("copies fabric, usage and costs into the form and saves nothing by itself", async () => {
    const { onSave, save } = await open(
      { kodes: ["D-09-OSK"] },
      { templates: [older, source, template({ id: "t3", kode_produk: "D-05-RYN" })] },
    );
    const offered = within(screen.getByRole("region", { name: "Samain" })).getAllByRole("button");
    expect(offered.map((b) => b.textContent)).toEqual([
      "D-07-OSK, Rp 85.000",
      "D-01-OSK, Rp 85.000",
      "Kode lain",
    ]);
    await press(chip);
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText(/Disalin dari D-07-OSK. Belum kesimpan/)).toBeInTheDocument();
    expect(card("Oskelin").getByText("Harga dari D-07-OSK, cek dulu.")).toBeInTheDocument();
    const [saved] = await save();
    expect(saved).toMatchObject({
      kode_produk: "D-09-OSK",
      upah_jahit: 30000,
      bordir: 5000,
      kancing_qty: 2,
      kancing_extra: [{ label: "Renda", qty: 30, satuan: "cm", harga_per: 50 }],
      jumlah_baju_studio: 1,
      biaya_studio: 0,
      total_hpp: 144588,
    });
    // PUTIH takes the row of the colour this code doesn't have.
    expect(saved.bahan_items).toEqual([
      {
        ...SAVED_BAHAN[0],
        warna_qtys: [
          { warna: "PUTIH", qty: 5 },
          { warna: "HITAM", qty: 4 },
        ],
      },
      SAVED_BAHAN[1],
    ]);
  });

  it("keeps the fabric and price recorded when the code was cut", async () => {
    const own = { ...oskelin, bahan_id: "b2", kode_bahan: "OSK-2", harga_satuan: 23000 };
    const { save } = await open(
      { kodes: ["D-08-OSK"] },
      { templates: [source, seeded("D-08-OSK", [own, { ...wolfis, harga_satuan: 14000 }])] },
    );
    await press(chip);
    expect(screen.queryByText(/cek dulu\.$/, { selector: "span" })).not.toBeInTheDocument();
    const [saved] = await save();
    expect(saved.bahan_items).toEqual([
      expect.objectContaining({
        bahan_id: "b2",
        kode_bahan: "OSK-2",
        harga_satuan: 23000,
        qty_per_baju: SAVED_BAHAN[0]!.qty_per_baju,
        subtotal: 75459,
      }),
      expect.objectContaining({ harga_satuan: 14000, qty_per_baju: 0.75, subtotal: 10500 }),
    ]);
  });

  it("puts a code cut in the same batch first", async () => {
    await open(
      { kodes: ["D-09-OSK"] },
      {
        templates: [source, older],
        batches: [batch("D-09-OSK"), batch("D-01-OSK")],
      },
    );
    const [first] = within(screen.getByRole("region", { name: "Samain" })).getAllByRole("button");
    expect(first).toHaveTextContent("D-01-OSK");
  });

  it("leaves usage empty rather than guess when the colours don't add up", async () => {
    await open({ kodes: ["D-10-SFN"] }, { templates: [source] });
    await press("Kode lain");
    await press("Pilih D-07-OSK");
    const osk = card("Oskelin");
    for (const warna of ["HITAM", "MERAH", "BIRU"]) {
      expect(osk.getByLabelText(warna)).toHaveValue("");
    }
    expect(osk.getByText("Per baju belum diisi")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: chip })).toHaveAttribute("aria-pressed", "true");
  });

  it("offers prices the fabric was bought at, and drops the mark once chosen", async () => {
    const price = (id: string, harga_satuan: number) =>
      option({ id, nama_bahan: "Oskelin", kode_bahan: "OSK-1", harga_satuan });
    const { save } = await open(
      { kodes: ["D-09-OSK"] },
      { templates: [source], bahanOptions: [price("b1", 21500), price("b7", 24000)] },
    );
    await press(chip);
    await user.click(card("Oskelin").getByRole("button", { name: "Rp 24.000" }));
    expect(screen.queryByText("Harga dari D-07-OSK, cek dulu.")).toBeInTheDocument();
    expect(card("Oskelin").queryByText(/cek dulu/)).not.toBeInTheDocument();
    const [saved] = await save();
    expect(saved.bahan_items[0]).toMatchObject({ bahan_id: "b7", harga_satuan: 24000 });
    expect(saved.bahan_items[0]).not.toHaveProperty("priceFrom");
  });

  it("the phone's back closes only the question", async () => {
    const { onClose } = await open({ kodes: ["D-09-OSK"] }, { templates: [source] });
    await press("Upah jahit 45rb");
    await press(chip);
    act(() => window.history.back());
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Upah jahit")).toHaveValue("45.000");
  });

  it("asks before replacing numbers typed by hand", async () => {
    const { save } = await open({ kodes: ["D-09-OSK"] }, { templates: [source] });
    await press("Upah jahit 45rb");
    await press(chip);
    const ask = within(screen.getByRole("dialog", { name: "Samain dengan D-07-OSK?" }));
    await user.click(ask.getByRole("button", { name: "Batal" }));
    expect(screen.getByLabelText("Upah jahit")).toHaveValue("45.000");
    await press(chip);
    await user.click(
      within(screen.getByRole("dialog", { name: "Samain dengan D-07-OSK?" })).getByRole("button", {
        name: "Samain",
      }),
    );
    expect((await save())[0].upah_jahit).toBe(30000);
  });
});

describe("HPPFormScreen, an extra spread for one code", () => {
  /** 120 yard for 60 pieces: 2 yard, Rp 40.000 each. The other costs are Rp 67.300 per piece. */
  const fabric = {
    ...wolfis,
    bahan_type: "beli",
    qty_dipakai: 120,
    untuk_n_baju: 60,
    harga_satuan: 20000,
    qty_per_baju: 2,
    subtotal: 40000,
  };
  const KODES = ["D-07-OSK", "D-08-OSK", "D-09-OSK"];
  const saved = KODES.map((kode_produk, i) =>
    template({
      id: `s${i}`,
      kode_produk,
      bahan_items: [fabric],
      upah_jahit: 35000,
      bordir: 0,
      kancing_qty: 4,
      kancing_extra: [],
      jumlah_baju_studio: 1,
      total_hpp: 102300,
    }),
  );
  const cut = (kode: string) => batch(kode, { sizes: [{ warna: [{ qty: 20 }] }] as never });
  const kit = { templates: saved, batches: KODES.map(cut) };
  const totals = (payloads: { kode_produk: string; total_hpp: number }[]) =>
    Object.fromEntries(payloads.map((p) => [p.kode_produk, p.total_hpp]));
  const dialog = () => within(screen.getByRole("dialog", { name: "Gelar tambahan" }));

  async function addSpread(kode: string, bahan = "Wolfis") {
    await press("+ Gelar tambahan buat satu kode");
    await user.click(dialog().getByRole("button", { name: kode }));
    await user.click(dialog().getByRole("button", { name: bahan }));
  }

  it("adds its fabric to that code only, the other two stay the same", async () => {
    const { save } = await open({ tpl: saved[0]! }, kit);
    await addSpread("D-08-OSK");
    await user.click(dialog().getByRole("button", { name: "Tambah" }));
    const extra = card("Gelar tambahan D-08-OSK, Wolfis");
    expect(extra.getByText("D-08-OSK udah dipotong 20 baju.")).toBeInTheDocument();
    await user.type(extra.getByLabelText("Total pemakaian (yard)"), "20");
    await user.type(extra.getByLabelText("Buat berapa baju D-08-OSK"), "20");
    expect(extra.getByText("Rp 20.000")).toBeInTheDocument();

    const payloads = await save();
    expect(totals(payloads)).toEqual({
      "D-07-OSK": 107300,
      "D-08-OSK": 127300,
      "D-09-OSK": 107300,
    });
    expect(payloads[0].bahan_items).toEqual(payloads[2].bahan_items);
    expect(payloads[0].bahan_items[0]).toMatchObject({ qty_per_baju: 2, subtotal: 40000 });
    expect(payloads[0].bahan_items[0]).not.toHaveProperty("extra_spreads");
    expect(payloads[1].bahan_items).toEqual([
      expect.objectContaining({
        nama_bahan: "Wolfis",
        qty_dipakai: 120,
        untuk_n_baju: 60,
        qty_per_baju: 3,
        subtotal: 60000,
        extra_spreads: [
          expect.objectContaining({ qty_dipakai: 20, untuk_n_baju: 20, subtotal: 20000 }),
        ],
      }),
    ]);
  });

  it("can't be added before a code is picked", async () => {
    await open({ tpl: saved[0]! }, kit);
    await press("+ Gelar tambahan buat satu kode");
    expect(dialog().getByRole("button", { name: "Tambah" })).toBeDisabled();
  });

  it("takes a fabric the shared spread doesn't use", async () => {
    const { save } = await open({ tpl: saved[0]! }, { ...kit, bahanOptions: [option()] });
    await addSpread("D-09-OSK", "Bahan lain");
    await user.click(await screen.findByRole("button", { name: /^Katun/ }));
    expect(dialog().getByRole("button", { name: "Katun (KTN)" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.click(dialog().getByRole("button", { name: "D-09-OSK" }));
    await user.click(dialog().getByRole("button", { name: "Tambah" }));
    const extra = card("Gelar tambahan D-09-OSK, Katun");
    await user.type(extra.getByLabelText("Total pemakaian (yard)"), "10");
    await user.type(extra.getByLabelText("Buat berapa baju D-09-OSK"), "20");
    const payloads = await save();
    expect(payloads.map((p: { bahan_items: unknown[] }) => p.bahan_items.length)).toEqual([
      1, 1, 2,
    ]);
    expect(payloads[2].bahan_items[1]).toMatchObject({
      nama_bahan: "Katun",
      is_extra_spread: true,
      qty_per_baju: 0.5,
      subtotal: 5000,
    });
  });

  it("starts with rows for that code's own colours when the fabric is counted per colour", async () => {
    const tpl = template({ bahan_items: [oskelin] });
    await open({ tpl }, { templates: [tpl], batches: [batch("D-07-OSK"), batch("D-08-OSK")] });
    await addSpread("D-08-OSK", "Oskelin (OSK-1)");
    await user.click(dialog().getByRole("button", { name: "Tambah" }));
    const extra = card("Gelar tambahan D-08-OSK, Oskelin");
    expect(extra.getByLabelText("HITAM")).toHaveValue("");
    expect(extra.getByLabelText("BIRU")).toHaveValue("");
    expect(extra.queryByLabelText("MERAH")).not.toBeInTheDocument();
  });

  const extraSpread = {
    ...fabric,
    qty_dipakai: 20,
    untuk_n_baju: 20,
    qty_per_baju: 1,
    subtotal: 20000,
  };
  const withExtra = {
    ...saved[1]!,
    bahan_items: mergeSpreads([fabric], [extraSpread]),
    total_hpp: 122300,
  };
  const reopened = { ...kit, templates: [saved[0]!, withExtra, saved[2]!] };

  it.each([
    ["another code of the batch", saved[0]!],
    ["the code itself", withExtra],
  ])("survives opening and saving %s", async (_, tpl) => {
    const { save } = await open({ tpl }, reopened);
    expect(card("Gelar tambahan D-08-OSK, Wolfis").getByLabelText(/^Total/)).toHaveValue("20");
    const payloads = await save();
    expect(totals(payloads)).toEqual({
      "D-07-OSK": 107300,
      "D-08-OSK": 127300,
      "D-09-OSK": 107300,
    });
    const own = payloads.find((p: { kode_produk: string }) => p.kode_produk === "D-08-OSK");
    expect(own.bahan_items[0].extra_spreads).toHaveLength(1);
  });

  it("is gone from the cost once removed", async () => {
    const { save } = await open({ tpl: withExtra }, reopened);
    await press("Hapus Gelar tambahan D-08-OSK, Wolfis");
    expect(totals(await save())).toMatchObject({ "D-08-OSK": 107300 });
  });

  it("says that Samain leaves another code's extra spread out", async () => {
    await open({ kodes: ["D-01-OSK"] }, { templates: [withExtra] });
    await press(/^D-08-OSK, Rp/);
    expect(screen.getByText(/Gelar tambahannya nggak ikut disalin/)).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: /^Gelar tambahan/ })).not.toBeInTheDocument();
  });
});
