import { describe, expect, it } from "vitest";
import {
  buildSuratJalanData,
  buildSuratJalanRows,
  formatTanggal,
  suratJalanFileName,
  suratJalanNo,
  totalPcs,
} from "./utils";

const sale = {
  id: "ab12cd34-0000",
  created_at: "2026-12-20T03:00:00",
  buyer_name: "Toko Sinar",
  buyer_hp: "0812",
  location: "gudang",
  created_by_name: "Dika",
  items: [
    { kode: "d-07-osk", size: "Midi", harga: 100000, qty: 2 },
    {
      kode: "D-07-OSK",
      size: "midi",
      harga: 100000,
      warna: [
        { nama: "HITAM", qty: 3 },
        { nama: "MERAH", qty: 1 },
      ],
    },
    { kode: "D-82-SFN", size: "Gamis", harga: 150000, qty: 5 },
    { kode: "D-99", size: "Gamis", harga: 1, qty: 1, isRetur: true },
    { kode: "D-10", size: "Gamis", harga: 1, qty: 0 },
    { size: "Gamis", qty: 1 },
  ],
};

describe("buildSuratJalanRows", () => {
  it("menggabungkan kode+ukuran yang sama, memberi nomor urut, tanpa harga", () => {
    const rows = buildSuratJalanRows(sale as never);
    expect(rows).toEqual([
      { no: 1, kode: "D-07-OSK", size: "MIDI", qty: 6 },
      { no: 2, kode: "D-82-SFN", size: "GAMIS", qty: 5 },
    ]);
    expect(Object.keys(rows[0])).not.toContain("harga");
  });

  it("transaksi kosong menghasilkan daftar kosong", () => {
    expect(buildSuratJalanRows(null)).toEqual([]);
    expect(buildSuratJalanRows({ items: [{ kode: "A", qty: 1 }] })).toEqual([
      { no: 1, kode: "A", size: "", qty: 1 },
    ]);
  });
});

describe("helper", () => {
  it("totalPcs menjumlah qty", () => {
    expect(totalPcs([{ qty: 2 } as never, { qty: 3 } as never])).toBe(5);
  });

  it("formatTanggal memakai bulan Indonesia", () => {
    expect(formatTanggal("2026-12-20T03:00:00")).toBe("20 Desember 2026");
  });

  it("suratJalanNo dari tanggal lokal + 4 huruf id", () => {
    expect(suratJalanNo(sale as never)).toBe("SJ-20261220-AB12");
    expect(suratJalanNo({ created_at: "2026-01-05T10:00:00", supabase_id: "x-9z" })).toBe(
      "SJ-20260105-X9Z",
    );
    expect(suratJalanNo({ created_at: "2026-01-05T10:00:00" })).toBe("SJ-20260105");
  });

  it("suratJalanNo tetap jalan kalau tanggal rusak", () => {
    expect(suratJalanNo({ created_at: "bukan-tanggal", id: 7 })).toMatch(/^SJ-\d{8}-7$/);
  });

  it("suratJalanFileName aman untuk nama file", () => {
    expect(suratJalanFileName({ buyer_name: "Bu Ani / Cideng" }, "SJ-1")).toBe(
      "Surat-Jalan-Bu-Ani-Cideng-SJ-1.pdf",
    );
    expect(suratJalanFileName({}, "SJ-1")).toBe("Surat-Jalan-SJ-1.pdf");
  });
});

describe("buildSuratJalanData", () => {
  it("menyusun data header dan total", () => {
    const d = buildSuratJalanData(sale as never);
    expect(d).toMatchObject({
      no: "SJ-20261220-AB12",
      tanggal: "20 Desember 2026",
      buyer: "TOKO SINAR",
      hp: "0812",
      lokasi: "Gudang",
      staff: "DIKA",
      total: 11,
      fileName: "Surat-Jalan-Toko-Sinar-SJ-20261220-AB12.pdf",
    });
    expect(d.rows).toHaveLength(2);
  });

  it("pembeli dan lokasi kosong", () => {
    const d = buildSuratJalanData({
      created_at: "2026-12-20T03:00:00",
      location: "lain",
      items: [],
    });
    expect(d.buyer).toBe("");
    expect(d.hp).toBe("");
    expect(d.lokasi).toBe("lain");
    expect(d.staff).toBe("");
    expect(d.total).toBe(0);
  });
});
