import { describe, expect, it } from "vitest";
import type { Pengiriman } from "./schema";
import {
  fmtDate,
  fmtDateTime,
  fmtPhone,
  isPenerimaLengkap,
  mmToPx,
  PAPER_WIDTHS_MM,
  previousReceivers,
} from "./utils";

describe("fmtDate", () => {
  it("format tanggal Indonesia lengkap", () => {
    expect(fmtDate("2026-08-24")).toBe("24 Agustus 2026");
  });

  it("mengembalikan '-' utk input kosong/null", () => {
    expect(fmtDate(null)).toBe("-");
    expect(fmtDate("")).toBe("-");
  });

  it("mengembalikan '-' utk format tidak valid", () => {
    expect(fmtDate("bukan-tanggal")).toBe("-");
  });

  it("TIDAK bergeser hari akibat timezone (parse manual, bukan new Date(iso) langsung)", () => {
    expect(fmtDate("2026-01-01")).toBe("01 Januari 2026");
    expect(fmtDate("2026-12-31")).toBe("31 Desember 2026");
  });
});

describe("fmtDateTime", () => {
  it("mengembalikan '-' utk input kosong", () => {
    expect(fmtDateTime(null)).toBe("-");
  });

  it("format tanggal+jam (tidak melempar utk ISO valid)", () => {
    expect(() => fmtDateTime("2026-08-24T10:30:00Z")).not.toThrow();
    expect(fmtDateTime("2026-08-24T10:30:00Z")).not.toBe("-");
  });
});

describe("PAPER_WIDTHS_MM", () => {
  it("punya opsi 78mm dan 100mm", () => {
    expect(PAPER_WIDTHS_MM["78"]).toBeDefined();
    expect(PAPER_WIDTHS_MM["100"]).toBeDefined();
    expect(PAPER_WIDTHS_MM["78"].label).toBe("78mm");
    expect(PAPER_WIDTHS_MM["100"].label).toBe("100mm");
  });
});

describe("mmToPx", () => {
  it("konversi mm ke px pakai standar CSS 96dpi (96/25.4 px per mm)", () => {
    expect(mmToPx(25.4)).toBe(96);
  });

  it("78mm -> ~295px", () => {
    expect(mmToPx(78)).toBe(Math.round(78 * (96 / 25.4)));
  });

  it("100mm -> ~378px", () => {
    expect(mmToPx(100)).toBe(Math.round(100 * (96 / 25.4)));
  });

  it("menerima input string (dari value tab paper width)", () => {
    expect(mmToPx("78")).toBe(mmToPx(78));
  });
});

describe("isPenerimaLengkap", () => {
  const lengkap = { nama: "Budi", no_hp: "0812", alamat: "Jl. A", ekspedisi_biasa: "JNE" };

  it("true kalau nama+no_hp+alamat+ekspedisi_biasa semua terisi", () => {
    expect(isPenerimaLengkap(lengkap)).toBe(true);
  });

  it("false kalau salah satu field kosong/null/whitespace", () => {
    expect(isPenerimaLengkap({ ...lengkap, no_hp: null })).toBe(false);
    expect(isPenerimaLengkap({ ...lengkap, no_hp: "" })).toBe(false);
    expect(isPenerimaLengkap({ ...lengkap, alamat: "   " })).toBe(false);
    expect(isPenerimaLengkap({ ...lengkap, ekspedisi_biasa: undefined })).toBe(false);
    expect(isPenerimaLengkap({ ...lengkap, nama: "" })).toBe(false);
  });

  it("false utk null/undefined", () => {
    expect(isPenerimaLengkap(null)).toBe(false);
    expect(isPenerimaLengkap(undefined)).toBe(false);
  });
});

describe("previousReceivers", () => {
  const kirim = (over: Partial<Pengiriman>) =>
    ({ pelanggan_id: null, nama_ekspedisi: "JNE", ...over }) as Pengiriman;

  it("lists each receiver once with the details used last, newest first", () => {
    const list = [
      kirim({ tanggal: "2026-12-01", nama_penerima: "BUDI", alamat: "LAMA" }),
      kirim({ tanggal: "2026-12-20", nama_penerima: "budi ", alamat: "BARU" }),
      kirim({ tanggal: "2026-12-25", nama_penerima: "SARI", pelanggan_id: "p7" }),
    ];
    expect(previousReceivers(list)).toMatchObject([
      { id: "p7", nama: "SARI", ekspedisi_biasa: "JNE" },
      { id: null, nama: "budi", alamat: "BARU" },
    ]);
  });
});

describe("fmtPhone", () => {
  it.each([
    ["081200000000", "0812-0000-0000"],
    ["+62 812-0000-0000", "0812-0000-0000"],
    ["08120000000", "0812-0000-000"],
    ["0811000000", "0811-000-000"],
    ["0211234567", "0211234567"],
    ["081200000000 / 081300000000", "081200000000 / 081300000000"],
    ["0812 (IBU AYU)", "0812 (IBU AYU)"],
    [null, ""],
  ])("%s → %s", (raw, shown) => {
    expect(fmtPhone(raw)).toBe(shown);
  });
});
