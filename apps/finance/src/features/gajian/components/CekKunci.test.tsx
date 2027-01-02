import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../../test/utils.jsx";

const mockAskConfirm = vi.hoisted(() => vi.fn());
vi.mock("../../../shared/confirm/hooks", () => ({ useConfirm: () => mockAskConfirm }));
const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("./ShareModal", () => ({
  default: (props) => (
    <div data-testid="share-modal">
      <pre>{JSON.stringify({ t: props.totalRequest, k: props.kasbonDeds })}</pre>
      <button type="button" onClick={props.onClose}>
        CloseShare
      </button>
    </div>
  ),
}));

const saldo = vi.hoisted(() => ({ value: -320000 }));
vi.mock("../../pettycash/hooks", () => ({
  usePettycashAll: () => ({ saldo: saldo.value, loading: false }),
}));
const kasbonApi = vi.hoisted(() => ({ getKasbonBelumLunasByKaryawanIds: vi.fn() }));
vi.mock("../../kasbon/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../kasbon/api")>()),
  ...kasbonApi,
}));
vi.mock("../../pengaturan/hooks", () => ({
  useFinanceConfig: () => ({ config: { tarif_qc: 500 } }),
}));

const api = vi.hoisted(() => ({
  fetchGajianDetail: vi.fn(),
  fetchGajianTotals: vi.fn(),
  fetchKaryawanIdsInGajian: vi.fn(async () => ["k1", "k2"]),
  fetchPotong: vi.fn(async () => []),
  fetchJahit: vi.fn(async () => [{ id: "j1", karyawan_id: "k1" }]),
  fetchFinishing: vi.fn(async () => null),
  fetchQC: vi.fn(async () => [{ id: "q1", karyawan_id: "k2" }]),
  fetchKreatif: vi.fn(async () => []),
  fetchCmt: vi.fn(async () => []),
  fetchPotongForRincian: vi.fn(async () => []),
  fetchJahitSetoran: vi.fn(async () => []),
  fetchJahitForRincian: vi.fn(),
  fetchQCForRincian: vi.fn(),
  fetchKreatifForRincian: vi.fn(async () => []),
  fetchFinishingForRincian: vi.fn(async () => []),
  saveGajianRequest: vi.fn(),
  finalizeGajian: vi.fn(),
  fetchUnlockPreview: vi.fn(),
  unlockGajian: vi.fn(),
}));
vi.mock("../api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../api")>()),
  ...api,
}));

import { useGajianDetail } from "../hooks";
import { useRingkasanDraftStore } from "../store";
import CekKunci from "./CekKunci";

const TOTALS = {
  gaji: 2000000,
  potong: 0,
  jahit: 1700000,
  finishing: 0,
  qa: 300000,
  kreatif: 0,
  cmt: 0,
};
const draft = {
  id: "g1",
  tanggal_sabtu: "2026-12-26",
  status: "draft",
  pettycash: 0,
  tambahan: [],
  kasbon_deductions: [],
};
const ANI_KASBON = {
  id: "kb1",
  karyawan_id: "k1",
  jumlah: 1000000,
  sisa: 700000,
  cicilan: [{ tanggal: "2026-12-19", jumlah: 150000 }],
  karyawan: { nama: "ANI" },
};
const clipboard = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  useRingkasanDraftStore.setState({ drafts: {} });
  saldo.value = -320000;
  kasbonApi.getKasbonBelumLunasByKaryawanIds.mockResolvedValue([ANI_KASBON]);
  mockAskConfirm.mockResolvedValue(true);
  api.fetchGajianTotals.mockResolvedValue(TOTALS);
  api.fetchJahitForRincian.mockResolvedValue([
    {
      total_upah: 1700000,
      kartu_items: [{ kode: "D-01", jumlah: 68, upah: 25000 }],
      karyawan: { nama: "ANI", tim: "jahit", nama_bank: "BCA", no_rekening: "123 456-7890" },
    },
  ]);
  api.fetchQCForRincian.mockResolvedValue([
    { total_upah: 300000, jumlah_pcs: 600, karyawan: { nama: "RINI", tim: "qc" } },
  ]);
  api.saveGajianRequest.mockResolvedValue(undefined);
  api.finalizeGajian.mockResolvedValue(undefined);
  clipboard.mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: clipboard },
  });
});

