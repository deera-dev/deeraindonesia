import { useSearchDialog } from "@deera/shared/features/search/hooks";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../../test/utils";
import type { Sampel } from "../schema";

const h = vi.hoisted(() => ({
  rows: [] as Record<string, unknown>[],
  calls: [] as [string, unknown][],
  cut: vi.fn(),
  upload: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn(), warn: vi.fn(), undo: vi.fn() },
}));

vi.mock("../api", () => {
  const patch = (id: string, next: Record<string, unknown>) => {
    h.rows = h.rows.map((r) => (r.id === id ? { ...r, ...next } : r));
  };
  const log = (name: string, input: unknown) => h.calls.push([name, input]);
  return {
    fetchSampels: async () => h.rows,
    fetchSampelProduksi: async () => null,
    createPlanning: async (
      entry: { nama: string; tanggal: string; repeat?: { id: string; kode: string } },
      _foto: unknown,
      model_foto: string[],
      bahan_items: unknown[],
    ) => {
      log("create", { entry, model_foto, bahan_items });
      const row = {
        id: "new",
        nomor: "SPL-9",
        nama: entry.nama,
        tanggal: entry.tanggal,
        status: "planning",
        model_foto,
        bahan_items,
        is_repeat: !!entry.repeat,
        repeat_dari_kode: entry.repeat?.kode ?? null,
      };
      h.rows = [...h.rows, row];
      return row;
    },
    logWorkOrder: async (p: { sampel: Sampel; sizes: string[] }) => {
      log("wo-log", p.sampel.id);
      patch(p.sampel.id, { wo_sampel_at: "2026-12-28T00:00:00Z" });
    },
    saveWoDraft: async (p: { sampel: Sampel; sizes: string[]; zonaCatatan: unknown }) => {
      log("wo-draft", { sizes: p.sizes, zona: p.zonaCatatan });
      patch(p.sampel.id, { wo_sizes: p.sizes, wo_catatan_zona: p.zonaCatatan });
    },
    approveRepeat: async (p: { id: string }) => {
      log("approve-repeat", p);
      patch(p.id, { status: "approved" });
    },
    markSampelDibuat: async (p: { id: string; foto: string[] }) => {
      log("dibuat", p);
      patch(p.id, { status: "draft", foto: p.foto });
    },
    saveBatchDecisions: async (d: Record<string, { choice: string }>) => {
      log("decide", d);
      const status: Record<string, string> = { approve: "approved", reject: "rejected" };
      for (const [id, v] of Object.entries(d)) patch(id, { status: status[v.choice] ?? v.choice });
    },
    setWoSelesai: async (p: { id: string }) => {
      log("selesai", p);
      patch(p.id, { wo_selesai_at: "2026-12-28T00:00:00Z" });
    },
    mundurStepSampel: async (s: Sampel) => {
      log("mundur", s.id);
      return "planning";
    },
    updatePlanning: async (p: { id: string }) => log("update-planning", p),
    updateSampel: async (p: { id: string }) => log("update-sampel", p),
    togglePinned: async (id: string, pinned: boolean) => {
      log("pin", { id, pinned });
      patch(id, { pinned });
    },
    deleteSampel: async (id: string) => {
      log("delete", id);
      h.rows = h.rows.filter((r) => r.id !== id);
    },
  };
});
vi.mock("../../../shared/components/ProduksiLayout", () => ({
  default: ({ children, headerAction }: any) => (
    <div>
      {headerAction}
      {children}
    </div>
  ),
}));
vi.mock("@deera/shared/lib/cloudinary", () => ({ cldUrl: (u: string) => u ?? "" }));
vi.mock("@deera/shared/lib/mediaUpload", () => ({
  uploadMedia: h.upload,
  friendlyMediaErrorMessage: () => "Fotonya gagal dikirim",
}));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: h.toast }));
vi.mock("@deera/shared/features/auth/hooks", () => ({ useAuth: () => ({ user: null }) }));
vi.mock("@deera/shared/features/products/hooks", () => ({
  useInvalidateProducts: () => vi.fn(),
  useProducts: () => ({
    products: [
      { id: "p1", kode: "D-118-RTW", image: "118.jpg", detail: ["118b.jpg"], bahan: "Katun" },
      { id: "p2", kode: "D-132-RYN", image: "132.jpg", detail: [], bahan: "Rayon" },
    ],
  }),
}));
vi.mock("../../produksi-hpp", () => ({
  useBahanOptions: () => [
    { id: "b1", nama_bahan: "Rayon", kode_bahan: "2B", satuan: "yard" },
    { id: "b2", nama_bahan: "Katun", kode_bahan: null, satuan: "yard" },
  ],
}));
vi.mock("../../produksi-record", async () => ({
  ...(await import("../../produksi-record/utils")),
  fetchHppTemplate: async () => null,
  useCreateBatches: () => h.cut,
  useKaryawanPotong: () => ({ karyawanList: [{ id: "k1", nama: "Asep" }] }),
  useBatches: () => ({
    batches: [
      {
        id: "x",
        kode_produk: "D-118-RTW",
        created_at: "2026-01-01",
        upah_jahit: 25000,
        sizes: [{ size: "Midi", warna: [] }],
      },
    ],
  }),
}));

