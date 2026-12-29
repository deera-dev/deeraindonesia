import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BahanItemRow } from "./schema";
import {
  addFourMonths,
  buildSuratJalanPinjamSpec,
  collectBills,
  daysUntil,
  dueNote,
  filterBahanItems,
  findRelatedPinjamRows,
  fmtBulan,
  fmtDate,
  fmtDateShort,
  fmtRp,
  fmtTanggalLengkap,
  generateTagihanWA,
  groupBills,
  groupTagihanPerBulan,
  hargaSatuanEfektif,
  knownBahan,
  splitStok,
  sumBelumLunas,
  sumBills,
  suratJalanPinjamNo,
} from "./utils";

describe("fmtRp", () => {
  it("formats valid number with Rp prefix", () => {
    expect(fmtRp(50000)).toContain("Rp");
    expect(fmtRp(50000)).toContain("50");
  });
  it("returns Rp 0 for zero", () => expect(fmtRp(0)).toContain("0"));
  it("returns Rp 0 for non-number", () => expect(fmtRp("abc")).toContain("0"));
});

describe("fmtDate", () => {
  it("returns '-' for null", () => expect(fmtDate(null)).toBe("-"));
  it("returns '-' for undefined", () => expect(fmtDate(undefined)).toBe("-"));
  it("returns non-empty string for valid date", () => {
    const result = fmtDate("2024-05-10");
    expect(result).toBeTruthy();
    expect(result).not.toBe("-");
  });
});

describe("fmtDateShort", () => {
  it("returns '-' for null", () => expect(fmtDateShort(null)).toBe("-"));
  it("returns non-empty string for valid date", () => {
    const result = fmtDateShort("2024-05-10");
    expect(result).toBeTruthy();
    expect(result).not.toBe("-");
  });
});

