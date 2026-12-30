import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../../test/utils";
import { DEFAULT_HPP_FILTER, useHppTemplateFilterStore } from "../store";
import { api, batch, resetKit, seeded, template } from "./hppTestKit";

const h = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() },
  target: vi.fn(),
  invalidateProducts: vi.fn(),
}));

vi.mock("../api", async () => (await import("./hppTestKit")).api);
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: h.toast }));
vi.mock("@deera/shared/features/products/hooks", async () => {
  const { data } = await import("./hppTestKit");
  return {
    useProducts: () => ({ products: data.products }),
    useInvalidateProducts: () => h.invalidateProducts,
  };
});
vi.mock("../../produksi-record/hooks", async () => {
  const { data } = await import("./hppTestKit");
  return { useBatches: () => ({ batches: data.batches, loading: false }) };
});
vi.mock("@deera/shared/features/search/hooks", () => ({
  useSearchDialog: () => ({ hasHeaderButton: false }),
  useSearchTarget: h.target,
}));
vi.mock("../../../shared/components/ProduksiLayout", () => ({
  default: ({ headerAction, children }: { headerAction: unknown; children: unknown }) => (
    <div>
      {headerAction as never}
      {children as never}
    </div>
  ),
}));
vi.mock("./HPPShareCard", () => ({ default: () => <div>Kartu HPP</div> }));

import ProduksiHPPPage from "./ProduksiHPPPage";

const user = userEvent.setup();
const press = async (name: string | RegExp) =>
  user.click(await screen.findByRole("button", { name }));
const tab = (name: RegExp) => user.click(screen.getByRole("tab", { name }));
const menu = async (kode: string, item: string) => {
  await press(`Aksi lain untuk ${kode}`);
  await user.click(screen.getByRole("menuitem", { name: item }));
};

const done = template();
const cheap = template({ id: "t2", kode_produk: "D-02-SFN", total_hpp: 60000 });
const products = [
  { kode: "D-09-RYN", bahan: "Rayon" },
  { kode: "D-08-OSK", bahan: "Oskelin", warna: ["HITAM", "MERAH"] },
  { kode: "D-07-OSK", bahan: "Oskelin", warna: ["HITAM", "MERAH"] },
  { kode: "D-02-SFN", bahan: "Sifon" },
];

async function open(o: Parameters<typeof resetKit>[0] = {}) {
  resetKit({
    products,
    templates: [done, cheap, seeded("D-08-OSK")],
    batches: [batch("D-07-OSK", { batch_no: "PROD-0" }), batch("D-08-OSK")],
    ...o,
  });
  render(<ProduksiHPPPage />, { wrapper: createWrapper() });
  await waitFor(() => expect(screen.queryByText("Memuat...")).not.toBeInTheDocument());
}
const goTo = (target: object) =>
  act(async () => h.target.mock.calls.findLast((c) => c[2] === true)![1](target));

beforeEach(() => {
  vi.clearAllMocks();
  useHppTemplateFilterStore.getState().resetAll();
});

it("the phone's back closes the delete question and stays on the list", async () => {
  await open();
  await tab(/^Semua HPP/);
  await menu("D-07-OSK", "Hapus");
  expect(screen.getByRole("dialog", { name: "Hapus HPP?" })).toBeInTheDocument();
  act(() => window.history.back());
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(screen.getByRole("tab", { name: "Semua HPP" })).toHaveAttribute("aria-selected", "true");
  expect(api.deleteHppTemplate).not.toHaveBeenCalled();
});

