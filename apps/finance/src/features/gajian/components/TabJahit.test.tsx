import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../../test/utils.jsx";

const mockAskConfirm = vi.hoisted(() => vi.fn());
vi.mock("../../../shared/confirm/hooks", () => ({ useConfirm: () => mockAskConfirm }));
const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn(), warn: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));

const scanText = vi.hoisted(() => ({ current: "" }));
vi.mock("@deera/shared/components/ScanKartuModal", () => ({
  default: ({ onDetect }) => (
    <button type="button" onClick={() => onDetect(scanText.current)}>
      kamera
    </button>
  ),
}));

const api = vi.hoisted(() => ({
  fetchJahit: vi.fn(),
  fetchJahitSetoran: vi.fn(),
  fetchJahitCardById: vi.fn(),
  saveJahit: vi.fn(),
  deleteJahit: vi.fn(),
  fetchUpahJahitByKode: vi.fn(async () => ({})),
  fetchUpahJahitHistoryByKode: vi.fn(async () => ({ "D-02-CRA": 23000 })),
  fetchProdukList: vi.fn(async () => []),
}));
vi.mock("../api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../api")>()),
  ...api,
}));

import JahitForm from "./JahitForm";
import TabJahit from "./TabJahit";

const team = [
  { id: "k1", nama: "ANI", tim: "jahit" },
  { id: "k2", nama: "BUDI", tim: "jahit" },
  { id: "k9", nama: "POTONG", tim: "potong" },
] as never;

let nextId = 0;
function card(kode: string, qty: number, upah: number | null, over = {}) {
  nextId += 1;
  return {
    id: `00000000-0000-4000-8000-${String(nextId).padStart(12, "0")}`,
    kode_produk: kode,
    size: "Gamis",
    warna: "HITAM",
    qty,
    status: "ready_finishing",
    produksi_batch: upah === null ? null : { upah_jahit: upah },
    ...over,
  };
}

let rows;
let deposits;
beforeEach(() => {
  vi.clearAllMocks();
  rows = [];
  deposits = {
    k1: [card("D-01-OSK", 12, 25000), card("D-01-OSK", 10, 25000, { warna: "_" })],
    k2: [card("D-01-OSK", 8, 25000)],
  };
  mockAskConfirm.mockResolvedValue(true);
  api.fetchJahit.mockImplementation(async () => rows);
  api.fetchJahitSetoran.mockImplementation(async (id) => deposits[id] ?? []);
  api.saveJahit.mockImplementation(async ({ payload, editingId }) => {
    const id = editingId ?? `row-${payload.karyawan_id}`;
    rows = [
      ...rows.filter((r) => r.id !== id),
      { id, ...payload, karyawan: { nama: payload.karyawan_id === "k1" ? "ANI" : "BUDI" } },
    ];
    return id;
  });
});

function open(status = "draft") {
  return render(<TabJahit gajianId="g1" karyawanList={team} gajian={{ status } as never} />, {
    wrapper: createWrapper(),
  });
}
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const tick = (nama: string) => screen.getByRole("checkbox", { name: `Masukkan ${nama}` });

async function payloadFromForm(karyawan: string) {
  const view = render(
    <JahitForm gajianId="g1" karyawanList={team} onSave={vi.fn()} onClose={vi.fn()} />,
    { wrapper: createWrapper() },
  );
  fireEvent.click(await screen.findByRole("button", { name: karyawan }));
  await waitFor(() => expect(mockToast.success).toHaveBeenCalled());
  fireEvent.submit(document.querySelector("form") as never);
  await waitFor(() => expect(api.saveJahit).toHaveBeenCalledTimes(1));
  const [args] = api.saveJahit.mock.calls[0];
  view.unmount();
  api.saveJahit.mockClear();
  mockToast.success.mockClear();
  rows = [];
  return args;
}

