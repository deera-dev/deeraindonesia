import { describe, expect, it } from "vitest";
import {
  ageTone,
  BELUM_DIBAGIKAN,
  cardAgeDays,
  cardWarnaLabel,
  filterCards,
  groupByPenjahit,
  groupByStatus,
  groupCardsByKode,
  groupCardsByWarna,
  initials,
  jahitCardScanUrl,
  parseJahitQr,
  statusLabel,
} from "./utils";

describe("statusLabel", () => {
  it("memakai kata Di penjahit, Disetor, Selesai", () => {
    expect(statusLabel("ready_finishing")).toBe("Disetor");
    expect(statusLabel("belum_assign")).toBe("Di penjahit");
    expect(statusLabel("done")).toBe("Selesai");
  });
});

describe("groupByPenjahit", () => {
  it("Belum dibagikan di atas, lalu per penjahit urut nama, dengan total pcs", () => {
    const g = groupByPenjahit([
      { id: "1", karyawan_id: "k2", karyawan_nama: "Yanti", qty: 5 },
      { id: "2", karyawan_id: null, qty: 10 },
      { id: "3", karyawan_id: "k1", karyawan_nama: "Sri", qty: 20 },
      { id: "4", karyawan_id: "k1", karyawan_nama: "Sri", qty: 20 },
    ] as never);
    expect(g.map((x) => [x.key, x.nama, x.cards.length, x.totalQty])).toEqual([
      [BELUM_DIBAGIKAN, "Belum dibagikan", 1, 10],
      ["k1", "Sri", 2, 40],
      ["k2", "Yanti", 1, 5],
    ]);
  });
});

describe("umur kartu", () => {
  const now = new Date("2026-12-20T00:00:00Z");
  it("dihitung dari dibagikan, atau dari setor kalau sudah disetor", () => {
    expect(
      cardAgeDays(
        {
          status: "belum_assign",
          assigned_at: "2026-12-16T00:00:00Z",
          created_at: "2026-12-01T00:00:00Z",
        } as never,
        now,
      ),
    ).toBe(4);
    expect(
      cardAgeDays({ status: "belum_assign", created_at: "2026-12-01T00:00:00Z" } as never, now),
    ).toBe(19);
    expect(
      cardAgeDays(
        { status: "ready_finishing", moved_to_finishing_at: "2026-12-19T00:00:00Z" } as never,
        now,
      ),
    ).toBe(1);
    expect(cardAgeDays({ status: "belum_assign" } as never, now)).toBeNull();
  });
  it("warna umur: kuning lewat 14 hari, merah lewat 30", () => {
    expect(ageTone(14)).toBe("neutral");
    expect(ageTone(15)).toBe("warning");
    expect(ageTone(31)).toBe("danger");
    expect(ageTone(null)).toBe("neutral");
  });
  it("initials", () => {
    expect(initials("Sri Wahyuni")).toBe("SW");
    expect(initials("yanti")).toBe("Y");
    expect(initials(" ")).toBe("?");
  });
});

describe("groupByStatus", () => {
  const cards = [
    { id: "1", status: "belum_assign" },
    { id: "2", status: "on_progress" },
    { id: "3", status: "ready_finishing" },
    { id: "4", status: "on_progress" },
  ];

  it("mengelompokkan kartu ke 2 bucket (belum_assign/on_progress jadi belum_diterima)", () => {
    const groups = groupByStatus(cards as never);
    expect(groups.belum_diterima.map((c) => c.id)).toEqual(["1", "2", "4"]);
    expect(groups.ready_finishing.map((c) => c.id)).toEqual(["3"]);
  });

  it("array kosong/undefined tidak crash", () => {
    expect(groupByStatus([])).toEqual({ belum_diterima: [], ready_finishing: [] });
    expect(groupByStatus(undefined)).toEqual({ belum_diterima: [], ready_finishing: [] });
  });

  it("status tidak dikenal fallback ke belum_diterima (jaring pengaman data lama/rusak)", () => {
    const groups = groupByStatus([{ id: "x", status: "aneh" } as never]);
    expect(groups.belum_diterima.map((c) => c.id)).toEqual(["x"]);
  });
});

describe("parseJahitQr", () => {
  it("mengekstrak uuid dari teks hasil scan", () => {
    expect(parseJahitQr("11111111-2222-3333-4444-555555555555")).toBe(
      "11111111-2222-3333-4444-555555555555",
    );
  });

  it("mengekstrak uuid dari dalam URL kartu jahit (hasil scan orang luar)", () => {
    expect(parseJahitQr(jahitCardScanUrl("11111111-2222-3333-4444-555555555555"))).toBe(
      "11111111-2222-3333-4444-555555555555",
    );
  });

  it("mengembalikan null kalau tidak ada uuid di dalam teks", () => {
    expect(parseJahitQr("bukan-qr-kartu-jahit")).toBeNull();
    expect(parseJahitQr("")).toBeNull();
    expect(parseJahitQr(null)).toBeNull();
  });
});

describe("jahitCardScanUrl", () => {
  it("URL singkat /j/:id (dialihkan ke katalog umum dgn tracker kartu_jahit di sisi catalog)", () => {
    const url = jahitCardScanUrl("11111111-2222-3333-4444-555555555555");
    expect(url).toBe("https://deera.id/j/11111111-2222-3333-4444-555555555555");
  });

  it("encode card id yang punya karakter khusus", () => {
    const url = jahitCardScanUrl("a b/c");
    expect(url).toBe("https://deera.id/j/a%20b%2Fc");
  });
});