import { useWoDraftStore } from "../store";
import ProduksiSampelPage from "./ProduksiSampelPage";

const plan = (o: Partial<Sampel>): Record<string, unknown> => ({
  id: "s1",
  nomor: "SPL-1",
  nama: "Rayon merah",
  tanggal: "2026-12-20",
  status: "planning",
  created_at: new Date().toISOString(),
  ...o,
});
const note = { catatan: "kancing depan", crop: null, motif: "polos", aktif: true };
const named = (name: string) => h.calls.filter(([n]) => n === name).map(([, input]) => input);

async function open(...rows: Record<string, unknown>[]) {
  h.rows = rows;
  render(<ProduksiSampelPage />, { wrapper: createWrapper() });
  await screen.findByRole(
    rows.length ? "tablist" : "button",
    rows.length ? {} : { name: /Rencana/ },
  );
  return userEvent.setup();
}

const tab = (name: RegExp) => screen.getByRole("tab", { name });
const tap = (user: ReturnType<typeof userEvent.setup>, name: string | RegExp) =>
  user.click(screen.getByRole("button", { name }));

beforeEach(() => {
  h.rows = [];
  h.calls = [];
  h.cut.mockReset().mockResolvedValue({ failures: [] });
  h.upload.mockReset().mockImplementation(async (f: File) => ({ url: `up/${f.name}` }));
  for (const fn of Object.values(h.toast)) fn.mockReset();
  useWoDraftStore.setState({ drafts: {} });
  URL.createObjectURL = vi.fn(() => "blob:x");
});

describe("the list", () => {
  const opens = () => screen.getAllByRole("button", { name: /^Buka / }).map((b) => b.ariaLabel);

  it("opens on every plan, newest first, without the refused ones", async () => {
    await open(
      plan({ id: "a", nama: "Lama", created_at: "2026-12-01" }),
      plan({ id: "b", nama: "Baru", created_at: "2026-12-20" }),
      plan({ id: "c", nama: "Ditolak", status: "rejected", created_at: "2026-12-25" }),
    );
    expect(screen.getAllByRole("tab")[0]).toHaveTextContent(/^Semua$/);
    expect(tab(/^Semua$/)).toHaveAttribute("aria-selected", "true");
    expect(opens()).toEqual(["Buka Baru", "Buka Lama"]);
  });

  it("holds back only old cut plans, never one that still needs work", async () => {
    const user = await open(
      ...Array.from({ length: 12 }, (_, i) =>
        plan({
          id: `cut${i}`,
          nama: `Potong ${i}`,
          status: "approved",
          wo_selesai_at: `2026-12-${10 + i}`,
        }),
      ),
      plan({ id: "old", nama: "Rencana lama", created_at: "2026-01-01" }),
    );
    expect(opens()).toHaveLength(11);
    expect(opens()).toContain("Buka Rencana lama");
    await tap(user, "Tampilkan semua, 13");
    expect(opens()).toHaveLength(13);
  });

  it("a link to what needs work lands on that tab", async () => {
    const { result } = renderHook(() => useSearchDialog());
    act(() => result.current.setTarget({ page: "/produksi/rencana", tab: "perlu" }));
    await open(plan({}));
    expect(tab(/^Perlu dikerjain/)).toHaveAttribute("aria-selected", "true");
  });
});