describe("TabJahit: one list for the whole team", () => {
  it("lists everyone who has deposited, with cards, pcs and pay", async () => {
    open();
    expect(await screen.findByText("ANI")).toBeInTheDocument();
    expect(screen.getByText("2 kartu, 22 pcs")).toBeInTheDocument();
    expect(screen.getByText("1 kartu, 8 pcs")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("2 orangRp 750.000");
    expect(api.fetchJahitSetoran.mock.calls.map((c) => c[0])).toEqual(["k1", "k2"]);
  });

  it("saves one entry per person, exactly what the form saves for the same cards", async () => {
    const ani = await payloadFromForm("ANI");
    const budi = await payloadFromForm("BUDI");
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Masukkan 2 orang" }));
    await waitFor(() => expect(api.saveJahit).toHaveBeenCalledTimes(2));
    expect(api.saveJahit.mock.calls.map((c) => c[0])).toEqual([ani, budi]);
    expect(ani.payload).toEqual({
      gajian_id: "g1",
      karyawan_id: "k1",
      kartu_items: [
        {
          kode: "D-01-OSK",
          ukuran: "Gamis",
          warna: "HITAM",
          jumlah: 12,
          upah: 25000,
          jahit_card_id: deposits.k1[0].id,
        },
        {
          kode: "D-01-OSK",
          ukuran: "Gamis",
          warna: "",
          jumlah: 10,
          upah: 25000,
          jahit_card_id: deposits.k1[1].id,
        },
      ],
      permak_items: [],
      total_upah: 550000,
    });
    await waitFor(() => expect(mockToast.success).toHaveBeenCalledWith("2 orang masuk gajian."));
  });

  it("shows them as paid afterwards, with nothing left to save", async () => {
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Masukkan 2 orang" }));
    expect(await screen.findByText("Sudah masuk gajian")).toBeInTheDocument();
    expect(screen.queryByText("Sudah setor, belum digaji")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Masukkan/ })).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Tim Jahit, 2 orangRp 750.000");
  });

  it("leaves out a person whose tick is off", async () => {
    open();
    await screen.findByText("BUDI");
    fireEvent.click(tick("ANI"));
    expect(screen.getByRole("status")).toHaveTextContent("1 orangRp 200.000");
    fireEvent.click(button("Masukkan 1 orang"));
    await waitFor(() => expect(api.saveJahit).toHaveBeenCalledTimes(1));
    expect(api.saveJahit.mock.calls[0][0].payload.karyawan_id).toBe("k2");
    expect(await screen.findByText("Sudah setor, belum digaji")).toBeInTheDocument();
  });

  it("adds new cards to the entry this week already has, and keeps its permak and extra", async () => {
    const saved = {
      id: "j1",
      karyawan_id: "k2",
      karyawan: { nama: "BUDI" },
      kartu_items: [{ kode: "D-05", jumlah: 4, upah: 20000, jahit_card_id: "old" }],
      permak_items: [{ keterangan: "RESLETING", jumlah: 2, upah: 5000 }],
      total_upah: 80000 + 10000 + 30000,
    };
    rows = [saved];
    open();
    expect(await screen.findByText("Ditambahkan ke gajian yang sudah ada")).toBeInTheDocument();
    fireEvent.click(tick("ANI"));
    fireEvent.click(button("Masukkan 1 orang"));
    await waitFor(() => expect(api.saveJahit).toHaveBeenCalledTimes(1));
    const [{ payload, editingId }] = api.saveJahit.mock.calls[0];
    expect(editingId).toBe("j1");
    expect(payload.kartu_items.map((it) => it.jahit_card_id)).toEqual(["old", deposits.k2[0].id]);
    expect(payload.permak_items).toEqual(saved.permak_items);
    expect(payload.total_upah).toBe(120000 + 8 * 25000);
  });

  it("keeps the person who failed in the list and says the name", async () => {
    api.saveJahit.mockRejectedValueOnce(new Error("jaringan putus"));
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Masukkan 2 orang" }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("ANI belum masuk gajian. jaringan putus"),
    );
    expect(mockToast.success).toHaveBeenCalledWith("1 orang masuk gajian.");
    expect(tick("ANI")).toHaveAttribute("aria-checked", "true");
    expect(screen.queryByRole("checkbox", { name: "Masukkan BUDI" })).not.toBeInTheDocument();
  });

  it("does not save while this week's entries could not be loaded", async () => {
    api.fetchJahit.mockRejectedValue(new Error("putus"));
    open();
    expect(
      await screen.findByText("Entri gajian minggu ini belum bisa dimuat."),
    ).toBeInTheDocument();
    expect(button("Masukkan 2 orang")).toBeDisabled();
  });
});