describe("cardWarnaLabel", () => {
  it("menampilkan '(tanpa warna)' untuk warna '_'", () => {
    expect(cardWarnaLabel("_")).toBe("(tanpa warna)");
  });

  it("menampilkan warna apa adanya kalau bukan '_'", () => {
    expect(cardWarnaLabel("HITAM")).toBe("HITAM");
  });
});

describe("filterCards", () => {
  const cards = [
    {
      kode_produk: "D-01-OSK",
      size: "Midi",
      warna: "HITAM",
      karyawan_nama: "Budi",
    },
    {
      kode_produk: "D-02-SFN",
      size: "Gamis",
      warna: "PUTIH",
      karyawan_nama: null,
    },
  ];

  it("mengembalikan semua kartu kalau search kosong", () => {
    expect(filterCards(cards as never, "")).toEqual(cards);
    expect(filterCards(cards as never, undefined)).toEqual(cards);
  });

  it("mencocokkan kode produk (case-insensitive)", () => {
    expect(filterCards(cards as never, "d-01")).toEqual([cards[0]]);
  });

  it("mengabaikan nama_produk dari data lama", () => {
    const lama = [{ ...cards[0], nama_produk: "Gamis Aisyah" }];
    expect(filterCards(lama as never, "aisyah")).toEqual([]);
  });

  it("mencocokkan nama penjahit", () => {
    expect(filterCards(cards as never, "budi")).toEqual([cards[0]]);
  });

  it("mencocokkan warna", () => {
    expect(filterCards(cards as never, "putih")).toEqual([cards[1]]);
  });

  it("tidak crash kalau karyawan_nama null", () => {
    expect(filterCards(cards as never, "xyz")).toEqual([]);
  });
});

describe("groupCardsByKode", () => {
  it("mengelompokkan kartu per kode_produk, urutan grup ikut kemunculan pertama", () => {
    const cards = [
      { id: "c1", kode_produk: "D-041-STL", size: "Midi", warna: "ABU" },
      { id: "c2", kode_produk: "D-042-LDN", size: "Midi", warna: "PINK" },
      { id: "c3", kode_produk: "D-041-STL", size: "Midi", warna: "MAROON" },
    ];
    const groups = groupCardsByKode(cards as never);
    expect(groups).toHaveLength(2);
    expect(groups[0].kode).toBe("D-041-STL");
    expect(groups[0].cards.map((c) => c.id)).toEqual(["c1", "c3"]);
    expect(groups[1].kode).toBe("D-042-LDN");
    expect(groups[1].cards.map((c) => c.id)).toEqual(["c2"]);
  });

  it("mempertahankan urutan asli kartu di dalam tiap grup (tidak di-sort ulang)", () => {
    const cards = [
      { id: "c1", kode_produk: "D-01", warna: "A" },
      { id: "c2", kode_produk: "D-01", warna: "B" },
      { id: "c3", kode_produk: "D-01", warna: "C" },
    ];
    const groups = groupCardsByKode(cards as never);
    expect(groups).toHaveLength(1);
    expect(groups[0].cards.map((c) => c.id)).toEqual(["c1", "c2", "c3"]);
  });

  it("array kosong -> array grup kosong", () => {
    expect(groupCardsByKode([])).toEqual([]);
  });

  it("default param -> [] kalau dipanggil tanpa argumen", () => {
    expect(groupCardsByKode(undefined as never)).toEqual([]);
  });

  it("grup hanya membawa kode, nama_produk dari data lama tidak ikut", () => {
    const cards = [{ id: "c1", kode_produk: "D-01", nama_produk: "Gamis A", qty: 2 }];
    expect(groupCardsByKode(cards as never)).toEqual([{ kode: "D-01", cards, totalQty: 2 }]);
  });

  it("menghitung totalQty per grup (jumlah qty semua kartu di kode itu)", () => {
    const cards = [
      { id: "c1", kode_produk: "D-01", qty: 5 },
      { id: "c2", kode_produk: "D-01", qty: 3 },
      { id: "c3", kode_produk: "D-02", qty: 7 },
    ];
    const groups = groupCardsByKode(cards as never);
    expect(groups.find((g) => g.kode === "D-01")!.totalQty).toBe(8);
    expect(groups.find((g) => g.kode === "D-02")!.totalQty).toBe(7);
  });

  it("qty non-numerik/undefined dianggap 0 di totalQty", () => {
    const cards = [{ id: "c1", kode_produk: "D-01" }];
    expect(groupCardsByKode(cards as never)[0].totalQty).toBe(0);
  });
});

describe("groupCardsByWarna", () => {
  it("menggabung kartu per kode dan warna dengan daftar ukuran", () => {
    const rows = groupCardsByWarna([
      { id: "a", kode_produk: "D-07", size: "Gamis", warna: "HITAM", qty: 20 },
      { id: "b", kode_produk: "D-07", size: "Midi", warna: "HITAM", qty: 5 },
      { id: "c", kode_produk: "D-07", size: "Gamis", warna: "MERAH", qty: 10 },
    ] as never);
    expect(rows.map((r) => [r.warna, r.sizes, r.totalQty, r.cards.length])).toEqual([
      ["HITAM", ["Gamis", "Midi"], 25, 2],
      ["MERAH", ["Gamis"], 10, 1],
    ]);
  });
});