describe("repeat plan", () => {
  const source = plan({
    id: "old",
    status: "approved",
    kode_produk: "D-118-RTW",
    wo_selesai_at: "2026-01-02",
    wo_sizes: ["Midi"],
    wo_catatan_zona: { dada: note },
  });

  it("copies photos and notes, never asks colours, sizes or quantity, and needs no fabric", async () => {
    const user = await open(source);
    await user.click(screen.getAllByRole("button", { name: "+ Rencana" })[0]!);
    await tap(user, "Ulang model lama");
    await user.type(screen.getByRole("searchbox", { name: "Cari kode model" }), "118");
    await tap(user, "D-118-RTW");

    expect(screen.getByText("Foto dan catatan 1 bagian ikut disalin.")).toBeInTheDocument();
    expect(screen.getByText("Dulu dipotong Midi.")).toBeInTheDocument();
    expect(screen.queryByText(/^Ukuran/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Warna/)).not.toBeInTheDocument();

    await tap(user, "Simpan rencana");
    await waitFor(() => expect(named("approve-repeat")).toHaveLength(1));
    expect(named("create")).toEqual([
      {
        entry: expect.objectContaining({
          nama: "Ulang D-118-RTW",
          repeat: { id: "p1", kode: "D-118-RTW" },
        }),
        model_foto: ["118.jpg", "118b.jpg"],
        bahan_items: [],
      },
    ]);
    expect(named("wo-draft")).toEqual([{ sizes: [], zona: { dada: note } }]);
    expect(await screen.findByLabelText("Catatan Dada")).toHaveValue("kancing depan");
  });

  it("can make a sample first, in the new fabric", async () => {
    const user = await open(source);
    await user.click(screen.getAllByRole("button", { name: "+ Rencana" })[0]!);
    await tap(user, "Ulang model lama");
    await tap(user, "D-118-RTW");
    await user.type(screen.getByRole("searchbox", { name: "Cari bahan" }), "rayon");
    await tap(user, /Rayon/);
    await tap(user, "Bikin sampel dulu");
    await tap(user, "Simpan rencana");
    await waitFor(() => expect(named("wo-log")).toEqual(["new"]));
    expect(named("approve-repeat")).toEqual([]);
    expect(named("create")[0]).toMatchObject({ bahan_items: [{ nama_bahan: "Rayon" }] });
  });

  it("says what is missing when no model is picked", async () => {
    const user = await open(source);
    await user.click(screen.getAllByRole("button", { name: "+ Rencana" })[0]!);
    await tap(user, "Ulang model lama");
    await tap(user, "Simpan rencana");
    expect(screen.getByRole("status")).toHaveTextContent("Pilih dulu model yang mau diulang.");
    expect(named("create")).toEqual([]);
  });
});

describe("new plan", () => {
  it("saves with one photo and nothing else", async () => {
    const user = await open();
    await user.click(screen.getAllByRole("button", { name: "+ Rencana" })[0]!);
    await tap(user, "Simpan rencana");
    expect(screen.getByRole("status")).toHaveTextContent("Isi foto atau bahannya dulu");
    await user.upload(
      screen.getByLabelText("Tambah foto rencana"),
      new File(["x"], "a.jpg", { type: "image/jpeg" }),
    );
    await waitFor(() => expect(h.upload).toHaveBeenCalled());
    await tap(user, "Simpan rencana");
    await waitFor(() => expect(named("create")).toHaveLength(1));
    expect(named("create")[0]).toMatchObject({ model_foto: ["up/a.jpg"] });
    expect(
      await screen.findByRole("heading", { name: "Mau mulai sampelnya?" }),
    ).toBeInTheDocument();
  });

  it("does not save while a photo has failed", async () => {
    h.upload.mockRejectedValue(new Error("x"));
    const user = await open();
    await user.click(screen.getAllByRole("button", { name: "+ Rencana" })[0]!);
    await user.upload(
      screen.getByLabelText("Tambah foto rencana"),
      new File(["x"], "a.jpg", { type: "image/jpeg" }),
    );
    expect((await screen.findAllByText(/Fotonya gagal dikirim/)).length).toBeGreaterThan(0);
    await tap(user, "Simpan rencana");
    expect(screen.getByRole("status")).toHaveTextContent("Ada foto yang gagal dikirim.");
    expect(named("create")).toEqual([]);
  });
});