describe("TabJahit: checking the cards", () => {
  it("opens the cards, changes pcs and wage of one card", async () => {
    open();
    await screen.findByText("BUDI");
    fireEvent.click(button("Lihat kartu BUDI"));
    fireEvent.click(button("Ubah D-01-OSK Gamis, HITAM"));
    const sheet = within(screen.getByRole("dialog"));
    fireEvent.change(sheet.getByLabelText("Jumlah (pcs)"), { target: { value: "7" } });
    fireEvent.click(sheet.getByRole("button", { name: "30.000" }));
    fireEvent.click(sheet.getByRole("button", { name: "Simpan kartu ini" }));
    expect(screen.getByText("Gamis, HITAM, 7 pcs x 30.000")).toBeInTheDocument();
    fireEvent.click(tick("ANI"));
    fireEvent.click(button("Masukkan 1 orang"));
    await waitFor(() => expect(api.saveJahit).toHaveBeenCalled());
    const { payload } = api.saveJahit.mock.calls[0][0];
    expect(payload.kartu_items[0]).toMatchObject({ jumlah: 7, upah: 30000 });
    expect(payload.total_upah).toBe(210000);
  });

  it("a card without a wage in its batch is flagged and not ticked until someone picks one", async () => {
    deposits = { k1: [card("D-02-CRA", 5, null), card("D-02-CRA", 6, null)] };
    open();
    expect(await screen.findByText("2 kartu belum ada upah di batch")).toBeInTheDocument();
    expect(tick("ANI")).toHaveAttribute("aria-checked", "false");
    fireEvent.click(button("Lihat kartu ANI"));
    fireEvent.click(screen.getAllByRole("button", { name: /^Ubah D-02-CRA/ })[0]);
    const sheet = within(screen.getByRole("dialog"));
    fireEvent.click(await sheet.findByRole("button", { name: "23.000" }));
    fireEvent.click(sheet.getByRole("button", { name: "Pakai upah ini ke 2 kartu D-02-CRA" }));
    expect(tick("ANI")).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("status")).toHaveTextContent(
      `1 orangRp ${(11 * 23000).toLocaleString("id-ID")}`,
    );
  });

  it("a card can be left out", async () => {
    open();
    await screen.findByText("ANI");
    fireEvent.click(button("Lihat kartu ANI"));
    fireEvent.click(button("Ubah D-01-OSK Gamis, HITAM"));
    fireEvent.click(button("Keluarkan dari daftar"));
    expect(screen.getByText("1 kartu, 10 pcs")).toBeInTheDocument();
  });

  it("permak and extras open the full form with the cards already in", async () => {
    open();
    await screen.findByText("BUDI");
    fireEvent.click(button("Lihat kartu BUDI"));
    fireEvent.click(button("+ Permak atau tambahan"));
    const form = within(screen.getByRole("dialog"));
    expect(form.getByText("Gamis, HITAM, 8 pcs x 25.000")).toBeInTheDocument();
    fireEvent.click(form.getByText("+ Tambahan Manual"));
    fireEvent.change(form.getByLabelText("Nominal tambahan manual"), {
      target: { value: "15000" },
    });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(api.saveJahit).toHaveBeenCalledTimes(1));
    const [{ payload }] = api.saveJahit.mock.calls[0];
    expect(payload.karyawan_id).toBe("k2");
    expect(payload.kartu_items).toHaveLength(1);
    expect(payload.total_upah).toBe(215000);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.queryByRole("checkbox", { name: "Masukkan BUDI" })).not.toBeInTheDocument();
  });
});