function open(gajian: unknown = draft, onOpen = vi.fn()) {
  render(<CekKunci gajianId="g1" gajian={gajian as never} onOpen={onOpen} />, {
    wrapper: createWrapper(),
  });
  return { onOpen };
}
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const total = () => screen.getAllByRole("status").at(-1);
const ready = async () => {
  await screen.findByText("ANI");
  await waitFor(() => expect(button(/Kunci Gajian|Bagikan$/)).toBeEnabled());
};
const pause = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));

describe("CekKunci: tambahan", () => {
  it("has Kas on by default, and the weekly total follows every chip", async () => {
    open();
    await ready();
    expect(button("Kas Rp 320.000")).toHaveAttribute("aria-pressed", "true");
    await waitFor(() => expect(total()).toHaveTextContent("Rp 2.320.000"));
    fireEvent.click(button("Kas Rp 320.000"));
    expect(total()).toHaveTextContent("Rp 2.000.000");
    fireEvent.click(button("Beli Gas Rp 100.000"));
    expect(total()).toHaveTextContent("Rp 2.100.000");
  });

  it("ATK opens its field on a tap; the saved amount stays when nothing is typed, 0 removes it", async () => {
    open({ ...draft, tambahan: [{ label: "Persiapan ATK", jumlah: 45000 }] });
    await ready();
    expect(screen.queryByLabelText("Persiapan ATK")).not.toBeInTheDocument();
    fireEvent.click(button("ATK Rp 45.000"));
    const field = screen.getByLabelText("Persiapan ATK");
    expect(field).toHaveAttribute("placeholder", "45.000");
    await waitFor(() => expect(total()).toHaveTextContent("Rp 2.365.000"));
    fireEvent.change(field, { target: { value: "0" } });
    expect(total()).toHaveTextContent("Rp 2.320.000");
  });

  it("+ Lain adds a row that may also lower the total", async () => {
    open();
    await ready();
    fireEvent.click(button("+ Lain"));
    fireEvent.change(screen.getByLabelText("Keterangan tambahan"), {
      target: { value: "Lakban" },
    });
    fireEvent.change(screen.getByLabelText("Jumlah tambahan"), { target: { value: "-20000" } });
    await waitFor(() => expect(total()).toHaveTextContent("Rp 2.300.000"));
    fireEvent.click(button("Hapus Lakban"));
    expect(total()).toHaveTextContent("Rp 2.320.000");
  });

  it("saves by itself after the last change, with the same fields as before", async () => {
    open();
    await ready();
    expect(screen.getByTestId("status-simpan")).toHaveTextContent("Tersimpan otomatis.");
    fireEvent.click(button("Beli Gas Rp 100.000"));
    fireEvent.click(button("Lunasi"));
    expect(screen.getByTestId("status-simpan")).toHaveTextContent("Menyimpan...");
    await waitFor(() => expect(api.saveGajianRequest).toHaveBeenCalledTimes(1), { timeout: 3000 });
    expect(api.saveGajianRequest).toHaveBeenCalledWith("g1", {
      pettycash: 320000,
      tambahan: [{ label: "Beli Gas", jumlah: 100000 }],
      kasbonDeductions: [{ kasbon_id: "kb1", karyawan_id: "k1", nama: "ANI", jumlah: 700000 }],
      totalRequest: 2000000 + 320000 + 100000 - 700000,
    });
  });

  it("saves nothing when nothing was changed", async () => {
    open();
    await ready();
    await act(() => new Promise((r) => setTimeout(r, 1400)));
    expect(api.saveGajianRequest).not.toHaveBeenCalled();
  });

  it("a failed save keeps the input and offers Coba Lagi", async () => {
    api.saveGajianRequest.mockRejectedValueOnce(new Error("err"));
    open();
    await ready();
    fireEvent.click(button("Beli Gas Rp 100.000"));
    await screen.findByText("Coba Lagi", undefined, { timeout: 3000 });
    await pause(1400);
    expect(api.saveGajianRequest).toHaveBeenCalledTimes(1);
    fireEvent.click(button("Coba Lagi"));
    expect(mockToast.error).toHaveBeenCalledWith("Tambahan belum tersimpan. err");
    await waitFor(() => expect(api.saveGajianRequest).toHaveBeenCalledTimes(2));
  });
});