describe("moving a plan along", () => {
  it("one button per stage, and starting can be undone", async () => {
    const user = await open(plan({}));
    await user.click(tab(/Rencana/));
    await tap(user, "Mulai sampel");
    await waitFor(() => expect(named("wo-log")).toEqual(["s1"]));
    await waitFor(() => expect(h.toast.undo).toHaveBeenCalled());
    h.toast.undo.mock.calls[0]![1]();
    await waitFor(() => expect(named("mundur")).toEqual(["s1"]));
  });

  it("sample photos lead straight to the decision; accepting clears the sample sizes", async () => {
    const user = await open(
      plan({ wo_sampel_at: "2026-12-21", wo_sizes: ["Midi"], wo_catatan_zona: { dada: note } }),
    );
    await user.click(tab(/Sampel/));
    await tap(user, "Sampel jadi");
    await user.upload(
      screen.getByLabelText("Foto sampel jadi"),
      new File(["x"], "s.jpg", { type: "image/jpeg" }),
    );
    expect(await screen.findByRole("heading", { name: "Gimana sampelnya?" })).toBeInTheDocument();
    await tap(user, "Terima");
    expect(
      await screen.findByRole("heading", { name: "Isi yang mau dipotong" }),
    ).toBeInTheDocument();
    expect(named("wo-draft")).toEqual([{ sizes: [], zona: { dada: note } }]);
    expect(screen.getByRole("button", { name: "Midi" })).toHaveAttribute("aria-pressed", "false");
  });

  it("rejecting needs a reason, then moves to the archive", async () => {
    const user = await open(plan({ status: "draft", foto: ["s.jpg"] }));
    await tap(user, "Nilai");
    await tap(user, "Tolak");
    expect(screen.getByRole("button", { name: "Tolak sampel" })).toBeDisabled();
    await tap(user, "Modelnya kurang");
    await tap(user, "Tolak sampel");
    await waitFor(() =>
      expect(named("decide")).toEqual([{ s1: { choice: "reject", alasan: "Modelnya kurang" } }]),
    );
    await user.click(await screen.findByRole("button", { name: "Menu lainnya" }));
    await user.click(screen.getByText("Lihat yang ditolak"));
    expect(await screen.findByRole("button", { name: "Buka Rayon merah" })).toBeInTheDocument();
  });

  it("a failed save says so and keeps the screen", async () => {
    h.cut.mockRejectedValue(new Error("boom"));
    const user = await open(plan({ status: "approved", nama: "D-133-RYN" }));
    await tap(user, "Potong");
    await tap(user, "Midi");
    await user.type(screen.getByRole("textbox", { name: "Midi" }), "4");
    await tap(user, "Mulai potong 4 pcs");
    await waitFor(() => expect(h.toast.error).toHaveBeenCalled());
    expect(screen.getByRole("textbox", { name: "Midi" })).toHaveValue("4");
    expect(named("selesai")).toEqual([]);
  });
});

describe("cutting", () => {
  it("suggests a new code for a repeat and fills every quantity at once", async () => {
    const user = await open(
      plan({
        status: "approved",
        nama: "D-118-RTW",
        is_repeat: true,
        repeat_dari_kode: "D-118-RTW",
        bahan_items: [{ nama_bahan: "Rayon", kode_bahan: "2B" }],
      }),
    );
    await tap(user, "Potong");
    const number = screen.getByLabelText("Nomor kode");
    expect(number).toHaveValue("133");
    await user.type(number, "b");
    expect(number).toHaveValue("133B");
    await user.type(number, "{Backspace}");
    expect(screen.getByLabelText("Huruf bahan")).toHaveValue("RYN");
    expect(screen.getByText("Model ini dulu dipotong Midi.")).toBeInTheDocument();
    await tap(user, "Mulai potong");
    expect(screen.getByRole("alert")).toHaveTextContent("Pilih ukurannya dulu.");
    expect(h.cut).not.toHaveBeenCalled();

    await tap(user, "Midi");
    await tap(user, "Gamis");
    await user.type(screen.getByLabelText("Warna, pisah pakai koma"), "hitam, navy");
    await user.type(screen.getByLabelText("Jumlah untuk semua"), "20");
    await tap(user, "Isi semua");
    await tap(user, "Asep");
    await tap(user, /Pakai yang dulu/);
    await tap(user, "Mulai potong 80 pcs");
    await waitFor(() => expect(named("selesai")).toHaveLength(1));
    const [entries, shared] = h.cut.mock.calls[0]!;
    expect(entries[0]).toMatchObject({ kode: "D-133-RYN", totalKain: 80, upahJahit: 25000 });
    expect(shared).toMatchObject({ sampelId: "s1", tukangPotongNama: "Asep" });
    expect(h.toast.warn).toHaveBeenCalledWith(expect.stringContaining("HPP D-133-RYN belum ada"));
  });
});

