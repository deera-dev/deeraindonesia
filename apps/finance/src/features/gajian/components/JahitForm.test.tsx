import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const saveJahit = vi.hoisted(() => vi.fn());
const lookup = vi.hoisted(() => vi.fn());
const catalog = vi.hoisted(() => ({
  produkList: [
    {
      kode: "D-01-OSK",
      variants: [{ size: "Midi" }, { size: "Gamis" }],
      warna: ["HITAM", "MERAH"],
    },
    { kode: "D-02-SATU", variants: [{ size: "Midi Jumbo" }], warna: ["HITAM"] },
  ],
  history: {},
  batch: { "D-01-OSK": 27000 },
}));
vi.mock("../hooks", () => ({
  useSaveJahit: () => saveJahit,
  useLookupJahitCard: () => ({ lookup, looking: false }),
  useJahitCatalog: () => catalog,
}));
vi.mock("@deera/shared/components/ScanKartuModal", () => ({
  default: ({ onDetect }) => (
    <button type="button" onClick={() => onDetect("11111111-2222-3333-4444-555555555555")}>
      kamera
    </button>
  ),
}));
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

import { toast } from "@deera/shared/features/toast/hooks";
import JahitForm from "./JahitForm";

const people = [
  { id: "k1", nama: "BUDI", tim: "jahit" },
  { id: "k2", nama: "ANI", tim: "jahit" },
] as never;
const entry = {
  id: "j1",
  gajian_id: "g1",
  karyawan_id: "k1",
  kartu_items: [
    { kode: "D-01-OSK", warna: "HITAM", ukuran: "Midi", jumlah: 5, upah: 20000 },
    {
      kode: "D-02-SATU",
      warna: "HITAM",
      ukuran: "Midi Jumbo",
      jumlah: 2,
      jahit_card_id: "c2",
      upah: 20000,
    },
  ],
  permak_items: [{ keterangan: "KANCING", jumlah: 3, upah: 5000 }],
  total_upah: 155000,
};

beforeEach(() => {
  vi.clearAllMocks();
  saveJahit.mockResolvedValue("j1");
});

function open(props = {}) {
  const fns = { onSave: vi.fn(), onClose: vi.fn() };
  render(
    <JahitForm
      gajianId="g1"
      initial={entry as never}
      karyawanId="k1"
      karyawanList={people}
      {...fns}
      {...props}
    />,
  );
  return fns;
}
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const top = () => within(screen.getAllByRole("dialog").at(-1) as HTMLElement);
async function saved() {
  fireEvent.submit(document.querySelector("#jahit-form") as HTMLFormElement);
  await waitFor(() => expect(saveJahit).toHaveBeenCalledTimes(1));
  return saveJahit.mock.calls[0][0];
}