describe("CekKunci: dibayar ke", () => {
  it("shows everyone with the bank number, and copies it in one tap", async () => {
    open();
    await ready();
    expect(screen.getByText("RINI")).toBeInTheDocument();
    expect(screen.getByText("BCA 123 456-7890")).toBeInTheDocument();
    expect(screen.getByText("Belum ada nomor rekening")).toBeInTheDocument();
    fireEvent.click(button("Salin nomor rekening ANI"));
    await waitFor(() => expect(clipboard).toHaveBeenCalledWith("1234567890"));
    expect(mockToast.success).toHaveBeenCalledWith("Nomor rekening ANI disalin.");
  });

  it("says so when copying is not possible", async () => {
    clipboard.mockRejectedValueOnce(new Error("denied"));
    open();
    await ready();
    fireEvent.click(button("Salin nomor rekening ANI"));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(expect.stringContaining("belum tersalin")),
    );
  });

  it("offers last week's cut first, and the pay changes at once", async () => {
    open();
    await ready();
    const row = within(screen.getByText("ANI").closest("article") as HTMLElement);
    expect(row.getByText("Potong kasbon, sisa Rp 700.000")).toBeInTheDocument();
    const chips = within(row.getByRole("group")).getAllByRole("button");
    expect(chips.map((c) => c.textContent)).toEqual([
      "150 rb",
      "100 rb",
      "200 rb",
      "Lunasi",
      "Lain",
    ]);
    fireEvent.click(row.getByText("150 rb"));
    expect(row.getByText("Rp 1.550.000")).toBeInTheDocument();
    expect(row.getByText("Rp 1.700.000 dipotong kasbon Rp 150.000")).toBeInTheDocument();
    fireEvent.click(row.getByText("150 rb"));
    expect(row.queryByText(/dipotong kasbon/)).not.toBeInTheDocument();
  });

  it("Lain takes any amount up to what is left", async () => {
    open();
    await ready();
    const row = within(screen.getByText("ANI").closest("article") as HTMLElement);
    fireEvent.click(row.getByText("Lain"));
    fireEvent.change(screen.getByLabelText("Potongan kasbon ANI"), { target: { value: "275000" } });
    expect(row.getByText("Rp 1.425.000")).toBeInTheDocument();
  });

  it("keeps the amount without gas and ATK, and says who carries that money", async () => {
    open();
    await ready();
    fireEvent.click(button("+ ATK"));
    fireEvent.change(screen.getByLabelText("Persiapan ATK"), { target: { value: "60000" } });
    const row = within(screen.getByText("RINI").closest("article") as HTMLElement);
    expect(row.getByText("Rp 300.000")).toBeInTheDocument();
    expect(row.getByText(/Belum termasuk Rp 60.000/)).toBeInTheDocument();
  });

  it("opens the card lines of a person", async () => {
    open();
    await ready();
    fireEvent.click(button("Lihat rincian ANI"));
    expect(screen.getByText("68 pcs (D-01) × Rp 25.000")).toBeInTheDocument();
  });

  it("names the teams that are still empty and opens one on a tap", async () => {
    const { onOpen } = open();
    await screen.findByText("Belum diisi:");
    expect(screen.queryByRole("button", { name: "Isi Jahit" })).not.toBeInTheDocument();
    fireEvent.click(button("Isi Potong"));
    expect(onOpen).toHaveBeenCalledWith("Potong");
  });
});