describe("work order", () => {
  it("marks a part on the photo, then saves by itself", async () => {
    const user = await open(plan({ model_foto: ["m.jpg"], bahan_items: [] }));
    await user.click(tab(/Rencana/));
    await tap(user, "Buka Rayon merah");
    await tap(user, "Buka Work Order");
    const photo = screen.getByRole("button", { name: "Ketuk bagian baju di foto" });
    photo.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 400 }) as DOMRect;
    fireEvent.click(photo, { clientX: 150, clientY: 100, detail: 1 });
    await user.click(
      within(screen.getByRole("group", { name: "Bagian apa ini?" })).getByRole("button", {
        name: "Lengan",
      }),
    );
    await tap(user, "Polos");
    await user.type(screen.getByLabelText("Catatan Lengan"), "karet");
    await waitFor(() => expect(named("wo-draft").length).toBeGreaterThan(0), { timeout: 3000 });
    const last = named("wo-draft").at(-1) as { zona: Record<string, any> };
    expect(last.zona.lengan).toMatchObject({ catatan: "karet", motif: "polos" });
    expect(last.zona.lengan.crop).toMatchObject({ url: "m.jpg" });
    expect(await screen.findByText(/^Tersimpan \d/)).toBeInTheDocument();
    expect(named("wo-log")).toEqual([]);

    await tap(user, "Hapus catatan Lengan");
    expect(screen.queryByLabelText("Catatan Lengan")).not.toBeInTheDocument();
    h.toast.undo.mock.calls.at(-1)![1]();
    expect(await screen.findByLabelText("Catatan Lengan")).toHaveValue("karet");
  });
});

describe("other actions", () => {
  it("search, pin, edit and delete", async () => {
    const user = await open(
      plan({ bahan_items: [{ nama_bahan: "Katun" }], model_foto: ["m.jpg"] }),
      plan({ id: "s2", nama: "Jersey hitam" }),
    );
    await user.click(tab(/Rencana/));
    await user.type(screen.getByPlaceholderText("Cari kode, bahan, atau rencana"), "katun");
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Buka Jersey hitam" })).not.toBeInTheDocument(),
    );
    await tap(user, "Buka Rayon merah");
    const menu = "Aksi lain untuk Rayon merah";
    await tap(user, menu);
    await user.click(screen.getByText("Taruh paling atas"));
    await waitFor(() => expect(named("pin")).toEqual([{ id: "s1", pinned: true }]));

    await tap(user, menu);
    await user.click(screen.getByText("Ubah rencana"));
    await tap(user, "Lepas bahan Katun");
    await tap(user, "Simpan perubahan");
    await waitFor(() =>
      expect(named("update-planning")).toEqual([
        expect.objectContaining({ id: "s1", modelFotoUrls: ["m.jpg"], bahanItems: [] }),
      ]),
    );

    await user.click(await screen.findByRole("button", { name: menu }));
    await user.click(screen.getByText("Hapus"));
    await user.click(
      within(await screen.findByRole("dialog", { name: "Hapus rencana?" })).getByRole("button", {
        name: "Hapus",
      }),
    );
    await waitFor(() => expect(named("delete")).toEqual(["s1"]));
  });

  it("opens the plan picked in the search, or a new plan", async () => {
    h.rows = [plan({}), plan({ id: "s2", nama: "Tunik polos" })];
    const { result } = renderHook(() => useSearchDialog());
    act(() => result.current.setTarget({ page: "/produksi/rencana", open: "s2" }));
    render(<ProduksiSampelPage />, { wrapper: createWrapper() });
    expect(await screen.findByRole("heading", { name: "Tunik polos" })).toBeInTheDocument();
    act(() => result.current.setTarget({ page: "/produksi/rencana", create: true }));
    expect(await screen.findByRole("heading", { name: "Rencana baru" })).toBeInTheDocument();
  });

  it("shows four columns on a wide screen", async () => {
    const original = window.matchMedia;
    window.matchMedia = ((q: string) => ({
      matches: true,
      media: q,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
    h.rows = [plan({}), plan({ id: "s2", status: "approved", nama: "Siap" })];
    render(<ProduksiSampelPage />, { wrapper: createWrapper() });
    const siap = await screen.findByRole("region", { name: "Siap potong" });
    expect(within(siap).getByRole("button", { name: "Buka Siap" })).toBeInTheDocument();
    expect(screen.getAllByRole("region")).toHaveLength(4);
    window.matchMedia = original;
  });
});