describe("JahitForm", () => {
  it("is headed by the person and lists what they are paid for", () => {
    open();
    expect(screen.getByRole("dialog", { name: "BUDI" })).toBeInTheDocument();
    expect(screen.getByText("Midi, HITAM, 5 pcs x 20.000")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("KANCING")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Total upahRp 155.000");
  });

  it("has one button for adding cards", () => {
    open();
    expect(screen.getAllByText(/kartu$/i).map((el) => el.textContent)).toContain("+ Tambah kartu");
    for (const old of ["+ Ketik kartu", "+ Warna lain", "Ambil setoran", "Scan kartu"]) {
      expect(screen.queryByText(old)).not.toBeInTheDocument();
    }
  });

  it("saving without a change keeps the pay and every field", async () => {
    const { onSave } = open();
    const { payload, editingId } = await saved();
    expect(editingId).toBe("j1");
    expect(payload).toMatchObject({ gajian_id: "g1", karyawan_id: "k1", total_upah: 155000 });
    expect(payload.kartu_items).toEqual([
      { ...entry.kartu_items[0], jahit_card_id: null },
      entry.kartu_items[1],
    ]);
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(toast.success).toHaveBeenCalledWith("Gaji BUDI disimpan.");
  });

  it("adds every color of a code in one go", async () => {
    open();
    fireEvent.click(button("+ Tambah kartu"));
    fireEvent.click(button("D-01-OSK"));
    fireEvent.click(button("Gamis"));
    fireEvent.change(top().getByLabelText("HITAM"), { target: { value: "12" } });
    fireEvent.change(top().getByLabelText("MERAH"), { target: { value: "6" } });
    fireEvent.click(button("Tambah ke BUDI"));
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    const { payload } = await saved();
    expect(payload.kartu_items.slice(2)).toEqual([
      expect.objectContaining({
        kode: "D-01-OSK",
        ukuran: "Gamis",
        warna: "HITAM",
        jumlah: 12,
        upah: 27000,
        jahit_card_id: null,
      }),
      expect.objectContaining({
        kode: "D-01-OSK",
        ukuran: "Gamis",
        warna: "MERAH",
        jumlah: 6,
        upah: 27000,
        jahit_card_id: null,
      }),
    ]);
    expect(payload.total_upah).toBe(155000 + 18 * 27000);
  });

  it("scans from the same place, and a paid card is flagged", async () => {
    lookup.mockResolvedValue({
      id: "c9",
      kode_produk: "D-01-OSK",
      size: "Midi",
      warna: "MERAH",
      qty: 7,
      status: "done",
      produksi_batch: { upah_jahit: 27000 },
    });
    open();
    fireEvent.click(button("+ Tambah kartu"));
    fireEvent.click(button("Scan kartu"));
    await act(async () => {
      fireEvent.click(button("kamera"));
    });
    fireEvent.click(button("Selesai, 1 kartu"));
    expect(screen.getByText("Midi, MERAH, 7 pcs x 27.000")).toBeInTheDocument();
    expect(screen.getByText(/sudah pernah digajikan/)).toBeInTheDocument();
    const { payload } = await saved();
    expect(payload.kartu_items[2].jahit_card_id).toBe("c9");
  });

  it("says when a scanned card is gone", async () => {
    lookup.mockResolvedValue(null);
    open();
    fireEvent.click(button("+ Tambah kartu"));
    fireEvent.click(button("Scan kartu"));
    await act(async () => {
      fireEvent.click(button("kamera"));
    });
    expect(toast.error).toHaveBeenCalledWith("Kartu tidak ditemukan.");
  });
});

describe("JahitForm: changing a card", () => {
  it("a typed card can get another code, and its size, color and wage follow", async () => {
    open();
    fireEvent.click(button("Ubah D-01-OSK Midi, HITAM"));
    fireEvent.change(top().getByLabelText("Kode"), { target: { value: "D-02-SATU" } });
    expect(top().getByRole("button", { name: "Midi Jumbo" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.change(top().getByLabelText("Jumlah (pcs)"), { target: { value: "4" } });
    fireEvent.click(top().getByRole("button", { name: "25.000" }));
    fireEvent.click(button("Simpan kartu ini"));
    const { payload } = await saved();
    expect(payload.kartu_items[0]).toMatchObject({
      kode: "D-02-SATU",
      ukuran: "Midi Jumbo",
      jumlah: 4,
      upah: 25000,
    });
    expect(payload.total_upah).toBe(155000 - 100000 + 100000);
  });

  it("a card from production keeps its code, size and color", () => {
    open();
    fireEvent.click(button("Ubah D-02-SATU Midi Jumbo, HITAM"));
    expect(top().queryByLabelText("Kode")).not.toBeInTheDocument();
    expect(top().getByLabelText("Jumlah (pcs)")).toBeInTheDocument();
  });

  it("a card can be taken out", async () => {
    open();
    fireEvent.click(button("Ubah D-01-OSK Midi, HITAM"));
    fireEvent.click(button("Keluarkan dari daftar"));
    const { payload } = await saved();
    expect(payload.kartu_items).toHaveLength(1);
    expect(payload.total_upah).toBe(55000);
  });
});

describe("JahitForm: permak, extras and the person", () => {
  it("adds and removes permak", async () => {
    open({ initial: null, start: { kartus: [], permaks: [] } });
    expect(screen.getByText("Belum ada kartu.")).toBeInTheDocument();
    fireEvent.click(screen.getByText("+ Permak"));
    fireEvent.change(screen.getByPlaceholderText("Permak apa?"), {
      target: { value: "RESLETING" },
    });
    fireEvent.change(screen.getByLabelText("Jumlah"), { target: { value: "3" } });
    fireEvent.change(screen.getByLabelText("Upah per item"), { target: { value: "7000" } });
    fireEvent.click(screen.getByText("+ Permak"));
    fireEvent.click(screen.getAllByText("Hapus permak")[1] as HTMLElement);
    const { payload, editingId } = await saved();
    expect(editingId).toBeUndefined();
    expect(payload.permak_items).toEqual([{ keterangan: "RESLETING", jumlah: 3, upah: 7000 }]);
    expect(payload.total_upah).toBe(21000);
  });

  it("does not save a new entry with nothing in it", () => {
    open({ initial: null, start: { kartus: [], permaks: [] } });
    fireEvent.submit(document.querySelector("#jahit-form") as HTMLFormElement);
    expect(saveJahit).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("Belum ada yang diisi."));
  });

  it("an extra amount is added to the pay", async () => {
    open();
    fireEvent.click(screen.getByText("+ Tambahan Manual"));
    fireEvent.change(screen.getByLabelText("Nominal tambahan manual"), {
      target: { value: "50000" },
    });
    expect((await saved()).payload.total_upah).toBe(205000);
  });

  it("the entry moves to someone else only on purpose, with a warning for a second row", async () => {
    open({ paidIds: ["k1", "k2"] });
    expect(screen.queryByText("Siapa?")).not.toBeInTheDocument();
    fireEvent.click(button("Salah orang? Ganti penjahitnya"));
    expect(screen.queryByText(/jadi dua baris/)).not.toBeInTheDocument();
    fireEvent.click(button("ANI"));
    expect(screen.getByText(/ANI sudah masuk gajian minggu ini/)).toBeInTheDocument();
    expect((await saved()).payload.karyawan_id).toBe("k2");
  });

  it("closes from Batal and ×, and keeps the form open when saving fails", async () => {
    saveJahit.mockRejectedValue(new Error("jaringan putus"));
    const { onSave, onClose } = open();
    await saved();
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("jaringan putus")),
    );
    expect(onSave).not.toHaveBeenCalled();
    fireEvent.click(button("Batal"));
    fireEvent.click(button("Tutup"));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