describe("CekKunci: kunci dan bagikan", () => {
  it("locks with exactly the numbers on the screen, and clears the local draft", async () => {
    open();
    await ready();
    fireEvent.click(button("Beli Gas Rp 100.000"));
    fireEvent.click(button("150 rb"));
    fireEvent.click(button("Kunci Gajian"));
    await waitFor(() => expect(api.finalizeGajian).toHaveBeenCalledTimes(1));
    expect(api.finalizeGajian).toHaveBeenCalledWith("g1", {
      totals: TOTALS,
      pettycash: 320000,
      tambahan: [{ label: "Beli Gas", jumlah: 100000 }],
      kasbonDeductions: [{ kasbon_id: "kb1", karyawan_id: "k1", nama: "ANI", jumlah: 150000 }],
      totalRequest: 2000000 + 320000 + 100000 - 150000,
    });
    await waitFor(() => expect(mockToast.success).toHaveBeenCalledWith("Gajian dikunci."));
    expect(useRingkasanDraftStore.getState().drafts).toEqual({});
  });

  it("waits for a save that is on its way before it locks", async () => {
    let finishSave: (() => void) | undefined;
    api.saveGajianRequest.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finishSave = resolve;
      }),
    );
    open();
    await ready();
    fireEvent.click(button("Beli Gas Rp 100.000"));
    await waitFor(() => expect(api.saveGajianRequest).toHaveBeenCalled(), { timeout: 3000 });
    fireEvent.click(button("Kunci Gajian"));
    const busy = await screen.findByText("Memproses...");
    expect(busy.closest("button")).toBeDisabled();
    expect(api.finalizeGajian).not.toHaveBeenCalled();
    await act(async () => finishSave?.());
    await waitFor(() => expect(api.finalizeGajian).toHaveBeenCalledTimes(1));
    expect(api.saveGajianRequest).toHaveBeenCalledTimes(1);
  });

  it("does nothing without a yes, and says it when locking fails", async () => {
    mockAskConfirm.mockResolvedValueOnce(false);
    open();
    await ready();
    fireEvent.click(button("Kunci Gajian"));
    await waitFor(() => expect(mockAskConfirm).toHaveBeenCalled());
    expect(api.finalizeGajian).not.toHaveBeenCalled();
    api.finalizeGajian.mockRejectedValueOnce(new Error("err"));
    fireEvent.click(button("Kunci Gajian"));
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Gajian belum dikunci. err"));
  });

  it("a draft can still be shared", async () => {
    open();
    await ready();
    fireEvent.click(button("Bagikan draf"));
    expect(screen.getByTestId("share-modal")).toBeInTheDocument();
    fireEvent.click(screen.getByText("CloseShare"));
    expect(screen.queryByTestId("share-modal")).toBeNull();
  });

  it("a final week is read only: saved numbers, Bagikan in the bar", async () => {
    open({
      ...draft,
      status: "final",
      total_gaji: 5000000,
      total_request: 4800000,
      kasbon_deductions: [{ kasbon_id: "kb1", karyawan_id: "k1", nama: "ANI", jumlah: 200000 }],
    });
    await ready();
    expect(screen.getByText("Gajian sudah dikunci")).toBeInTheDocument();
    expect(total()).toHaveTextContent("Rp 4.800.000");
    expect(screen.queryByText("Kunci Gajian")).toBeNull();
    expect(screen.queryByText(/Beli Gas/)).toBeNull();
    expect(screen.queryByText(/Potong kasbon, sisa/)).toBeNull();
    expect(screen.getByText("Rp 1.700.000 dipotong kasbon Rp 200.000")).toBeInTheDocument();
    fireEvent.click(button("Bagikan"));
    expect(screen.getByTestId("share-modal")).toHaveTextContent('"t":4800000');
  });

  it("the sums per team open from Hitungan", async () => {
    open();
    await ready();
    expect(screen.queryByText("Tim Jahit")).toBeNull();
    fireEvent.click(screen.getByText("Hitungan"));
    expect(screen.getByText("Total Gaji")).toBeInTheDocument();
    expect(screen.getByText("+ Kas yang terpakai")).toBeInTheDocument();
  });
});

