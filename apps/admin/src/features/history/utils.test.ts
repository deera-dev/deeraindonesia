import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ACTION_META,
  formatGroupDate,
  formatTime,
  getMeta,
  groupByDate,
  summarizeHistory,
} from "./utils";

describe("ACTION_META", () => {
  it("mengandung entry untuk semua aksi standar", () => {
    const requiredKeys = [
      "tambah",
      "edit",
      "hapus",
      "nonaktifkan",
      "aktifkan",
      "transfer-buat",
      "transfer-approve",
      "transfer-reject",
      "stok-opname",
      "batch-produksi",
      "hpp-simpan",
      "hpp-hapus",
      "bahan-beli",
      "bahan-pinjam",
      "bahan-hapus",
      "sampel-buat",
      "sampel-planning-buat",
      "sampel-edit",
      "sampel-tandai-dibuat",
      "sampel-approve",
      "sampel-tahan",
      "sampel-reject",
      "pelanggan-tambah",
      "pelanggan-edit",
      "pelanggan-hapus",
      "jahit-assign",
      "jahit-selesai",
      "jahit-batal-assign",
      "jahit-kembali-progress",
    ];
    for (const key of requiredKeys) {
      expect(ACTION_META[key]).toBeDefined();
      expect(ACTION_META[key].label).toBeTypeOf("string");
      expect(ACTION_META[key].badgeCls).toBeTypeOf("string");
    }
  });
});

describe("getMeta", () => {
  it("mengembalikan meta untuk aksi yang dikenal", () => {
    const m = getMeta("tambah");
    expect(m.label).toBe("Tambah Produk");
    expect(m.color).toBe("rgb(var(--success))");
  });

  it("stok masuk dari finishing punya label yang mudah dibaca", () => {
    expect(getMeta("stok-masuk-finishing").label).toBe("Stok Masuk dari Finishing");
  });

  it("stok dari produksi baru punya label yang mudah dibaca", () => {
    expect(getMeta("stok-produksi").label).toBe("Stok dari Produksi Baru");
  });

  it("mengembalikan fallback untuk aksi tidak dikenal", () => {
    const m = getMeta("unknown-action");
    expect(m.label).toBe("unknown-action");
    expect(m.color).toBe("rgb(var(--accent))");
    expect(m.badgeCls).toBeTypeOf("string");
  });

  it("undefined action → label undefined, fallback color", () => {
    const m = getMeta(undefined as never);
    expect(m.color).toBe("rgb(var(--accent))");
  });
});

describe("formatTime", () => {
  it("mengembalikan string kosong saat input null/falsy", () => {
    expect(formatTime(null)).toBe("");
    expect(formatTime("")).toBe("");
    expect(formatTime(undefined)).toBe("");
  });

  it("memformat ISO string ke HH:MM format id-ID", () => {
    const result = formatTime("2026-06-30T08:30:00Z");
    expect(result).toBeTypeOf("string");
    expect(result.length).toBeGreaterThan(0);
  });
});

describe("formatGroupDate", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-30T12:00:00"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("mengembalikan 'Hari Ini' untuk tanggal hari ini", () => {
    expect(formatGroupDate("2026-06-30T09:00:00")).toBe("Hari Ini");
  });

  it("mengembalikan 'Kemarin' untuk tanggal kemarin", () => {
    expect(formatGroupDate("2026-06-29T09:00:00")).toBe("Kemarin");
  });

  it("mengembalikan format panjang untuk tanggal lebih lama", () => {
    const r = formatGroupDate("2026-06-01T09:00:00");
    expect(r).not.toBe("Hari Ini");
    expect(r).not.toBe("Kemarin");
    expect(r).toBeTypeOf("string");
    expect(r.length).toBeGreaterThan(5);
  });

  it("mengembalikan string kosong untuk null", () => {
    expect(formatGroupDate(null)).toBe("");
    expect(formatGroupDate("")).toBe("");
  });
});

describe("groupByDate", () => {
  it("mengembalikan array kosong dari input kosong", () => {
    expect(groupByDate([])).toEqual([]);
  });

  it("mengelompokkan item per hari (key = toLocaleDateString id-ID)", () => {
    const items = [
      { changed_at: "2026-06-30T08:00:00" },
      { changed_at: "2026-06-30T12:00:00" },
      { changed_at: "2026-06-29T10:00:00" },
    ];
    const groups = groupByDate(items as never);
    expect(groups).toHaveLength(2);
    expect(groups[0].items).toHaveLength(2);
    expect(groups[1].items).toHaveLength(1);
  });

  it("setiap group memiliki key, label, dan items", () => {
    const items = [{ changed_at: "2026-06-30T08:00:00" }];
    const [g] = groupByDate(items as never);
    expect(g.key).toBeTypeOf("string");
    expect(g.label).toBeTypeOf("string");
    expect(g.items).toHaveLength(1);
  });
});

describe("summarizeHistory", () => {
  it("diff: tampilkan field yang berubah", () => {
    const s = summarizeHistory({
      before_snapshot: { bahan: "Katun", hpp: 100 },
      snapshot: { bahan: "Ceruti", hpp: 100 },
    } as never);
    expect(s).toBe("Bahan: Katun → Ceruti");
  });
  it("diff produk: perubahan nama dari data lama disembunyikan, field lain tetap", () => {
    const entry = {
      action: "edit",
      before_snapshot: { nama: "A", bahan: "Katun" },
      snapshot: { nama: "B", bahan: "Ceruti" },
    };
    expect(summarizeHistory(entry as never)).toBe("Bahan: Katun → Ceruti");
    const hanyaNama = { ...entry, snapshot: { nama: "B", bahan: "Katun" } };
    expect(summarizeHistory(hanyaNama as never)).toBe("");
  });
  it.each(["pelanggan-edit", "sampel-edit"])("diff %s: perubahan nama tetap tampil", (action) => {
    const s = summarizeHistory({
      action,
      before_snapshot: { nama: "A" },
      snapshot: { nama: "B" },
    } as never);
    expect(s).toBe("Nama: A → B");
  });
  it("diff banyak field dipotong +n lainnya", () => {
    const s = summarizeHistory({
      before_snapshot: { a: 1, b: 1, c: 1, d: 1 },
      snapshot: { a: 2, b: 2, c: 2, d: 2 },
    } as never);
    expect(s).toContain("+1 lainnya");
  });
  it("tanpa before: ringkas dari nomor, lokasi, item", () => {
    const s = summarizeHistory({
      snapshot: {
        transfer_no: "SJ-1",
        from_location: "gudang",
        to_location: "cideng",
        items: [{ qty: 3 }, { qty: 2 }],
      },
    } as never);
    expect(s).toBe("SJ-1 · gudang → cideng · 2 baris · 5 pcs");
  });
  it("kosong kalau tak ada snapshot", () => {
    expect(summarizeHistory({} as never)).toBe("");
  });
});
