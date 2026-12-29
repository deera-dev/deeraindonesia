import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../../test/utils";
import type { BahanItemRow } from "../schema";
import { api, bahanRow, resetApi } from "./bahanTestKit";

const h = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), undo: vi.fn() },
  target: vi.fn(),
}));

vi.mock("../api", async () => (await import("./bahanTestKit")).api);
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: h.toast }));
vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({
    user: { email: "admin@deera.id", user_metadata: { full_name: "Admin" } },
  }),
}));
vi.mock("@deera/shared/features/search/hooks", () => ({
  useSearchDialog: () => ({ hasHeaderButton: false }),
  useSearchTarget: h.target,
}));
vi.mock("@deera/shared/lib/bepUtils", () => ({ localDateStr: () => "2026-04-20" }));
vi.mock("../../../shared/components/ProduksiLayout", () => ({
  default: ({ headerAction, children }: { headerAction: unknown; children: unknown }) => (
    <div>
      {headerAction as never}
      {children as never}
    </div>
  ),
}));
vi.mock("./FotoUpload", () => ({ default: () => null }));
vi.mock("./TagihanShareCard", () => ({ default: () => <div>Kartu tagihan</div> }));
vi.mock("../../../shared/components/PdfModal", () => ({
  default: ({ title, spec }: { title: string; spec: { rows: unknown[] } }) => (
    <div>
      {title}, {spec.rows.length} bahan
    </div>
  ),
}));

import ProduksiBahanPage from "./ProduksiBahanPage";

const user = userEvent.setup();
const press = async (name: string | RegExp) =>
  user.click(await screen.findByRole("button", { name }));
const tab = (name: RegExp) => user.click(screen.getByRole("tab", { name }));
const pick = (name: string) => user.click(screen.getByRole("menuitem", { name }));

const wolfis = bahanRow();
const sifon = bahanRow({
  id: "b2",
  nama_bahan: "Sifon",
  kode_bahan: null,
  status_bayar: "lunas",
  total_harga: 30000,
});
const late = bahanRow({
  id: "b3",
  nama_bahan: "Katun",
  jatuh_tempo: "2026-04-01",
  total_harga: 70000,
});
const loanIn = bahanRow({
  id: "p1",
  nama_bahan: "Rayon",
  arah_pinjam: "masuk",
  nama_pemberi: "Toko A",
  total_harga: 20000,
});
const loanOut = bahanRow({
  id: "p2",
  nama_bahan: "Linen",
  arah_pinjam: "keluar",
  nama_peminjam: "Bu Sri",
});

async function open(pembelian: BahanItemRow[] = [wolfis, sifon, late], pinjam = [loanIn, loanOut]) {
  resetApi({ pembelian, pinjam });
  render(<ProduksiBahanPage />, { wrapper: createWrapper() });
  await waitFor(() => expect(screen.queryByText("Memuat...")).not.toBeInTheDocument());
}

beforeEach(() => vi.clearAllMocks());

