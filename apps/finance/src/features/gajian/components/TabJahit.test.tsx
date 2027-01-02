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
  fetchProdukList: vi.fn(async () => [
    { kode: "D-02-CRA", variants: [{ size: "Gamis" }], warna: ["HITAM", "NAVY", "SAGE"] },
  ]),
}));
vi.mock("../api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../api")>()),
  ...api,
}));

import { draftFromCard, draftWithCards } from "../jahitDraft";
import { useJahitTeamStore } from "../jahitTeamStore";
import { GajianLockProvider } from "../lock";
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
  useJahitTeamStore.setState({ drafts: {} });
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
  return render(
    <GajianLockProvider status={status}>
      <TabJahit gajianId="g1" karyawanList={team} />
    </GajianLockProvider>,
    { wrapper: createWrapper() },
  );
}
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const tick = (nama: string) => screen.getByRole("checkbox", { name: `Masukkan ${nama}` });

async function payloadFromForm(karyawanId: "k1" | "k2") {
  const view = render(
    <JahitForm
      gajianId="g1"
      initial={null}
      karyawanId={karyawanId}
      start={draftWithCards(null, deposits[karyawanId].map(draftFromCard))}
      karyawanList={team}
      onSave={vi.fn()}
      onClose={vi.fn()}
    />,
    { wrapper: createWrapper() },
  );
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
    const ani = await payloadFromForm("k1");
    const budi = await payloadFromForm("k2");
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
    expect(screen.queryByText("Belum masuk gajian")).not.toBeInTheDocument();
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
    expect(await screen.findByText("Belum masuk gajian")).toBeInTheDocument();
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
    expect(
      await screen.findByText("Ditambah ke Rp 120.000 yang sudah masuk gajian"),
    ).toBeInTheDocument();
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
    expect(await screen.findByText("2 kartu belum ada upahnya, pilih dulu")).toBeInTheDocument();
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
    await screen.findByText(/Belum ada kartu minggu ini/);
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

  it("a final week offers no deposits and its entries are read only", async () => {
    rows = [entry];
    open("final");
    expect(await screen.findByText("1 kartu, 5 pcs")).toBeInTheDocument();
    expect(api.fetchJahitSetoran).not.toHaveBeenCalled();
    expect(screen.queryAllByRole("button")).toEqual([]);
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

describe("TabJahit: another device was faster", () => {
  const entry = (id: string, karyawan_id: string, nama: string, card: { id: string }) => ({
    id,
    karyawan_id,
    karyawan: { nama },
    kartu_items: [{ kode: "D-01-OSK", jumlah: 8, upah: 25000, jahit_card_id: card.id }],
    permak_items: [],
    total_upah: 200000,
  });

  it("leaves out cards that are paid by now, and says it in one line", async () => {
    open();
    await screen.findByText("BUDI");
    rows = [entry("other", "k2", "BUDI", deposits.k2[0])];
    deposits = { ...deposits, k2: [] };
    fireEvent.click(button("Masukkan 2 orang"));
    await waitFor(() => expect(mockToast.success).toHaveBeenCalledWith("1 orang masuk gajian."));
    expect(api.saveJahit.mock.calls.map((c) => c[0].payload.karyawan_id)).toEqual(["k1"]);
    expect(mockToast.warn).toHaveBeenCalledTimes(1);
    expect(mockToast.warn).toHaveBeenCalledWith(
      "1 kartu dilewati karena sudah digaji atau berubah di tempat lain: BUDI.",
    );
    expect(mockToast.error).not.toHaveBeenCalled();
  });

  it("adds the rest to the entry as it is now, not as it was when the page opened", async () => {
    open();
    await screen.findByText("ANI");
    fireEvent.click(tick("BUDI"));
    const [first, second] = deposits.k1;
    rows = [entry("other", "k1", "ANI", first)];
    deposits = { ...deposits, k1: [second] };
    fireEvent.click(button("Masukkan 1 orang"));
    await waitFor(() => expect(api.saveJahit).toHaveBeenCalledTimes(1));
    const [{ payload, editingId }] = api.saveJahit.mock.calls[0];
    expect(editingId).toBe("other");
    expect(payload.kartu_items.map((it) => it.jahit_card_id)).toEqual([first.id, second.id]);
    expect(payload.total_upah).toBe(200000 + 250000);
  });

  it("saves nothing when the check itself fails", async () => {
    open();
    await screen.findByText("BUDI");
    api.fetchJahit.mockRejectedValue(new Error("putus"));
    fireEvent.click(button("Masukkan 2 orang"));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("ANI, BUDI belum masuk gajian. putus"),
    );
    expect(api.saveJahit).not.toHaveBeenCalled();
  });
});

describe("TabJahit: what was picked survives leaving the page", () => {
  const openCard = (nama: string, name: string) => {
    fireEvent.click(button(`Lihat kartu ${nama}`));
    fireEvent.click(button(name));
  };
  async function scanCard(c) {
    api.fetchJahitCardById.mockImplementation(async (id) => (id === c.id ? c : null));
    fireEvent.click(button("Scan kartu"));
    scanText.current = c.id;
    await act(async () => {
      fireEvent.click(button("kamera"));
    });
    fireEvent.click(await screen.findByRole("button", { name: /^Selesai/ }));
  }

  it("keeps wages, scans, removals and ticks per week, and forgets them after saving", async () => {
    const view = open();
    await screen.findByText("BUDI");
    openCard("BUDI", "Ubah D-01-OSK Gamis, HITAM");
    fireEvent.click(button("30.000"));
    fireEvent.click(button("Simpan kartu ini"));
    await scanCard(card("D-09", 3, 20000, { karyawan_id: "k2" }));
    fireEvent.click(button("Lihat kartu ANI"));
    fireEvent.click(screen.getAllByRole("button", { name: "Ubah D-01-OSK Gamis, HITAM" })[0]);
    fireEvent.click(button("Keluarkan dari daftar"));
    fireEvent.click(tick("ANI"));
    view.unmount();

    open();
    expect(await screen.findByText("2 kartu, 11 pcs")).toBeInTheDocument();
    expect(tick("ANI")).toHaveAttribute("aria-checked", "false");
    expect(screen.getByText("1 kartu, 10 pcs")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("1 orangRp 300.000");
    fireEvent.click(button("Masukkan 1 orang"));
    await waitFor(() => expect(api.saveJahit).toHaveBeenCalledTimes(1));
    expect(api.saveJahit.mock.calls[0][0].payload.total_upah).toBe(8 * 30000 + 3 * 20000);
    await waitFor(() => {
      const left = useJahitTeamStore.getState().drafts.g1;
      expect([left?.scanned, left?.edits, left?.ticks]).toEqual([{}, {}, { k1: false }]);
    });
  });

  it("a card that was taken out can be put back", async () => {
    open();
    await screen.findByText("BUDI");
    openCard("BUDI", "Ubah D-01-OSK Gamis, HITAM");
    fireEvent.click(button("Keluarkan dari daftar"));
    expect(screen.queryByText("BUDI")).not.toBeInTheDocument();
    expect(screen.getByText("1 kartu dikeluarkan dari daftar")).toBeInTheDocument();
    fireEvent.click(button("Kembalikan"));
    expect(screen.getByText("BUDI")).toBeInTheDocument();
    expect(screen.queryByText(/dikeluarkan dari daftar/)).not.toBeInTheDocument();
  });

  it("an old draft does not bring back a scanned card that is paid by now", async () => {
    deposits = {};
    const thisWeek = card("D-01", 5, 20000, { karyawan_id: "k1" });
    const otherWeek = card("D-02", 6, 20000, { karyawan_id: "k2" });
    const view = open();
    await screen.findByText(/Belum ada kartu minggu ini/);
    await scanCard(thisWeek);
    await scanCard(otherWeek);
    expect(screen.getByRole("status")).toHaveTextContent("2 orang");
    view.unmount();

    rows = [
      {
        id: "j1",
        karyawan_id: "k1",
        karyawan: { nama: "ANI" },
        kartu_items: [{ kode: "D-01", jumlah: 5, upah: 20000, jahit_card_id: thisWeek.id }],
        permak_items: [],
        total_upah: 100000,
      },
    ];
    api.fetchJahitCardById.mockImplementation(async () => ({ ...otherWeek, status: "done" }));
    open();
    await waitFor(() => expect(useJahitTeamStore.getState().drafts).toEqual({}));
    expect(await screen.findByText("Sudah masuk gajian")).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("a locked week shows no kept scans", async () => {
    deposits = {};
    const view = open();
    await screen.findByText(/Belum ada kartu minggu ini/);
    await scanCard(card("D-01", 5, 20000, { karyawan_id: "k1" }));
    expect(tick("ANI")).toBeInTheDocument();
    view.unmount();
    open("final");
    await screen.findByText("Belum ada entri.");
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("a card without a wage that arrives later is not saved on an older tick", async () => {
    const view = open();
    await screen.findByText("BUDI");
    fireEvent.click(tick("BUDI"));
    fireEvent.click(tick("BUDI"));
    view.unmount();
    deposits = { ...deposits, k2: [...deposits.k2, card("D-02-CRA", 5, null)] };
    open();
    expect(await screen.findByText("1 kartu belum ada upahnya, pilih dulu")).toBeInTheDocument();
    expect(tick("BUDI")).toHaveAttribute("aria-checked", "false");
  });
});

describe("TabJahit: a card without a wage", () => {
  async function openFlagged() {
    deposits = { k1: [card("D-02-CRA", 5, null), card("D-02-CRA", 6, null)] };
    open();
    await screen.findByText("2 kartu belum ada upahnya, pilih dulu");
    fireEvent.click(button("Lihat kartu ANI"));
    fireEvent.click(screen.getAllByRole("button", { name: /^Ubah D-02-CRA/ })[0]);
    return within(screen.getByRole("dialog"));
  }

  it("stays flagged when only the pcs change", async () => {
    const sheet = await openFlagged();
    fireEvent.change(sheet.getByLabelText("Jumlah (pcs)"), { target: { value: "4" } });
    fireEvent.click(sheet.getByRole("button", { name: "Simpan kartu ini" }));
    expect(screen.getByText("2 kartu, 10 pcs")).toBeInTheDocument();
    expect(screen.getByText("2 kartu belum ada upahnya, pilih dulu")).toBeInTheDocument();
    expect(tick("ANI")).toHaveAttribute("aria-checked", "false");
  });

  it("is no longer flagged once the default itself is tapped", async () => {
    const sheet = await openFlagged();
    fireEvent.click(sheet.getByRole("button", { name: "20.000" }));
    fireEvent.click(sheet.getByRole("button", { name: "Simpan kartu ini" }));
    expect(screen.getByText("1 kartu belum ada upahnya, pilih dulu")).toBeInTheDocument();
  });

  it("Enter saves only this card: the wage for all cards is not a submit button", async () => {
    const sheet = await openFlagged();
    fireEvent.click(sheet.getByRole("button", { name: "30.000" }));
    const form = document.querySelector("#kartu-form") as HTMLFormElement;
    const submits = [...form.elements].filter(
      (el) => el instanceof HTMLButtonElement && el.type === "submit",
    );
    expect(submits.map((b) => b.textContent)).toEqual(["Simpan kartu ini"]);
    fireEvent.click(submits[0] as HTMLElement);
    expect(screen.getByText("1 kartu belum ada upahnya, pilih dulu")).toBeInTheDocument();
  });

  it("a typed wage out of range is not given to the other cards", async () => {
    const sheet = await openFlagged();
    fireEvent.click(sheet.getByRole("button", { name: "Lain" }));
    fireEvent.change(sheet.getByLabelText("Upah per pcs lain"), { target: { value: "2" } });
    fireEvent.click(sheet.getByRole("button", { name: /^Pakai upah ini/ }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(sheet.getByText(/Upahnya harus 20.000 sampai 35.000/)).toBeInTheDocument();
    expect(screen.getByText("2 kartu belum ada upahnya, pilih dulu")).toBeInTheDocument();
  });
});

describe("TabJahit: adding cards by hand", () => {
  const sheet = () => within(screen.getAllByRole("dialog").at(-1) as HTMLElement);
  async function typeCards(pcs: Record<string, string>) {
    fireEvent.click(await sheet().findByRole("button", { name: "D-02-CRA" }));
    for (const [color, value] of Object.entries(pcs)) {
      fireEvent.change(sheet().getByLabelText(new RegExp(`^${color}`)), { target: { value } });
    }
    fireEvent.click(sheet().getByRole("button", { name: /^Tambah ke/ }));
  }
  const entry = {
    id: "j1",
    karyawan_id: "k1",
    karyawan: { nama: "ANI" },
    kartu_items: [{ kode: "D-02-CRA", ukuran: "Gamis", warna: "NAVY", jumlah: 5, upah: 23000 }],
    permak_items: [],
    total_upah: 115000,
  };

  it("every sewer in the list has the button, and the cards land right there", async () => {
    open();
    await screen.findByText("BUDI");
    fireEvent.click(button("Tambah kartu BUDI"));
    await typeCards({ HITAM: "4", SAGE: "6" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("3 kartu, 18 pcs")).toBeInTheDocument();
    expect(screen.getByText("Gamis, SAGE, 6 pcs x 23.000")).toBeInTheDocument();
    expect(mockToast.success).toHaveBeenCalledWith("2 kartu, 10 pcs masuk ke daftar BUDI.");
    fireEvent.click(tick("ANI"));
    fireEvent.click(button("Masukkan 1 orang"));
    await waitFor(() => expect(api.saveJahit).toHaveBeenCalledTimes(1));
    const { payload } = api.saveJahit.mock.calls[0][0];
    expect(payload.kartu_items.map((it) => it.jahit_card_id)).toEqual([
      deposits.k2[0].id,
      null,
      null,
    ]);
    expect(payload.total_upah).toBe(8 * 25000 + 10 * 23000);
  });

  it("from the top it asks who, and someone already paid gets no second entry", async () => {
    rows = [entry];
    deposits = {};
    open();
    await screen.findByText("1 kartu, 5 pcs");
    fireEvent.click(button("+ Tambah kartu"));
    fireEvent.click(sheet().getByRole("button", { name: "ANI" }));
    await typeCards({ HITAM: "2" });
    expect(screen.getByText("Ditambah ke Rp 115.000 yang sudah masuk gajian")).toBeInTheDocument();
    fireEvent.click(button("Masukkan 1 orang"));
    await waitFor(() => expect(api.saveJahit).toHaveBeenCalledTimes(1));
    const [{ payload, editingId }] = api.saveJahit.mock.calls[0];
    expect(editingId).toBe("j1");
    expect(payload.kartu_items).toHaveLength(2);
    expect(payload.total_upah).toBe(115000 + 46000);
  });

  it("someone in the payroll already has the button too, and sees what is in", async () => {
    rows = [entry];
    deposits = {};
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Tambah kartu ANI" }));
    fireEvent.click(await sheet().findByRole("button", { name: "D-02-CRA" }));
    expect(sheet().getByText("Sudah ada 5 pcs")).toBeInTheDocument();
  });

  it("typed cards survive leaving the page, and can be changed and taken out", async () => {
    deposits = {};
    const view = open();
    await screen.findByText(/Belum ada kartu minggu ini/);
    fireEvent.click(button("+ Tambah kartu"));
    fireEvent.click(sheet().getByRole("button", { name: "BUDI" }));
    await typeCards({ HITAM: "4", NAVY: "6" });
    view.unmount();
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Lihat kartu BUDI" }));
    fireEvent.click(button("Ubah D-02-CRA Gamis, HITAM"));
    fireEvent.change(sheet().getByLabelText("Jumlah (pcs)"), { target: { value: "3" } });
    fireEvent.click(button("Simpan kartu ini"));
    expect(screen.getByText("2 kartu, 9 pcs")).toBeInTheDocument();
    fireEvent.click(button("Ubah D-02-CRA Gamis, NAVY"));
    fireEvent.click(button("Keluarkan dari daftar"));
    expect(screen.getByText("1 kartu, 3 pcs")).toBeInTheDocument();
    fireEvent.click(button("Masukkan 1 orang"));
    await waitFor(() => expect(api.saveJahit).toHaveBeenCalledTimes(1));
    expect(api.saveJahit.mock.calls[0][0].payload.total_upah).toBe(3 * 23000);
    await waitFor(() => expect(useJahitTeamStore.getState().drafts.g1?.removed ?? []).toEqual([]));
  });

  it("is not paid twice when the answer of a save got lost", async () => {
    deposits = {};
    open();
    await screen.findByText(/Belum ada kartu minggu ini/);
    fireEvent.click(button("+ Tambah kartu"));
    fireEvent.click(sheet().getByRole("button", { name: "BUDI" }));
    await typeCards({ HITAM: "4" });
    api.saveJahit.mockImplementationOnce(async ({ payload }) => {
      rows = [{ id: "j9", ...payload, karyawan: { nama: "BUDI" } }];
      throw new Error("jaringan putus");
    });
    fireEvent.click(button("Masukkan 1 orang"));
    expect(await screen.findByText("Sudah masuk gajian")).toBeInTheDocument();
    await waitFor(() => expect(useJahitTeamStore.getState().drafts).toEqual({}));
    expect(screen.queryByRole("button", { name: /^Masukkan/ })).not.toBeInTheDocument();
    expect(screen.getByText("1 kartu, 4 pcs")).toBeInTheDocument();
  });

  it("opens permak for someone without cards", async () => {
    deposits = {};
    open();
    await screen.findByText(/Belum ada kartu minggu ini/);
    fireEvent.click(button("+ Tambah kartu"));
    fireEvent.click(sheet().getByRole("button", { name: "BUDI" }));
    fireEvent.click(sheet().getByRole("button", { name: /Cuma permak/ }));
    expect(screen.getByRole("dialog", { name: "BUDI" })).toBeInTheDocument();
    expect(screen.getByText("Belum ada kartu.")).toBeInTheDocument();
  });

  it("scanning from a person gives them a card without a sewer, and leaves others' cards alone", async () => {
    deposits = {};
    rows = [entry];
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Tambah kartu ANI" }));
    fireEvent.click(sheet().getByRole("button", { name: "Scan kartu" }));
    const free = card("D-07", 5, 20000);
    const budis = card("D-08", 6, 20000, { karyawan_id: "k2" });
    api.fetchJahitCardById.mockImplementation(async (id) => [free, budis].find((c) => c.id === id));
    for (const c of [free, budis]) {
      scanText.current = c.id;
      await act(async () => {
        fireEvent.click(button("kamera"));
      });
    }
    expect(await screen.findByText("ANI, D-07, 5 pcs")).toBeInTheDocument();
    expect(screen.getByText("BUDI, D-08, 6 pcs")).toBeInTheDocument();
  });
});