describe("ProduksiHPPPage, without HPP", () => {
  it("opens on every HPP, with that tab first and the missing ones counted", async () => {
    await open();
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual([
      "Semua HPP",
      "Belum ada HPP1",
      "Kalkulator",
      "Harga dasar",
    ]);
    expect(screen.getByRole("tab", { name: "Semua HPP" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("D-07-OSK")).toBeInTheDocument();
  });

  it("lists cut codes that have no HPP, also when only their fabrics are known", async () => {
    await open();
    await tab(/^Belum ada HPP/);
    expect(screen.getByRole("tab", { name: /^Belum ada HPP/ })).toHaveTextContent("1");
    expect(screen.getByText("D-08-OSK")).toBeInTheDocument();
    expect(screen.getByText("Dipotong 15 pcs, 12 Des")).toBeInTheDocument();
    expect(screen.queryByText("D-07-OSK")).not.toBeInTheDocument();
    await user.click(screen.getByText("Belum dipotong"));
    expect(screen.getByRole("button", { name: "Isi HPP D-09-RYN" })).toBeInTheDocument();
  });

  it("fills a code, saves it and tells the products to refresh", async () => {
    await open();
    await tab(/^Belum ada HPP/);
    await press("Isi HPP D-08-OSK");
    const form = within(screen.getByRole("region", { name: "Isi HPP D-08-OSK" }));
    expect(form.getByLabelText("Upah jahit")).toHaveValue("35.000");
    await user.click(form.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(api.saveHppTemplates).toHaveBeenCalled());
    expect(api.saveHppTemplates.mock.calls[0]![0]).toHaveLength(1);
    expect(api.saveHppTemplates.mock.calls[0]![0][0]).toMatchObject({
      kode_produk: "D-08-OSK",
      upah_jahit: 35000,
      jumlah_baju_studio: 15,
    });
    expect(h.invalidateProducts).toHaveBeenCalled();
    expect(h.toast.success).toHaveBeenCalledWith("HPP D-08-OSK kesimpan.");
    expect(screen.queryByRole("region", { name: "Isi HPP D-08-OSK" })).not.toBeInTheDocument();
  });

  it("opens the form for the code another page asks for", async () => {
    await open();
    await goTo({ page: "/produksi/hpp", tab: "belum", open: "D-08-OSK" });
    expect(screen.getByRole("region", { name: "Isi HPP D-08-OSK" })).toBeInTheDocument();
  });

  it("picks a code from + HPP, and opens the saved one if it has an HPP already", async () => {
    await open();
    await press("+ HPP");
    await press("Pilih D-09-RYN");
    expect(screen.getByRole("region", { name: "Isi HPP D-09-RYN" })).toBeInTheDocument();
    await press("Kembali");
    await press("+ HPP");
    expect(screen.getAllByText("Udah ada HPP")).toHaveLength(2);
    await press("Pilih D-07-OSK");
    expect(screen.getByRole("region", { name: "HPP D-07-OSK" })).toBeInTheDocument();
  });
});

describe("ProduksiHPPPage, all HPP", () => {
  it("lists codes with their cost and finds them by fabric", async () => {
    await open();
    await tab(/^Semua HPP/);
    expect(screen.getByText("Rp 85.000")).toBeInTheDocument();
    expect(screen.getByText("Belum diisi")).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText("Cari kode atau bahan"), "sifon");
    expect(screen.getByText("D-02-SFN")).toBeInTheDocument();
    expect(screen.queryByText("D-07-OSK")).not.toBeInTheDocument();
    await user.type(screen.getByPlaceholderText("Cari kode atau bahan"), "xx");
    expect(screen.getByText("Nggak ada HPP yang cocok.")).toBeInTheDocument();
  });

  it("sorts and filters, and a chip clears the filter again", async () => {
    await open();
    await tab(/^Semua HPP/);
    await press(/^Filter/);
    await press("HPP tertinggi");
    await user.type(screen.getByLabelText("HPP per baju, dari"), "70000");
    await press("Lihat 1 HPP");
    expect(screen.queryByText("D-02-SFN")).not.toBeInTheDocument();
    expect(useHppTemplateFilterStore.getState().applied).toEqual({
      hppMin: "70000",
      hppMax: "",
      sort: "hpp-tertinggi",
    });
    await press(/HPP Rp 70\.000 sampai berapa pun/);
    expect(screen.getByText("D-02-SFN")).toBeInTheDocument();
    expect(useHppTemplateFilterStore.getState().applied.hppMin).toBe(DEFAULT_HPP_FILTER.hppMin);
  });

  it("shows the details, and opens the form from there", async () => {
    await open();
    await tab(/^Semua HPP/);
    await press("Lihat HPP D-07-OSK");
    const sheet = within(screen.getByRole("dialog", { name: "D-07-OSK" }));
    expect(sheet.getByText("Rp 85.000")).toBeInTheDocument();
    expect(sheet.getByText("Oskelin")).toBeInTheDocument();
    await user.click(sheet.getByRole("button", { name: "Ubah" }));
    expect(screen.queryByRole("dialog", { name: "D-07-OSK" })).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "HPP D-07-OSK" })).toBeInTheDocument();
  });

  it("shares from the menu", async () => {
    await open();
    await tab(/^Semua HPP/);
    await menu("D-07-OSK", "Bagikan");
    expect(screen.getByRole("dialog", { name: "Bagikan HPP" })).toBeInTheDocument();
    expect(screen.getByText("Kartu HPP")).toBeInTheDocument();
  });

  it("deletes only after a yes", async () => {
    await open();
    await tab(/^Semua HPP/);
    await menu("D-02-SFN", "Hapus");
    expect(api.deleteHppTemplate).not.toHaveBeenCalled();
    const ask = within(screen.getByRole("dialog", { name: "Hapus HPP?" }));
    await user.click(ask.getByRole("button", { name: "Hapus" }));
    await waitFor(() => expect(api.deleteHppTemplate).toHaveBeenCalled());
    expect(api.deleteHppTemplate.mock.calls[0]![0]).toEqual(cheap);
    expect(h.toast.success).toHaveBeenCalledWith("HPP D-02-SFN kehapus.");
  });

  it("says so when deleting fails", async () => {
    await open();
    api.deleteHppTemplate.mockRejectedValue(new Error("x"));
    await tab(/^Semua HPP/);
    await menu("D-02-SFN", "Hapus");
    const ask = within(screen.getByRole("dialog", { name: "Hapus HPP?" }));
    await user.click(ask.getByRole("button", { name: "Hapus" }));
    await waitFor(() =>
      expect(h.toast.error).toHaveBeenCalledWith(expect.stringMatching(/Gagal menghapus HPP/)),
    );
  });
});

describe("ProduksiHPPPage, links from search", () => {
  it("opens a found HPP in the list, with old filters cleared", async () => {
    await open();
    useHppTemplateFilterStore.getState().patchApplied({ hppMin: "1" });
    await goTo({ page: "/produksi/hpp", tab: "template", q: "D-07-OSK" });
    expect(screen.getByPlaceholderText("Cari kode atau bahan")).toHaveValue("D-07-OSK");
    expect(useHppTemplateFilterStore.getState().applied).toEqual(DEFAULT_HPP_FILTER);
  });

  it("asks for a code when a new HPP is wanted", async () => {
    await open();
    await goTo({ page: "/produksi/hpp", tab: "template", create: true });
    expect(screen.getByRole("dialog", { name: "HPP buat kode apa?" })).toBeInTheDocument();
  });

  it("still opens Kalkulator and Harga dasar", async () => {
    await open();
    await goTo({ page: "/produksi/hpp", tab: "kalkulator" });
    expect(screen.getByLabelText("Harga jual per baju")).toBeInTheDocument();
    await goTo({ page: "/produksi/hpp", tab: "harga-dasar" });
    expect(screen.getByRole("tab", { name: "Harga dasar" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.queryByRole("button", { name: "+ HPP" })).not.toBeInTheDocument();
  });
});