describe("ProduksiBahanPage, bills", () => {
  it("opens on what we owe: overdue first, loans that came in included", async () => {
    await open();
    expect(screen.getByRole("tab", { name: /^Tagihan/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Rp 240.000")).toBeInTheDocument();
    expect(screen.getByText("3 tagihan")).toBeInTheDocument();
    const lateGroup = within(screen.getByRole("region", { name: "Lewat jatuh tempo" }));
    expect(lateGroup.getByText("Katun")).toBeInTheDocument();
    const may = within(screen.getByRole("region", { name: "Mei 2026" }));
    expect(may.getByText("Wolfis")).toBeInTheDocument();
    expect(may.getByText("Rayon")).toBeInTheDocument();
    expect(screen.queryByText("Linen")).not.toBeInTheDocument();
  });

  it("pays a bill in one tap and can take it back", async () => {
    await open();
    await press("Lunas Wolfis, Rp 150.000");
    await waitFor(() => expect(h.toast.undo).toHaveBeenCalled());
    expect(api.toggleLunas).toHaveBeenCalledWith("bahan_pembelian", wolfis);
    expect(h.toast.undo.mock.calls[0]![0]).toBe("Wolfis lunas.");
    await act(async () => h.toast.undo.mock.calls[0]![1]());
    expect(api.toggleLunas).toHaveBeenLastCalledWith("bahan_pembelian", {
      ...wolfis,
      status_bayar: "lunas",
    });
    expect(h.toast.success).toHaveBeenCalledWith("Wolfis balik ke belum lunas.");
  });

  it("pays a loan in its own table", async () => {
    await open();
    await press("Lunas Rayon, Rp 20.000");
    await waitFor(() => expect(api.toggleLunas).toHaveBeenCalledWith("bahan_pinjam", loanIn));
  });

  it("says so when paying fails", async () => {
    await open();
    api.toggleLunas.mockRejectedValue(new Error("x"));
    await press("Lunas Wolfis, Rp 150.000");
    await waitFor(() =>
      expect(h.toast.error).toHaveBeenCalledWith(
        expect.stringMatching(/Gagal mengubah status bayar/),
      ),
    );
    expect(h.toast.undo).not.toHaveBeenCalled();
  });

  it("keeps the paid ones folded away, with a way back", async () => {
    await open();
    await user.click(screen.getByText("Udah lunas"));
    await press("Belum Sifon, Rp 30.000");
    await waitFor(() => expect(api.toggleLunas).toHaveBeenCalledWith("bahan_pembelian", sifon));
  });

  it("starts on Pembelian when nothing is owed", async () => {
    await open([sifon], []);
    expect(screen.getByRole("tab", { name: /^Pembelian/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await tab(/^Tagihan/);
    expect(screen.getByText("Semua tagihan bahan udah lunas.")).toBeInTheDocument();
  });

  it("shares the unpaid bills", async () => {
    await open();
    await press("Menu lainnya");
    await pick("Bagikan tagihan");
    expect(screen.getByRole("button", { name: "Mei 2026, Rp 170.000" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Apr 2026, Rp 70.000" })).toBeInTheDocument();
  });
});

describe("ProduksiBahanPage, purchases and loans", () => {
  it("lists every purchase, with search and pay status", async () => {
    await open();
    await tab(/^Pembelian/);
    for (const name of ["Wolfis", "Sifon", "Katun"]) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
    expect(screen.getByText("Belum lunas Rp 220.000")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: /^Lunas/ }));
    expect(screen.queryByText("Wolfis")).not.toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: /^Semua/ }));
    await user.type(screen.getByPlaceholderText("Cari bahan atau kode"), "wolfis");
    expect(screen.getByText("Wolfis")).toBeInTheDocument();
    expect(screen.queryByText("Sifon")).not.toBeInTheDocument();
    await tab(/^Pinjam/);
    expect(screen.getByPlaceholderText("Cari bahan, kode, nama")).toHaveValue("");
    expect(screen.getByText("Pinjam dari Toko A")).toBeInTheDocument();
    expect(screen.getByText("Dipinjam Bu Sri")).toBeInTheDocument();
  });

  it("saves a new purchase with who entered it", async () => {
    await open();
    await press("+ Beli");
    const form = within(await screen.findByRole("region", { name: "Bahan 1" }));
    await user.click(form.getByRole("button", { name: "Sifon" }));
    await user.type(form.getByLabelText("Jumlah (yard)"), "2");
    await press("Simpan");
    await waitFor(() => expect(api.saveBahanItem).toHaveBeenCalled());
    expect(api.saveBahanItem.mock.calls[0]![0]).toEqual({
      table: "bahan_pembelian",
      payload: [
        {
          tanggal: "2026-04-20",
          nama_bahan: "Sifon",
          kode_bahan: null,
          satuan: "yard",
          jumlah: 2,
          harga_satuan: 15000,
          total_harga: 30000,
          jatuh_tempo: "2026-08-20",
          catatan: null,
          foto_url: null,
          status_bayar: "belum",
        },
      ],
      editing: null,
      meta: { created_by: "admin@deera.id", created_by_name: "Admin" },
      activeTab: "pembelian",
    });
    expect(h.toast.success).toHaveBeenCalledWith("Bahan kesimpan.");
    expect(screen.queryByRole("region", { name: "Bahan 1" })).not.toBeInTheDocument();
  });

  it("saves a correction against the opened row", async () => {
    await open();
    await press("Buka Wolfis, Rp 150.000");
    await user.type(screen.getByLabelText("Catatan"), "cek");
    await press("Simpan");
    await waitFor(() =>
      expect(api.saveBahanItem).toHaveBeenCalledWith(
        expect.objectContaining({
          table: "bahan_pembelian",
          editing: wolfis,
          payload: expect.objectContaining({ catatan: "cek", total_harga: 150000 }),
        }),
      ),
    );
  });

  it("marking paid from the form keeps it open, with what was being corrected", async () => {
    await open();
    await press("Buka Wolfis, Rp 150.000");
    await user.type(screen.getByLabelText("Catatan"), "cek");
    const paid = { ...wolfis, status_bayar: "lunas" as const };
    api.fetchBahanItems.mockImplementation(async (table: string) =>
      table === "bahan_pinjam" ? [] : [paid],
    );
    await press("Aksi lain untuk Wolfis");
    await pick("Tandai lunas");
    const form = within(screen.getByRole("region", { name: "Wolfis" }));
    expect(await form.findByText("Lunas")).toBeInTheDocument();
    expect(form.getByLabelText("Catatan")).toHaveValue("cek");
    await press("Aksi lain untuk Wolfis");
    expect(screen.getByRole("menuitem", { name: "Tandai belum lunas" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await user.click(form.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(api.saveBahanItem).toHaveBeenCalled());
    const [sent] = api.saveBahanItem.mock.calls[0]!;
    expect(sent.payload).toMatchObject({ catatan: "cek", total_harga: 150000 });
    expect(sent.payload).not.toHaveProperty("status_bayar");
    expect(sent.editing).toEqual(paid);
  });

  it("deletes only after a yes", async () => {
    await open();
    await press("Buka Wolfis, Rp 150.000");
    await press("Aksi lain untuk Wolfis");
    await pick("Hapus");
    expect(api.deleteBahanItem).not.toHaveBeenCalled();
    const ask = within(screen.getByRole("dialog", { name: "Hapus data bahan?" }));
    await user.click(ask.getByRole("button", { name: "Hapus" }));
    await waitFor(() =>
      expect(api.deleteBahanItem).toHaveBeenCalledWith({
        table: "bahan_pembelian",
        item: wolfis,
        activeTab: "pembelian",
      }),
    );
  });

  it("opens the surat jalan of a lender from the loan's menu", async () => {
    await open();
    await tab(/^Pinjam/);
    await press("Buka Rayon, Rp 20.000");
    await press("Aksi lain untuk Rayon");
    await pick("Surat jalan");
    expect(screen.getByText("Surat Jalan Pinjam Bahan, 1 bahan")).toBeInTheDocument();
  });

  it("looks for duplicates in the open list", async () => {
    await open();
    await tab(/^Pinjam/);
    await press("Menu lainnya");
    await pick("Gabung duplikat");
    expect(api.detectDupes).toHaveBeenCalledWith("bahan_pinjam");
  });
});

describe("ProduksiBahanPage, stock and search", () => {
  it("has nothing to add on Stok", async () => {
    await open();
    await tab(/^Stok/);
    expect(await screen.findByText("Belum ada data bahan.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^\+/ })).not.toBeInTheDocument();
  });

  it("opens the tab, search and form a search result asks for", async () => {
    await open();
    const [page, apply] = h.target.mock.calls.at(-1)!;
    expect(page).toBe("/produksi/bahan");
    act(() => apply({ tab: "pembelian", q: "sifon" }));
    expect(screen.getByPlaceholderText("Cari bahan atau kode")).toHaveValue("sifon");
    expect(screen.queryByText("Wolfis")).not.toBeInTheDocument();
    act(() => apply({ tab: "pinjam", create: true }));
    expect(screen.getByText("Pinjam bahan")).toBeInTheDocument();
  });
});