describe("TabJahit: scanning", () => {
  async function scan(id: string) {
    scanText.current = id;
    await act(async () => {
      fireEvent.click(button("kamera"));
    });
  }

  it("puts every card with its own sewer while the camera stays open", async () => {
    deposits = {};
    open();
    await screen.findByText(/Belum ada setoran jahit/);
    fireEvent.click(button("Scan kartu"));
    const a = card("D-01-OSK", 12, 25000, { karyawan_id: "k1" });
    const b = card("D-07-LNH", 5, 20000, { karyawan_id: "k2" });
    api.fetchJahitCardById.mockImplementation(async (id) => [a, b].find((c) => c.id === id));
    await scan(a.id);
    await scan(b.id);
    expect(await screen.findByText("ANI, D-01-OSK, 12 pcs")).toBeInTheDocument();
    expect(screen.getByText("BUDI, D-07-LNH, 5 pcs")).toBeInTheDocument();
    fireEvent.click(button("Selesai, 2 kartu"));
    expect(screen.getByRole("status")).toHaveTextContent("2 orangRp 400.000");
  });

  it("asks for the name when the card has no sewer", async () => {
    deposits = {};
    open();
    fireEvent.click(button("Scan kartu"));
    const c = card("D-01-OSK", 12, 25000);
    api.fetchJahitCardById.mockResolvedValue(c);
    await scan(c.id);
    expect(await screen.findByText("D-01-OSK, 12 pcs, siapa yang jahit?")).toBeInTheDocument();
    fireEvent.click(button("BUDI"));
    expect(await screen.findByText("BUDI, D-01-OSK, 12 pcs")).toBeInTheDocument();
  });

  it("does not count a card twice, listed or already paid", async () => {
    const paid = card("D-05", 4, 20000, { karyawan_id: "k1", status: "done" });
    rows = [
      {
        id: "j1",
        karyawan_id: "k1",
        karyawan: { nama: "ANI" },
        kartu_items: [{ kode: "D-05", jumlah: 4, upah: 20000, jahit_card_id: paid.id }],
        permak_items: [],
        total_upah: 80000,
      },
    ];
    open();
    await screen.findByText("2 kartu, 22 pcs");
    fireEvent.click(button("Scan kartu"));
    const listed = { ...deposits.k1[0], karyawan_id: "k1" };
    api.fetchJahitCardById.mockImplementation(async (id) => (id === paid.id ? paid : listed));
    await scan(listed.id);
    expect(mockToast.warn).toHaveBeenCalledWith("ANI, D-01-OSK, 12 pcs sudah ada di daftar.");
    await scan(paid.id);
    expect(mockToast.warn).toHaveBeenCalledWith("ANI, D-05, 4 pcs sudah masuk gajian ini.");
    expect(screen.getByText("2 kartu, 22 pcs")).toBeInTheDocument();
  });

  it("a code that is not a card, and a card that is gone, only give a message", async () => {
    open();
    fireEvent.click(button("Scan kartu"));
    await scan("halo");
    expect(mockToast.error).toHaveBeenCalledWith("QR tidak dikenali, bukan barcode kartu jahit.");
    api.fetchJahitCardById.mockResolvedValue(null);
    await scan(card("X", 1, null).id);
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Kartu tidak ditemukan."));
  });
});

describe("TabJahit: entries and final weeks", () => {
  const entry = {
    id: "j1",
    karyawan_id: "k1",
    karyawan: { nama: "ANI" },
    kartu_items: [{ kode: "D-05", jumlah: 5, upah: 20000 }],
    permak_items: [],
    total_upah: 100000,
  };

  it("a final week offers no deposits, but its entries stay editable as before", async () => {
    rows = [entry];
    open("final");
    expect(await screen.findByText("1 kartu, 5 pcs")).toBeInTheDocument();
    expect(api.fetchJahitSetoran).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Scan kartu" })).not.toBeInTheDocument();
    fireEvent.click(button("+ Tambah"));
    expect(screen.getByText("Tambah Tim Jahit")).toBeInTheDocument();
  });

  it("Ketik opens the form, and warns when the person is in already", async () => {
    rows = [entry];
    deposits = {};
    open();
    await screen.findByText("1 kartu, 5 pcs");
    fireEvent.click(button("Ketik"));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "ANI" }));
    expect(screen.getByText(/sudah punya entri minggu ini/)).toBeInTheDocument();
  });

  it("deletes an entry after a question", async () => {
    rows = [entry];
    api.deleteJahit.mockResolvedValue(undefined);
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Menu ANI" }));
    fireEvent.click(screen.getByText("Hapus"));
    await waitFor(() => expect(api.deleteJahit).toHaveBeenCalledWith("j1"));
    expect(mockToast.success).toHaveBeenCalledWith("Entri dihapus.");
  });

  it("shows an error when delete fails", async () => {
    rows = [entry];
    api.deleteJahit.mockRejectedValue(new Error("DB error"));
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Menu ANI" }));
    fireEvent.click(screen.getByText("Hapus"));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Entri gaji belum terhapus. DB error"),
    );
  });
});