describe("CekKunci: sewers that are not in yet", () => {
  const people = [
    { id: "k1", nama: "ANI", tim: "jahit" },
    { id: "k5", nama: "BUDI", tim: "jahit" },
  ] as never;

  it("names them before the lock and in its question, and leads to their list", async () => {
    api.fetchJahitSetoran.mockImplementation((async (id: string) =>
      id === "k5" ? [{ id: "c1", kode_produk: "D-01", qty: 4 }] : []) as never);
    mockAskConfirm.mockResolvedValue(false);
    const onOpen = vi.fn();
    render(
      <CekKunci gajianId="g1" gajian={draft as never} karyawanList={people} onOpen={onOpen} />,
      { wrapper: createWrapper() },
    );
    expect(
      await screen.findByText("1 penjahit punya kartu yang belum masuk gajian: BUDI"),
    ).toBeInTheDocument();
    fireEvent.click(button("Buka Tim Jahit"));
    expect(onOpen).toHaveBeenCalledWith("Jahit");
    await ready();
    fireEvent.click(button("Kunci Gajian"));
    await waitFor(() => expect(mockAskConfirm).toHaveBeenCalled());
    expect(mockAskConfirm.mock.calls[0][0].message).toContain("Kartu BUDI belum masuk gajian");
    api.fetchJahitSetoran.mockResolvedValue([]);
  });

  it("says nothing for a locked week", async () => {
    api.fetchJahitSetoran.mockClear();
    render(
      <CekKunci
        gajianId="g1"
        gajian={{ ...draft, status: "final" } as never}
        karyawanList={people}
      />,
      { wrapper: createWrapper() },
    );
    await ready();
    expect(api.fetchJahitSetoran).not.toHaveBeenCalled();
    expect(screen.queryByText(/belum masuk gajian/)).not.toBeInTheDocument();
  });
});

