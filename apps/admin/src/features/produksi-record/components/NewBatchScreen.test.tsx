import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../../test/utils";
import { api, BAHAN_OPTIONS, PRODUCTS, resetApi } from "./batchTestKit";

const h = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), warn: vi.fn() },
  navigate: vi.fn(),
  setTarget: vi.fn(),
  sampels: [] as unknown[],
}));

vi.mock("../api", async () => (await import("./batchTestKit")).api);
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: h.toast }));
vi.mock("@deera/shared/features/products/hooks", () => ({
  useInvalidateProducts: () => vi.fn(),
  useProducts: () => ({ products: PRODUCTS }),
}));
vi.mock("@deera/shared/features/search/hooks", () => ({
  useSearchDialog: () => ({ hasHeaderButton: false, setTarget: h.setTarget }),
}));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => h.navigate }));
vi.mock("../../produksi-hpp", async () => ({
  useBahanOptions: () => BAHAN_OPTIONS,
  BahanPickerModal: (await import("../../produksi-hpp/components/BahanPickerModal")).default,
}));
vi.mock("../../produksi-sampel/hooks", async () => ({
  ...(await import("../../produksi-sampel/utils")),
  useSampels: () => ({ sampels: h.sampels, loading: false }),
}));

import { fieldPicks } from "@deera/shared/lib/fieldPicks";
import { PartialBatchError } from "../utils";
import NewBatchScreen from "./NewBatchScreen";

const user = userEvent.setup();

function open(props = {}) {
  const onSaved = vi.fn();
  const onClose = vi.fn();
  render(<NewBatchScreen onSaved={onSaved} onClose={onClose} {...props} />, {
    wrapper: createWrapper(),
  });
  return { onSaved, onClose };
}

const field = (name: string | RegExp) => screen.getByLabelText(name);
const press = (name: string | RegExp) => user.click(screen.getByRole("button", { name }));

async function pickBahan(name: string) {
  await user.click(screen.getByRole("button", { name: /Pilih bahan|\+ Bahan lain/ }));
  await user.click(screen.getByText(name));
}

beforeEach(() => {
  vi.clearAllMocks();
  resetApi();
  h.sampels = [];
});

