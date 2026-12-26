import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/marketDay", () => ({
  LOCATION_LABELS: { gudang: "Gudang", cideng: "Cideng" },
}));

import {
  buildTransferSuratJalan,
  buildTransferSuratJalanSpec,
  formatDate,
  formatDateTime,
  groupTransferItems,
  STATUS_META,
  transferShareText,
  warnaLabel,
} from "./utils";

const transfer = {
  transfer_no: "SJ-1",
  from_location: "gudang",
  to_location: "cideng",
  status: "approved",
  created_at: "2026-12-20T03:00:00.000Z",
  created_by: "adi@deera.id",
  created_by_name: "Adi",
  approved_by: "kasir@deera.id",
  approved_at: "2026-12-20T05:00:00.000Z",
  notes: "Pagi",
  items: [
    { kode: "B", size: "Midi", warna: "HITAM", qty: 2 },
    { kode: "A", size: "Gamis", warna: "_", qty: 1 },
    { kode: "B", size: "Gamis", warna: "", qty: 3 },
  ],
};

describe("helper", () => {
  it("format tanggal kosong jadi -", () => {
    expect(formatDate(null)).toBe("-");
    expect(formatDateTime(null)).toBe("-");
    expect(formatDate("2026-12-20T03:00:00")).toMatch(/2026/);
  });

  it("warna _ dan kosong jadi —", () => {
    expect(warnaLabel("_")).toBe("—");
    expect(warnaLabel("")).toBe("—");
    expect(warnaLabel("HITAM")).toBe("HITAM");
  });

  it("grup diurutkan per urutan produk lalu abjad", () => {
    expect(groupTransferItems(transfer.items).map((g) => [g.kode, g.total])).toEqual([
      ["A", 1],
      ["B", 5],
    ]);
    expect(groupTransferItems(transfer.items, new Map([["B", 0]])).map((g) => g.kode)).toEqual([
      "B",
      "A",
    ]);
    expect(groupTransferItems(null)).toEqual([]);
  });
});

describe("buildTransferSuratJalan", () => {
  it("menyusun data surat jalan transfer", () => {
    const v = buildTransferSuratJalan(transfer as never, new Map());
    expect(v).toMatchObject({
      no: "SJ-1",
      status: STATUS_META.approved,
      fromLabel: "Gudang",
      toLabel: "Cideng",
      creator: "Adi",
      notes: "Pagi",
      totalQty: 6,
      approver: "kasir",
      fileName: "surat-jalan-SJ-1.pdf",
    });
    expect(v.approvedAt).not.toBe("");
  });

  it("nilai pengganti untuk data kosong", () => {
    const v = buildTransferSuratJalan(
      {
        ...transfer,
        status: "x",
        created_by_name: null,
        created_by: null,
        approved_by: null,
        notes: null,
        from_location: "lain",
        items: undefined,
      } as never,
      new Map(),
    );
    expect(v.status).toEqual({ label: "x", tone: "" });
    expect(v.creator).toBe("-");
    expect(v.approver).toBe("");
    expect(v.approvedAt).toBe("");
    expect(v.notes).toBe("");
    expect(v.fromLabel).toBe("lain");
    expect(v.totalQty).toBe(0);
  });
});

describe("buildTransferSuratJalanSpec", () => {
  it("isi PDF sama dengan surat jalan lama", () => {
    const s = buildTransferSuratJalanSpec(buildTransferSuratJalan(transfer as never, new Map()));
    expect(s.badge!.label).toBe("DISETUJUI");
    expect(s.boxes.map((b) => b.title)).toEqual(["DARI", "TUJUAN", "DIBUAT OLEH"]);
    expect(s.boxes[2].lines[0]).toBe("ADI");
    expect(s.note).toEqual({ title: "KETERANGAN", text: "Pagi" });
    expect(s.rows[0]).toEqual({ group: "A", right: "1 pcs" });
    expect(s.rows[1].cells).toEqual({ size: "    GAMIS", warna: "—", qty: "1" });
    expect(s.total.value).toBe("6 pcs");
    expect(s.stamp).toMatch(/^Disetujui oleh KASIR · /);
    expect(s.signatures).toEqual([
      { title: "Pengirim", name: "ADI", sub: "(Gudang)" },
      { title: "Penerima", name: "KASIR", sub: "(Cideng)" },
    ]);
  });

  it("tanpa keterangan, persetujuan dan pembuat", () => {
    const v = buildTransferSuratJalan(
      {
        ...transfer,
        status: "pending",
        notes: "",
        approved_by: null,
        created_by_name: null,
        created_by: null,
        items: [{ kode: "A", qty: undefined } as never],
      } as never,
      new Map(),
    );
    const s = buildTransferSuratJalanSpec(v);
    expect(s.note).toBeNull();
    expect(s.stamp).toBe("");
    expect(s.signatures[0].name).toBe("");
    expect(s.signatures[1].name).toBe("");
    expect(s.rows[1].cells).toEqual({ size: "    ", warna: "—", qty: "0" });
  });

  it("teks share", () => {
    expect(transferShareText(buildTransferSuratJalan(transfer as never, new Map()))).toBe(
      "Surat Jalan DEERA\nSJ-1\nDari: Gudang → Cideng\nTotal: 6 pcs",
    );
  });
});
