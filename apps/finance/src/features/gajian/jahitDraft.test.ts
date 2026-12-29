import { describe, expect, it } from "vitest";
import {
  buildJahitPayload,
  draftFromCard,
  draftFromEntry,
  draftWithCards,
  pcsPerKode,
  totalJahit,
} from "./jahitDraft";

const entry = {
  id: "j1",
  karyawan_id: "k1",
  kartu_items: [
    { kode: "D-01", warna: "HITAM", ukuran: "Midi", jumlah: 5, upah: 20000, jahit_card_id: "c1" },
  ],
  permak_items: [{ keterangan: "KANCING", jumlah: 2, upah: 5000 }],
  total_upah: 100000 + 10000 + 25000,
} as never;

describe("jahitDraft", () => {
  it("an entry that is opened and saved without a change keeps every field", () => {
    const draft = draftFromEntry(entry);
    const total = totalJahit(draft, entry);
    expect(buildJahitPayload({ gajianId: "g1", karyawanId: "k1", draft, total })).toEqual({
      gajian_id: "g1",
      karyawan_id: "k1",
      kartu_items: [
        {
          kode: "D-01",
          warna: "HITAM",
          ukuran: "Midi",
          jumlah: 5,
          upah: 20000,
          jahit_card_id: "c1",
        },
      ],
      permak_items: [{ keterangan: "KANCING", jumlah: 2, upah: 5000 }],
      total_upah: 135000,
    });
  });

  it("cards without pcs are left out", () => {
    const draft = draftFromEntry(null);
    const payload = buildJahitPayload({ gajianId: "g1", karyawanId: "k1", draft, total: 0 });
    expect(payload.kartu_items).toEqual([]);
  });

  it("new cards come after the saved ones and add only their own pay", () => {
    const card = draftFromCard({
      id: "c2",
      kode_produk: "D-02",
      qty: 3,
      produksi_batch: { upah_jahit: 30000 },
    });
    const draft = draftWithCards(entry, [card]);
    expect(draft.kartus).toHaveLength(2);
    expect(totalJahit(draft, entry)).toBe(135000 + 90000);
    expect(draftWithCards(null, [card])).toEqual({ kartus: [card], permaks: [] });
  });

  it("an entry with only permak gets no empty card in front", () => {
    const onlyPermak = { ...(entry as object), kartu_items: [], total_upah: 10000 } as never;
    const card = draftFromCard({ id: "c2", qty: 1, produksi_batch: null });
    expect(draftWithCards(onlyPermak, [card]).kartus).toEqual([card]);
  });

  it("flags a card whose batch has no wage, and still counts the default", () => {
    expect(draftFromCard({ id: "c", qty: 1, produksi_batch: { upah_jahit: 0 } })).toMatchObject({
      upah: 20000,
      rateMissing: true,
    });
    expect(
      draftFromCard({ id: "c", qty: 1, produksi_batch: { upah_jahit: 20000 } }).rateMissing,
    ).toBe(false);
  });

  it("adds up the week's pcs per code", () => {
    expect(
      pcsPerKode([
        {
          kartu_items: [
            { kode: "A", jumlah: 5 },
            { kode: "", jumlah: 9 },
          ],
        },
        {
          kartu_items: [
            { kode: "B", jumlah: "2" },
            { kode: "A", jumlah: 1 },
          ],
        },
        { kartu_items: null },
      ]),
    ).toEqual([
      { kode: "A", pcs: 6 },
      { kode: "B", pcs: 2 },
    ]);
  });
});