describe("NewBatchScreen, saving", () => {
  it("saves exactly what was typed: sizes per color, totals, wage, cutter and fabric", async () => {
    const { onSaved } = open({ lastWage: 25000 });
    await pickBahan("Wolfis Premium");
    expect(field("Nomor kode 1")).toHaveValue("91");
    expect(field("Huruf bahan 1")).toHaveValue("WLF");
    await press("Midi");
    await press("Gamis");
    await user.type(field("Warna, pisah pakai koma"), "hitam, navy");
    await user.type(field("Jumlah untuk semua"), "20");
    await press("Isi semua");
    await user.clear(field("NAVY Gamis"));
    await user.type(field("NAVY Gamis"), "15");
    await user.click(await screen.findByRole("button", { name: "Pak Udin" }));
    await press("Pakai yang dulu, 25.000");
    await press("Simpan 75 pcs");

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(api.createBatches).toHaveBeenCalledTimes(1);
    const [entries, shared] = api.createBatches.mock.calls[0] as never[] as [never[], object];
    expect(entries).toEqual([
      {
        kode: "D-91-WLF",
        bahan: "Wolfis Premium",
        activeVariants: [
          { size: "Midi", ld: 110, pb: 130, aktif: true },
          { size: "Gamis", ld: 110, pb: 140, aktif: true },
        ],
        warnaList: ["HITAM", "NAVY"],
        sizes: [
          {
            size: "Midi",
            warna: [
              { warna: "HITAM", qty: 20 },
              { warna: "NAVY", qty: 20 },
            ],
          },
          {
            size: "Gamis",
            warna: [
              { warna: "HITAM", qty: 20 },
              { warna: "NAVY", qty: 15 },
            ],
          },
        ],
        totalKain: 75,
        template: null,
        upahJahit: 25000,
      },
    ]);
    expect(shared).toEqual({
      sampelId: null,
      batchNo: expect.stringMatching(/^PROD-\d{8}-\d{3}$/),
      tanggal: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      tukangPotongId: "k1",
      tukangPotongNama: "Pak Udin",
      bahanList: [BAHAN_OPTIONS[0]],
    });
    expect(h.toast.success).toHaveBeenCalled();
    expect(h.toast.warn).not.toHaveBeenCalled();
  });

  it("saves without colors as one row per size", async () => {
    open();
    await user.type(field("Nomor kode 1"), "7");
    await user.type(field("Huruf bahan 1"), "osk");
    await press("Midi");
    await user.type(field("Midi"), "12");
    await press("Simpan 12 pcs");
    await waitFor(() => expect(api.createBatches).toHaveBeenCalled());
    expect(api.createBatches.mock.calls[0]?.[0]).toMatchObject([
      {
        kode: "D-7-OSK",
        bahan: "",
        warnaList: [],
        sizes: [{ size: "Midi", warna: [{ warna: "_", qty: 12 }] }],
        totalKain: 12,
        upahJahit: 0,
      },
    ]);
  });

  it("a size that was switched off is in neither the rows nor the total", async () => {
    open();
    await user.type(field("Nomor kode 1"), "7");
    await user.type(field("Huruf bahan 1"), "OSK");
    await press("Midi");
    await press("Gamis");
    await user.type(field("Jumlah untuk semua"), "10");
    await press("Isi semua");
    await press("Gamis");
    await press("Simpan 10 pcs");
    await waitFor(() => expect(api.createBatches).toHaveBeenCalled());
    expect(api.createBatches.mock.calls[0]?.[0]).toMatchObject([
      { sizes: [{ size: "Midi", warna: [{ warna: "_", qty: 10 }] }], totalKain: 10 },
    ]);
  });

  it("sends the HPP that was found for the code", async () => {
    const template = { total_hpp: 90000, bahan_items: [] };
    api.fetchHppTemplate.mockResolvedValue(template);
    open();
    await user.type(field("Nomor kode 1"), "07");
    await user.type(field("Huruf bahan 1"), "OSK");
    expect(await screen.findByText("HPP Rp 90.000 per baju")).toBeInTheDocument();
    expect(screen.getByText("D-07-OSK udah ada, potongan ini masuk ke kode itu.")).toBeVisible();
    await press("Midi");
    await user.type(field("Midi"), "5");
    await press("Simpan 5 pcs");
    await waitFor(() => expect(api.createBatches).toHaveBeenCalled());
    expect(api.createBatches.mock.calls[0]?.[0]).toMatchObject([{ template }]);
  });

  it("several codes share colors and fabric; a wage changed for one code stays", async () => {
    open();
    await pickBahan("Wolfis Premium");
    await user.type(field(/^Warna/), "hitam{Enter}merah");
    await user.type(field("Upah jahit per potong, boleh nyusul"), "25000");
    await press("+ Kode lain dalam gelaran ini");
    await user.type(field("Nomor kode 2"), "92");
    expect(field("Huruf bahan 2")).toHaveValue("WLF");
    await user.clear(field("Upah jahit D-92-WLF"));
    await user.type(field("Upah jahit D-92-WLF"), "30000");
    await user.clear(field("Upah jahit semua kode"));
    await user.type(field("Upah jahit semua kode"), "26000");
    for (const kode of ["D-91-WLF", "D-92-WLF"]) {
      const card = within(screen.getByRole("region", { name: kode }));
      await user.click(card.getByRole("button", { name: "Midi" }));
      await user.type(card.getByLabelText(`${kode} Jumlah untuk semua`), "4");
      await user.click(card.getByRole("button", { name: "Isi semua" }));
    }
    await press("Simpan 16 pcs");
    await waitFor(() => expect(api.createBatches).toHaveBeenCalled());
    const warna = [
      { warna: "HITAM", qty: 4 },
      { warna: "MERAH", qty: 4 },
    ];
    expect(api.createBatches.mock.calls[0]?.[0]).toMatchObject([
      { kode: "D-91-WLF", upahJahit: 26000, totalKain: 8, sizes: [{ size: "Midi", warna }] },
      { kode: "D-92-WLF", upahJahit: 30000, totalKain: 8, sizes: [{ size: "Midi", warna }] },
    ]);
  });

  it("warns when the sewing cards of a code failed", async () => {
    api.createBatches.mockResolvedValue({ failures: ["D-7-OSK"] });
    open();
    await user.type(field("Nomor kode 1"), "7");
    await user.type(field("Huruf bahan 1"), "OSK");
    await press("Midi");
    await user.type(field("Midi"), "1");
    await press("Simpan 1 pcs");
    await waitFor(() =>
      expect(h.toast.warn).toHaveBeenCalledWith(expect.stringContaining("D-7-OSK")),
    );
  });

  it("keeps the form and says so when saving fails", async () => {
    api.createBatches.mockRejectedValue(new Error("Failed to fetch"));
    const { onSaved } = open();
    await user.type(field("Nomor kode 1"), "7");
    await user.type(field("Huruf bahan 1"), "OSK");
    await press("Midi");
    await user.type(field("Midi"), "1");
    await press("Simpan 1 pcs");
    expect(await screen.findByRole("alert")).toHaveTextContent("Periksa internet");
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("refuses an incomplete code, no size and no quantity", async () => {
    open();
    await press("Simpan");
    expect(screen.getByRole("alert")).toHaveTextContent("kodenya belum lengkap");
    await user.type(field("Nomor kode 1"), "91");
    await press("Simpan");
    expect(screen.getByRole("alert")).toHaveTextContent("kodenya belum lengkap");
    await user.type(field("Huruf bahan 1"), "OSK");
    await press("Simpan");
    expect(screen.getByRole("alert")).toHaveTextContent("pilih ukurannya");
    await press("Midi");
    await press("Simpan");
    expect(screen.getByRole("alert")).toHaveTextContent("isi jumlahnya");
    expect(api.createBatches).not.toHaveBeenCalled();
  });
});

/** Two codes, 4 pieces each, with a wage of their own. */
async function twoCodes() {
  await user.type(field("Huruf bahan 1"), "OSK");
  for (const [i, angka, upah] of [
    [1, "201", "21000"],
    [2, "202", "22000"],
  ] as const) {
    if (i === 2) await press("+ Kode lain dalam gelaran ini");
    await user.type(field(`Nomor kode ${i}`), angka);
    const card = within(screen.getByRole("region", { name: `D-${angka}-OSK` }));
    await user.click(card.getByRole("button", { name: "Midi" }));
    await user.type(card.getByLabelText(/Midi$/), "4");
    if (i === 1) continue;
    for (const [kode, wage] of [
      ["D-201-OSK", "21000"],
      ["D-202-OSK", upah],
    ] as const) {
      await user.clear(field(`Upah jahit ${kode}`));
      await user.type(field(`Upah jahit ${kode}`), wage);
    }
  }
}

describe("NewBatchScreen, several codes", () => {
  it.each([
    ["D-202-OSK", "21.000", { kode: "D-201-OSK", upahJahit: 21000 }],
    ["D-201-OSK", "22.000", { kode: "D-202-OSK", upahJahit: 22000 }],
  ])("after removing %s the wage on screen is the one saved", async (removed, shown, saved) => {
    open();
    await twoCodes();
    await press(`Hapus ${removed}`);
    expect(field("Upah jahit per potong, boleh nyusul")).toHaveValue(shown);
    await press("Simpan 4 pcs");
    await waitFor(() => expect(api.createBatches).toHaveBeenCalled());
    expect(api.createBatches.mock.calls[0]?.[0]).toMatchObject([saved]);
  });

  it("a retry leaves out the codes that are already saved", async () => {
    api.createBatches.mockRejectedValueOnce(
      new PartialBatchError(new Error("Failed to fetch"), 1, { failures: ["D-201-OSK"] }),
    );
    const { onSaved } = open();
    await twoCodes();
    await press("Simpan 8 pcs");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /D-201-OSK udah kesimpan.*Periksa internet/,
    );
    expect(h.toast.warn).toHaveBeenCalledWith(expect.stringContaining("kartu jahit D-201-OSK"));
    expect(onSaved).not.toHaveBeenCalled();
    expect(field("Upah jahit per potong, boleh nyusul")).toHaveValue("22.000");
    await press("Simpan 4 pcs");
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    const [first, second] = api.createBatches.mock.calls as [unknown[], { batchNo: string }][];
    expect(second![0]).toMatchObject([{ kode: "D-202-OSK", upahJahit: 22000, totalKain: 4 }]);
    expect(second![0]).toHaveLength(1);
    expect(second![1].batchNo).toBe(first![1].batchNo);
  });

  it("shows prices that could not be put back", async () => {
    api.createBatches.mockResolvedValue({ failures: [], lostPrices: ["D-7-OSK: Midi Rp 1.000"] });
    open();
    await user.type(field("Nomor kode 1"), "7");
    await user.type(field("Huruf bahan 1"), "OSK");
    await press("Midi");
    await user.type(field("Midi"), "1");
    await press("Simpan 1 pcs");
    await waitFor(() =>
      expect(h.toast.warn).toHaveBeenCalledWith(expect.stringContaining("D-7-OSK: Midi Rp 1.000")),
    );
  });
});

describe("NewBatchScreen, form", () => {
  it("another fabric brings its own letters, until they are typed by hand", async () => {
    open();
    await pickBahan("Wolfis Premium");
    expect(field("Huruf bahan 1")).toHaveValue("WLF");
    await press("Lepas Wolfis Premium");
    await pickBahan("Sifon Napolly");
    expect(field("Huruf bahan 1")).toHaveValue("");
    await pickBahan("Wolfis Premium");
    await press("Lepas Sifon Napolly");
    expect(field("Huruf bahan 1")).toHaveValue("WLF");
    await user.clear(field("Huruf bahan 1"));
    await user.type(field("Huruf bahan 1"), "WP");
    await press("Lepas Wolfis Premium");
    await pickBahan("Sifon Napolly");
    expect(field("Huruf bahan 1")).toHaveValue("WP");
  });

  it("a number may end in a letter, typed on the phone's own keyboard", async () => {
    open();
    const number = field("Nomor kode 1");
    expect(number).not.toHaveAttribute("inputmode");
    await user.type(number, "118 a");
    await user.type(field("Huruf bahan 1"), "RTW");
    expect(number).toHaveValue("118A");
    await press("Midi");
    await user.type(field("Midi"), "2");
    await press("Simpan 2 pcs");
    await waitFor(() => expect(api.createBatches).toHaveBeenCalled());
    expect(api.createBatches.mock.calls[0]?.[0]).toMatchObject([{ kode: "D-118A-RTW" }]);
  });

  it("fabrics: several can be picked, a picked one leaves the list, one can be removed", async () => {
    open();
    await pickBahan("Wolfis Premium");
    await press("+ Bahan lain");
    expect(within(screen.getByRole("dialog")).queryByText("Wolfis Premium")).toBeNull();
    await user.click(within(screen.getByRole("dialog")).getByText("Sifon Napolly"));
    await press("Lepas Wolfis Premium");
    expect(screen.queryByText("Wolfis Premium")).toBeNull();
    expect(screen.getByText("Sifon Napolly")).toBeInTheDocument();
  });

  it("a confirmed color can be removed again", async () => {
    open();
    await press("Midi");
    await user.type(field(/^Warna/), "hitam, merah{Enter}");
    await press("Hapus warna HITAM");
    expect(screen.queryByLabelText("HITAM Midi")).toBeNull();
    expect(field("MERAH Midi")).toBeInTheDocument();
  });

  it("the number is only suggested, never overwritten", async () => {
    open();
    await user.type(field("Nomor kode 1"), "50");
    await pickBahan("Wolfis Premium");
    expect(field("Nomor kode 1")).toHaveValue("50");
  });

  it("back closes the form", async () => {
    const { onClose } = open();
    await press("Kembali");
    expect(onClose).toHaveBeenCalled();
  });
});

describe("NewBatchScreen, from a plan", () => {
  const plan = {
    id: "s1",
    nomor: "SPL-1",
    nama: "Rayon Twill",
    status: "approved",
    foto: ["a.jpg"],
    tanggal: null,
  };

  it("shows the plans that are ready to cut and opens the plan's own cutting form", async () => {
    h.sampels = [plan, { ...plan, id: "s2", nama: "Belum siap", status: "planning" }];
    open();
    expect(screen.queryByRole("button", { name: "Potong Belum siap" })).toBeNull();
    await press("Potong Rayon Twill");
    expect(h.setTarget).toHaveBeenCalledWith({ page: "/produksi/rencana", open: "s1" });
    expect(h.navigate).toHaveBeenCalledWith({ to: "/produksi/rencana" });
  });

  it("a prefilled form keeps the plan's code, sizes and colors and saves its id", async () => {
    open({
      prefill: { sampelId: "s1", kode: "D-07-OSK", sizes: ["Gamis"], warna: ["hitam", "_"] },
    });
    expect(field("Nomor kode 1")).toHaveValue("07");
    expect(field("Huruf bahan 1")).toHaveValue("OSK");
    await user.type(field("HITAM Gamis"), "9");
    await press("Simpan 9 pcs");
    await waitFor(() => expect(api.createBatches).toHaveBeenCalled());
    const [entries, shared] = api.createBatches.mock.calls[0] as [unknown, unknown];
    expect(entries).toMatchObject([{ kode: "D-07-OSK", warnaList: ["HITAM"], totalKain: 9 }]);
    expect(shared).toMatchObject({ sampelId: "s1" });
  });

  it("a new model takes the fabric letters from the plan", () => {
    open({ prefill: { sampelId: "s2", kodeBahan: "rny", sizes: ["Midi"] } });
    expect(field("Nomor kode 1")).toHaveValue("");
    expect(field("Huruf bahan 1")).toHaveValue("RNY");
  });
});

describe("color choices on the keyboard", () => {
  it("adds the color tapped together with the ones typed before it", async () => {
    open();
    const warna = field(/^Warna, pisah/);
    await user.type(warna, "krem, na");
    const offered = fieldPicks(warna) ?? [];
    expect(offered.map((p) => p.label)).toEqual(["NAVY"]);
    act(() => offered[0]?.onPick?.());
    expect(warna).toHaveValue("");
    expect(screen.getByRole("button", { name: "Hapus warna KREM" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hapus warna NAVY" })).toBeInTheDocument();
  });
});