describe("addFourMonths", () => {
  it("adds 4 months to a date string", () => {
    const result = addFourMonths("2024-01-15");
    expect(result).toBe("2024-05-15");
  });
  it("handles year rollover", () => {
    const result = addFourMonths("2024-10-01");
    expect(result).toBe("2025-02-01");
  });
  it("returns ISO date string format", () => {
    const result = addFourMonths("2024-03-10");
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("daysUntil", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("returns positive days for future date", () => {
    vi.setSystemTime(new Date("2024-01-01T00:00:00.000Z"));
    expect(daysUntil("2024-01-11")).toBe(10);
  });
  it("returns 0 for today", () => {
    vi.setSystemTime(new Date("2024-06-15T12:00:00.000Z"));
    expect(daysUntil("2024-06-15")).toBe(0);
  });
  it("returns negative days for past date", () => {
    vi.setSystemTime(new Date("2024-01-11T00:00:00.000Z"));
    expect(daysUntil("2024-01-01")).toBe(-10);
  });
});

describe("fmtBulan", () => {
  it("returns '—' for falsy input", () => expect(fmtBulan(null)).toBe("—"));
  it("returns '—' for empty string", () => expect(fmtBulan("")).toBe("—"));
  it("formats Jan 2024", () => expect(fmtBulan("2024-01")).toBe("Jan 2024"));
  it("formats Jun 2023", () => expect(fmtBulan("2023-06")).toBe("Jun 2023"));
  it("formats Des 2024", () => expect(fmtBulan("2024-12")).toBe("Des 2024"));
});

describe("fmtTanggalLengkap", () => {
  it("returns '—' for falsy input", () => expect(fmtTanggalLengkap(null)).toBe("—"));
  it("returns non-empty string for valid date", () => {
    const result = fmtTanggalLengkap("2024-05-10");
    expect(result).toBeTruthy();
    expect(result).not.toBe("—");
  });
});

describe("hargaSatuanEfektif", () => {
  it("pakai harga_satuan langsung kalau ada", () => {
    expect(hargaSatuanEfektif({ harga_satuan: 42500, jumlah: 600, total_harga: 25500000 })).toBe(
      42500,
    );
  });
  it("pakai harga_satuan meskipun 0 (bukan fallback ke pembagian)", () => {
    expect(hargaSatuanEfektif({ harga_satuan: 0, jumlah: 10, total_harga: 100000 })).toBe(0);
  });
  it("fallback ke total_harga/jumlah kalau harga_satuan tidak ada (record lama)", () => {
    expect(hargaSatuanEfektif({ jumlah: 5, total_harga: 50000 })).toBe(10000);
  });
  it("fallback ke total_harga/jumlah kalau harga_satuan null", () => {
    expect(hargaSatuanEfektif({ harga_satuan: null, jumlah: 5, total_harga: 50000 })).toBe(10000);
  });
  it("membulatkan hasil pembagian fallback", () => {
    expect(hargaSatuanEfektif({ jumlah: 3, total_harga: 10000 })).toBe(3333);
  });
  it("mengembalikan 0 kalau jumlah 0/tidak ada (hindari divide-by-zero)", () => {
    expect(hargaSatuanEfektif({ jumlah: 0, total_harga: 50000 })).toBe(0);
    expect(hargaSatuanEfektif({ total_harga: 50000 })).toBe(0);
  });
});

describe("groupTagihanPerBulan", () => {
  const items = [
    { id: 1, status_bayar: "belum", jatuh_tempo: "2024-03-15", total_harga: 10000 },
    { id: 2, status_bayar: "belum", jatuh_tempo: "2024-03-20", total_harga: 5000 },
    { id: 3, status_bayar: "lunas", jatuh_tempo: "2024-03-01", total_harga: 8000 },
    { id: 4, status_bayar: "belum", jatuh_tempo: "2024-04-01", total_harga: 3000 },
    { id: 5, status_bayar: "belum", jatuh_tempo: null, total_harga: 2000 },
  ];

  it("excludes lunas items", () => {
    const groups = groupTagihanPerBulan(items as never);
    const allItems = groups.flatMap((g) => g.items);
    expect(allItems.some((i) => i.status_bayar === "lunas")).toBe(false);
  });
  it("excludes items with no jatuh_tempo", () => {
    const groups = groupTagihanPerBulan(items as never);
    const allItems = groups.flatMap((g) => g.items);
    expect(allItems.some((i) => !i.jatuh_tempo)).toBe(false);
  });
  it("groups by month", () => {
    const groups = groupTagihanPerBulan(items as never);
    expect(groups.length).toBe(2);
    expect(groups[0].bulan).toBe("2024-03");
    expect(groups[1].bulan).toBe("2024-04");
  });
  it("sums total per group", () => {
    const groups = groupTagihanPerBulan(items as never);
    expect(groups[0].total).toBe(15000);
  });
  it("returns empty array when all lunas", () => {
    const allLunas = [
      { id: 1, status_bayar: "lunas", jatuh_tempo: "2024-03-01", total_harga: 5000 },
    ];
    expect(groupTagihanPerBulan(allLunas as never)).toEqual([]);
  });

  it("status='lunas': HANYA mengembalikan item yang sudah lunas", () => {
    const groups = groupTagihanPerBulan(items as never, "lunas");
    const allItems = groups.flatMap((g) => g.items);
    expect(allItems).toHaveLength(1);
    expect(allItems[0].id).toBe(3);
    expect(groups[0].bulan).toBe("2024-03");
    expect(groups[0].total).toBe(8000);
  });

  it("status='lunas': kosong kalau tidak ada item lunas", () => {
    const belumSemua = [
      { id: 1, status_bayar: "belum", jatuh_tempo: "2024-03-01", total_harga: 5000 },
    ];
    expect(groupTagihanPerBulan(belumSemua as never, "lunas")).toEqual([]);
  });
});

describe("generateTagihanWA", () => {
  it("returns 'tidak ada tagihan' for empty groups", () => {
    expect(generateTagihanWA([])).toContain("Tidak ada tagihan");
  });
  it("includes DEERA brand", () => {
    const groups = [
      {
        bulan: "2024-03",
        total: 50000,
        items: [
          {
            nama_bahan: "Wolfis",
            motif: "",
            tanggal: "2024-02-01",
            jumlah: 5,
            satuan: "yard",
            jatuh_tempo: "2024-03-15",
            total_harga: 50000,
          },
        ],
      },
    ];
    const result = generateTagihanWA(groups as never);
    expect(result).toContain("DEERA");
  });
  it("includes grand total", () => {
    const groups = [
      {
        bulan: "2024-03",
        total: 50000,
        items: [
          {
            nama_bahan: "Wolfis",
            motif: null,
            tanggal: "2024-02-01",
            jumlah: 5,
            satuan: "yard",
            jatuh_tempo: "2024-03-15",
            total_harga: 50000,
          },
        ],
      },
    ];
    const result = generateTagihanWA(groups as never);
    expect(result).toContain("50");
  });
  it("includes harga per satuan (harga/yard) line", () => {
    const groups = [
      {
        bulan: "2024-03",
        total: 50000,
        items: [
          {
            nama_bahan: "Wolfis",
            motif: null,
            tanggal: "2024-02-01",
            jumlah: 5,
            satuan: "yard",
            jatuh_tempo: "2024-03-15",
            total_harga: 50000,
            harga_satuan: 10000,
          },
        ],
      },
    ];
    const result = generateTagihanWA(groups as never);
    expect(result).toContain("Rp 10.000/yard");
    expect(result).toContain("× 5 yard");
  });
  it("includes motif when present", () => {
    const groups = [
      {
        bulan: "2024-03",
        total: 10000,
        items: [
          {
            nama_bahan: "Sifon",
            motif: "Bunga",
            tanggal: "2024-02-01",
            jumlah: 2,
            satuan: "yard",
            jatuh_tempo: "2024-03-15",
            total_harga: 10000,
          },
        ],
      },
    ];
    const result = generateTagihanWA(groups as never);
    expect(result).toContain("Bunga");
  });
});

describe("filterBahanItems", () => {
  const items = [
    {
      id: 1,
      nama_bahan: "Wolfis Putih",
      kode_bahan: "WLF-01",
      nama_pemberi: "Toko A",
      status_bayar: "belum",
    },
    {
      id: 2,
      nama_bahan: "Sifon Hitam",
      kode_bahan: "SFN-02",
      nama_pemberi: "Toko B",
      status_bayar: "lunas",
    },
    {
      id: 3,
      nama_bahan: "Katun Biru",
      kode_bahan: null,
      nama_pemberi: "Toko A",
      status_bayar: "belum",
    },
  ];

  it("returns all items when filterStatus=semua and no search", () => {
    expect(filterBahanItems(items as never, "semua", "")).toHaveLength(3);
  });
  it("filters by status belum", () => {
    const result = filterBahanItems(items as never, "belum", "");
    expect(result).toHaveLength(2);
    expect(result.every((i) => i.status_bayar === "belum")).toBe(true);
  });
  it("filters by status lunas", () => {
    const result = filterBahanItems(items as never, "lunas", "");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(2);
  });
  it("filters by search on nama_bahan", () => {
    const result = filterBahanItems(items as never, "semua", "wolfis");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(1);
  });
  it("filters by search on kode_bahan", () => {
    const result = filterBahanItems(items as never, "semua", "sfn");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(2);
  });
  it("filters by search on nama_pemberi", () => {
    const result = filterBahanItems(items as never, "semua", "toko a");
    expect(result).toHaveLength(2);
  });
  it("combines status and search filter", () => {
    const result = filterBahanItems(items as never, "belum", "wolfis");
    expect(result).toHaveLength(1);
  });
  it("handles null kode_bahan gracefully", () => {
    expect(() => filterBahanItems(items as never, "semua", "xyz")).not.toThrow();
  });
});

describe("sumBelumLunas", () => {
  it("sums only status_bayar=belum items", () => {
    const items = [
      { total_harga: 10000, status_bayar: "belum" },
      { total_harga: 5000, status_bayar: "lunas" },
      { total_harga: 3000, status_bayar: "belum" },
    ];
    expect(sumBelumLunas(items as never)).toBe(13000);
  });
  it("returns 0 for empty items", () => expect(sumBelumLunas([])).toBe(0));
  it("returns 0 when all lunas", () => {
    expect(sumBelumLunas([{ total_harga: 5000, status_bayar: "lunas" } as never])).toBe(0);
  });
});

describe("findRelatedPinjamRows", () => {
  const items = [
    { id: 1, nama_pemberi: "Toko A", tanggal: "2024-01-10", nama_bahan: "Wolfis" },
    { id: 2, nama_pemberi: "Toko A", tanggal: "2024-01-10", nama_bahan: "Sifon" },
    { id: 3, nama_pemberi: "Toko B", tanggal: "2024-01-10", nama_bahan: "Katun" },
  ];

  it("returns all items with same nama_pemberi and tanggal", () => {
    const result = findRelatedPinjamRows(items as never, items[0] as never);
    expect(result).toHaveLength(2);
    expect(result.map((r) => r.id)).toEqual([1, 2]);
  });
  it("returns clicked item alone when no match", () => {
    const clicked = { id: 99, nama_pemberi: "Unknown", tanggal: "2024-01-10" };
    const result = findRelatedPinjamRows(items as never, clicked as never);
    expect(result).toHaveLength(1);
    expect(result[0]).toBe(clicked);
  });
});

describe("buildSuratJalanPinjamSpec", () => {
  const items = [
    {
      id: "abc123",
      tanggal: "2024-01-15",
      nama_pemberi: "Toko Kain",
      nama_peminjam: "Deera",
      nama_bahan: "Wolfis",
      kode_bahan: "WLF-01",
      jumlah: 5,
      harga_satuan: 15000,
      total_harga: 75000,
      catatan: "Senin",
    },
    {
      id: "def456",
      nama_bahan: null,
      kode_bahan: null,
      jumlah: null,
      harga_satuan: 10000,
      total_harga: 30000,
    },
  ];

  it("isi sama dengan surat jalan pinjam lama, termasuk harga", () => {
    const s = buildSuratJalanPinjamSpec(items as never);
    expect(suratJalanPinjamNo(items as never)).toBe("SJ-20240115-C123");
    expect(s.no).toBe("SJ-20240115-C123");
    expect(s.fileName).toBe("SJ-20240115-C123.pdf");
    expect(s.boxes[0].lines[0]).toBe("TOKO KAIN");
    expect(s.boxes[0].lines[1]).toMatch(/^Tanggal: /);
    expect(s.boxes[1].lines).toEqual(["DEERA"]);
    expect(s.note).toEqual({ title: "CATATAN", text: "Senin" });
    expect(s.rows[0].cells).toEqual({
      no: 1,
      nama: "WOLFIS",
      kode: "WLF-01",
      jumlah: "5",
      harga: "Rp 15.000",
      total: "Rp 75.000",
    });
    expect(s.rows[1].cells).toMatchObject({ nama: "", kode: "-", jumlah: "0" });
    expect(s.total).toEqual({ label: "TOTAL KESELURUHAN", value: "Rp 105.000" });
    expect(s.signatures.map((x) => x.name)).toEqual(["TOKO KAIN", "DEERA"]);
  });

  it("tanpa data memakai pengganti", () => {
    const s = buildSuratJalanPinjamSpec([]);
    expect(s.no).toBe("SJ--");
    expect(s.boxes[0].lines[0]).toBe("—");
    expect(s.note).toBeNull();
    expect(s.total.value).toBe("Rp 0");
    expect(buildSuratJalanPinjamSpec(undefined).rows).toEqual([]);
  });
});

const row = (o: object) =>
  ({
    id: "x",
    nama_bahan: "Wolfis",
    satuan: "yard",
    jumlah: 10,
    total_harga: 100,
    status_bayar: "belum",
    tanggal: "2026-01-01",
    jatuh_tempo: "2026-05-01",
    ...o,
  }) as BahanItemRow;

describe("bills", () => {
  const bills = collectBills(
    [
      row({ id: "a" }),
      row({ id: "b", status_bayar: "lunas" }),
      row({ id: "c", jatuh_tempo: null }),
    ],
    [
      row({ id: "d", arah_pinjam: "masuk", jatuh_tempo: "2026-04-01" }),
      row({ id: "e", arah_pinjam: "keluar" }),
      row({ id: "f", jatuh_tempo: "2026-07-20", total_harga: 250 }),
    ],
    "belum",
  );

  it("leaves out paid rows and fabric we lent out", () => {
    expect(bills.map((b) => b.row.id)).toEqual(["a", "c", "d", "f"]);
    expect(sumBills(bills)).toBe(550);
  });

  it("groups overdue first, then per month, no date last", () => {
    const groups = groupBills(bills, "2026-05-01");
    expect(groups.map((g) => [g.label, g.total, g.bills.map((b) => b.row.id)])).toEqual([
      ["Lewat jatuh tempo", 100, ["d"]],
      ["Mei 2026", 100, ["a"]],
      ["Jul 2026", 250, ["f"]],
      ["Tanpa jatuh tempo", 100, ["c"]],
    ]);
  });
});

describe("knownBahan", () => {
  it("keeps each fabric once, with the newest price", () => {
    expect(
      knownBahan([
        row({ kode_bahan: "W1", harga_satuan: 10, tanggal: "2026-01-01" }),
        row({ kode_bahan: "w1", nama_bahan: "wolfis ", harga_satuan: 12, tanggal: "2026-03-01" }),
        row({ nama_bahan: "Sifon", tanggal: "2026-02-01" }),
        row({ nama_bahan: " " }),
      ]).map((b) => [b.nama_bahan, b.kode_bahan, b.harga]),
    ).toEqual([
      ["wolfis", "w1", 12],
      ["Sifon", "", 10],
    ]);
  });
});

describe("splitStok", () => {
  it("puts the lowest stock first and keeps the order of the rest", () => {
    const s = (nama_bahan: string, stok_sisa: number) =>
      ({ nama_bahan, stok_sisa, satuan: "yard", total_masuk: 0, total_keluar: 0 }) as const;
    const { minus, rest } = splitStok([s("B", 1), s("A", 0), s("C", -1), s("D", -5)], "");
    expect(minus.map((r) => r.nama_bahan)).toEqual(["D", "C"]);
    expect(rest.map((r) => r.nama_bahan)).toEqual(["B", "A"]);
  });
});

describe("dueNote", () => {
  it("says nothing for paid rows or rows without a date", () => {
    expect(dueNote({ status_bayar: "lunas", jatuh_tempo: "2020-01-01" })).toBeNull();
    expect(dueNote({ status_bayar: "belum", jatuh_tempo: null })).toBeNull();
  });
  it("is loud when overdue", () => {
    expect(dueNote({ status_bayar: "belum", jatuh_tempo: "2020-01-01" })?.tone).toBe("danger");
  });
});