describe("CekKunci: unlocking", () => {
  const FINAL = { ...draft, status: "final", total_gaji: 5000000, total_request: 4800000 };
  const PREVIEW = {
    kasbon: [
      { nama: "ANI", jumlah: 200000, sisa: 500000, sisa_baru: 700000 },
      { nama: "BUDI", jumlah: 50000, dihapus: true },
    ],
    kas: { jumlah: 320000 },
    problems: [],
  };
  beforeEach(() => {
    api.fetchUnlockPreview.mockResolvedValue(PREVIEW);
    api.unlockGajian.mockResolvedValue(undefined);
  });
  const openModal = async (gajian: unknown = { ...FINAL, unlock_log: [] }) => {
    open(gajian);
    fireEvent.click(button("Buka kunci"));
    return within(await screen.findByRole("dialog"));
  };

  it("is offered only on a locked week, once the server can do it", () => {
    open({ ...draft, unlock_log: [] });
    expect(screen.queryByRole("button", { name: "Buka kunci" })).toBeNull();
    cleanup();
    expect(screen.queryByText(/belum dipasang di server/)).toBeNull();
    open(FINAL);
    expect(screen.queryByRole("button", { name: "Buka kunci" })).toBeNull();
    expect(screen.getByText(/belum dipasang di server/)).toBeInTheDocument();
    cleanup();
    open({ ...FINAL, unlock_log: [] });
    expect(button("Buka kunci")).toBeInTheDocument();
  });

  it("shows what goes back, and changes nothing until it is confirmed", async () => {
    const modal = await openModal();
    expect(await modal.findByText("Kasbon ANI")).toBeInTheDocument();
    expect(modal.getByText("+ Rp 200.000")).toBeInTheDocument();
    expect(modal.getByText("Sisa Rp 500.000 jadi Rp 700.000")).toBeInTheDocument();
    expect(modal.getByText(/50.000, tapi kasbonnya sudah dihapus/)).toBeInTheDocument();
    expect(modal.getByText("- Rp 320.000")).toBeInTheDocument();
    fireEvent.click(modal.getByRole("button", { name: "Batal" }));
    expect(api.unlockGajian).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("unlocks once, also when pressed twice", async () => {
    let done: () => void = () => {};
    api.unlockGajian.mockImplementation(() => new Promise<void>((r) => (done = r)));
    const modal = await openModal();
    await modal.findByText("Kasbon ANI");
    const confirm = modal.getByRole("button", { name: "Buka kunci" });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => expect(api.unlockGajian).toHaveBeenCalledTimes(1));
    expect(api.unlockGajian.mock.calls[0][0]).toBe("g1");
    await act(async () => done());
    await waitFor(() => expect(mockToast.success).toHaveBeenCalledWith("Kunci gajian dibuka."));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("does not offer to unlock when a kasbon was changed after the lock", async () => {
    api.fetchUnlockPreview.mockResolvedValue({
      ...PREVIEW,
      problems: ["Potongan kasbon ANI tidak cocok lagi."],
    });
    const modal = await openModal();
    expect(await modal.findByText("Potongan kasbon ANI tidak cocok lagi.")).toBeInTheDocument();
    expect(modal.queryByRole("button", { name: "Buka kunci" })).toBeNull();
  });

  it("says why it could not unlock and checks again", async () => {
    api.unlockGajian.mockRejectedValue(new Error("Gajian ini sudah tidak dikunci."));
    const modal = await openModal();
    await modal.findByText("Kasbon ANI");
    fireEvent.click(modal.getByRole("button", { name: "Buka kunci" }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gajian ini sudah tidak dikunci."),
      ),
    );
    await waitFor(() => expect(api.fetchUnlockPreview).toHaveBeenCalledTimes(2));
  });

  it("lets the user try again when the check fails", async () => {
    api.fetchUnlockPreview.mockRejectedValueOnce(new Error("koneksi putus"));
    const modal = await openModal();
    fireEvent.click(await modal.findByRole("button", { name: "Coba lagi" }));
    expect(await modal.findByText("Kasbon ANI")).toBeInTheDocument();
  });

  it("says who unlocked it last", () => {
    open({
      ...draft,
      unlock_log: [
        { at: "2026-12-30T03:00:00Z", by: "Dika" },
        { at: "2026-12-30T05:00:00Z", by: "Denny" },
      ],
    });
    expect(screen.getByText(/Kunci terakhir dibuka 30 Des 2026.*oleh Denny/)).toBeInTheDocument();
  });

  it("drops typing left on this phone from before the lock", async () => {
    useRingkasanDraftStore.setState({ drafts: { g1: { atkInput: "5000" } } });
    open({ ...FINAL, unlock_log: [] });
    await waitFor(() => expect(useRingkasanDraftStore.getState().drafts.g1).toBeUndefined());
  });
});

describe("CekKunci: with the week on the server", () => {
  let server;
  let finishLoad: (() => void) | null;

  function Page() {
    const { gajian } = useGajianDetail("g1");
    return gajian ? <CekKunci gajianId="g1" gajian={gajian} /> : null;
  }
  beforeEach(() => {
    server = { ...draft };
    finishLoad = null;
    api.fetchGajianDetail.mockImplementation(async () => ({ ...server }));
    api.saveGajianRequest.mockImplementation(async (_id, p) => {
      server = { ...server, tambahan: p.tambahan, kasbon_deductions: p.kasbonDeductions };
    });
    kasbonApi.getKasbonBelumLunasByKaryawanIds.mockResolvedValue([
      ANI_KASBON,
      { ...ANI_KASBON, id: "kb2", karyawan_id: "k2", karyawan: { nama: "RINI" }, cicilan: [] },
    ]);
  });
  const row = (nama: string) => within(screen.getByText(nama).closest("article") as HTMLElement);
  const openPage = async () => {
    render(<Page />, { wrapper: createWrapper() });
    await ready();
  };
  const saves = (n: number) =>
    waitFor(() => expect(api.saveGajianRequest).toHaveBeenCalledTimes(n), { timeout: 3000 });
  const lastDeductions = () =>
    api.saveGajianRequest.mock.calls.at(-1)?.[1].kasbonDeductions.map((d) => [d.nama, d.jumlah]);

  it("a second kasbon cut made before the week has loaded again keeps the first", async () => {
    await openPage();
    api.fetchGajianDetail.mockImplementation(
      () =>
        new Promise((done) => {
          finishLoad = () => done({ ...server });
        }),
    );
    fireEvent.click(row("ANI").getByText("100 rb"));
    await saves(1);
    await waitFor(() => expect(finishLoad).not.toBeNull());
    expect(row("ANI").getByText("100 rb")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(row("RINI").getByText("200 rb"));
    await act(async () => finishLoad?.());
    await saves(2);
    expect(lastDeductions()).toEqual([
      ["ANI", 100000],
      ["RINI", 200000],
    ]);
  });

  it("clears the local draft once the week holds the saved numbers", async () => {
    await openPage();
    fireEvent.click(row("ANI").getByText("100 rb"));
    await saves(1);
    await waitFor(() => expect(useRingkasanDraftStore.getState().drafts).toEqual({}));
    expect(row("ANI").getByText("100 rb")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("status-simpan")).toHaveTextContent("Tersimpan otomatis.");
    await pause(1400);
    expect(api.saveGajianRequest).toHaveBeenCalledTimes(1);
  });

  it("keeps the draft when the week could not be loaded again", async () => {
    await openPage();
    api.fetchGajianDetail.mockRejectedValue(new Error("putus"));
    fireEvent.click(row("ANI").getByText("100 rb"));
    await saves(1);
    await pause(100);
    expect(row("ANI").getByText("100 rb")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(row("RINI").getByText("200 rb"));
    await saves(2);
    expect(lastDeductions()).toEqual([
      ["ANI", 100000],
      ["RINI", 200000],
    ]);
  });

  it("an empty + Lain row stays open and saves nothing until something is typed", async () => {
    await openPage();
    fireEvent.click(button("+ Lain"));
    await pause(1500);
    const label = screen.getByLabelText("Keterangan tambahan");
    expect(api.saveGajianRequest).not.toHaveBeenCalled();
    fireEvent.change(label, { target: { value: "Lakban" } });
    expect(screen.getByLabelText("Keterangan tambahan")).toBe(label);
    await saves(1);
    expect(api.saveGajianRequest.mock.calls[0][1].tambahan).toEqual([
      { label: "Lakban", jumlah: "" },
    ]);
  });

  it("a change that is taken back at once saves nothing and leaves no draft", async () => {
    await openPage();
    fireEvent.click(button("Beli Gas Rp 100.000"));
    fireEvent.click(button("Beli Gas Rp 100.000"));
    await waitFor(() => expect(useRingkasanDraftStore.getState().drafts).toEqual({}), {
      timeout: 3000,
    });
    expect(api.saveGajianRequest).not.toHaveBeenCalled();
  });
});

describe("CekKunci: kasbon that is not known yet", () => {
  const withCut = {
    ...draft,
    kasbon_deductions: [{ kasbon_id: "kb1", karyawan_id: "k1", nama: "ANI", jumlah: 150000 }],
  };

  it("neither saves nor locks while kasbon is still loading", async () => {
    kasbonApi.getKasbonBelumLunasByKaryawanIds.mockReturnValue(new Promise(() => {}));
    open(withCut);
    await screen.findByText("ANI");
    fireEvent.click(button("Beli Gas Rp 100.000"));
    await pause(1500);
    expect(api.saveGajianRequest).not.toHaveBeenCalled();
    expect(button("Kunci Gajian")).toBeDisabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it.each([
    ["the kasbon list", kasbonApi.getKasbonBelumLunasByKaryawanIds],
    ["the people of this week", api.fetchKaryawanIdsInGajian],
  ])("says so when %s fails, and goes on after Coba lagi", async (_what, load) => {
    load.mockRejectedValueOnce(new Error("putus"));
    open(withCut);
    expect(await screen.findByRole("alert")).toHaveTextContent(/belum bisa dimuat/);
    fireEvent.click(button("Beli Gas Rp 100.000"));
    await pause(1500);
    expect(api.saveGajianRequest).not.toHaveBeenCalled();
    expect(button("Kunci Gajian")).toBeDisabled();
    fireEvent.click(button("Coba lagi"));
    await waitFor(() => expect(button("Kunci Gajian")).toBeEnabled());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await waitFor(() => expect(api.saveGajianRequest).toHaveBeenCalledTimes(1), { timeout: 3000 });
    expect(api.saveGajianRequest.mock.calls[0][1].kasbonDeductions).toEqual(
      withCut.kasbon_deductions,
    );
  });
});
