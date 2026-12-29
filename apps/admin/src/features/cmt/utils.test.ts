import { describe, expect, it } from "vitest";
import {
  bisaDikirimCmt,
  buildInvoiceCmt,
  buildInvoiceCmtName,
  buildInvoiceCmtSpec,
  buildSuratJalanCmtName,
  buildSuratJalanCmtSpec,
  calcKasbonOutstandingByVendor,
  calcTotalBersihKirim,
  calcTotalUpahKirim,
  calcTotalUpahSetoranFull,
  daysLate,
  findCmtVendor,
  groupCardsByKodeSizeWarna,
  groupKirimByNo,
  groupRowsByKode,
  isKirimDibayar,
  kartuDiPenjahit,
  kirimGroupStatus,
  kodeDenganPotongan,
  latestUpahByVendor,
  mergeCmtVendors,
  newBahanItem,
  nextUpahDariVendor,
  tabOfGroup,
  vendorsByRecent,
} from "./utils";

describe("newBahanItem", () => {
  it("newBahanItem returns blank fields, satuan default yard", () => {
    expect(newBahanItem()).toEqual({ nama_bahan: "", kode_bahan: "", satuan: "yard", jumlah: "" });
  });
});

describe("groupCardsByKodeSizeWarna", () => {
  it("kosong -> []", () => {
    expect(groupCardsByKodeSizeWarna([])).toEqual([]);
  });

  it("satu kartu -> satu grup, qty & cardIds dari kartu itu", () => {
    const cards = [
      {
        id: "c1",
        kode_produk: "D-01",
        size: "Midi",
        warna: "HITAM",
        qty: 10,
      },
    ];
    expect(groupCardsByKodeSizeWarna(cards)).toEqual([
      {
        kode_produk: "D-01",
        size: "Midi",
        warna: "HITAM",
        qty: 10,
        cardIds: ["c1"],
      },
    ]);
  });

  it("dua kartu kombinasi kode+size+warna sama -> digabung, qty dijumlah, cardIds digabung", () => {
    const cards = [
      {
        id: "c1",
        kode_produk: "D-01",
        size: "Midi",
        warna: "HITAM",
        qty: 10,
      },
      {
        id: "c2",
        kode_produk: "D-01",
        size: "Midi",
        warna: "HITAM",
        qty: 4,
      },
    ];
    const groups = groupCardsByKodeSizeWarna(cards);
    expect(groups).toHaveLength(1);
    expect(groups[0].qty).toBe(14);
    expect(groups[0].cardIds).toEqual(["c1", "c2"]);
  });

  it("kombinasi kode+size+warna beda -> grup terpisah, urutan sesuai kemunculan pertama", () => {
    const cards = [
      { id: "c1", kode_produk: "D-01", size: "Midi", warna: "HITAM", qty: 10 },
      { id: "c2", kode_produk: "D-01", size: "Gamis", warna: "MERAH", qty: 3 },
    ];
    const groups = groupCardsByKodeSizeWarna(cards as never);
    expect(groups).toHaveLength(2);
    expect(groups.map((g) => g.size)).toEqual(["Midi", "Gamis"]);
  });
});

describe("kirimGroupStatus", () => {
  it("kosong -> dikirim (fallback)", () => {
    expect(kirimGroupStatus([])).toBe("dikirim");
  });
  it("semua batal -> batal", () => {
    expect(kirimGroupStatus([{ status: "batal" } as never, { status: "batal" } as never])).toBe(
      "batal",
    );
  });
  it("ada yang dikirim -> dikirim (prioritas tertinggi)", () => {
    expect(kirimGroupStatus([{ status: "selesai" } as never, { status: "dikirim" } as never])).toBe(
      "dikirim",
    );
  });
  it("tidak ada dikirim, ada setor -> setor", () => {
    expect(kirimGroupStatus([{ status: "selesai" } as never, { status: "setor" } as never])).toBe(
      "setor",
    );
  });
  it("semua selesai (atau selesai+batal) -> selesai", () => {
    expect(kirimGroupStatus([{ status: "selesai" } as never, { status: "batal" } as never])).toBe(
      "selesai",
    );
  });
});

describe("groupKirimByNo", () => {
  it("kosong -> []", () => {
    expect(groupKirimByNo([])).toEqual([]);
  });

  it("mengelompokkan baris per kirim_no, hitung totalQtyKirim/totalQtySetor", () => {
    const rows = [
      {
        id: "r1",
        kirim_no: "CMT-1",
        nama_vendor: "Vendor A",
        tanggal_kirim: "2026-11-18",
        estimasi_selesai: null,
        tanggal_setor: null,
        harga_upah: 7000,
        status: "dikirim",
        size: "Midi",
        warna: "HITAM",
        qty: 10,
        qty_setor: null,
      },
      {
        id: "r2",
        kirim_no: "CMT-1",
        nama_vendor: "Vendor A",
        tanggal_kirim: "2026-11-18",
        estimasi_selesai: null,
        tanggal_setor: null,
        harga_upah: 7000,
        status: "dikirim",
        size: "Gamis",
        warna: "MERAH",
        qty: 5,
        qty_setor: null,
      },
    ];
    const groups = groupKirimByNo(rows as never);
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({
      kirimNo: "CMT-1",
      namaVendor: "Vendor A",
      status: "dikirim",
      totalQtyKirim: 15,
      totalQtySetor: 0,
    });
    expect(groups[0].rows).toHaveLength(2);
  });

  it("dua kirim_no berbeda -> dua grup terpisah, urutan sesuai kemunculan pertama", () => {
    const rows = [
      {
        id: "r1",
        kirim_no: "CMT-1",
        nama_vendor: "Vendor A",
        qty: 10,
        qty_setor: 10,
        status: "setor",
      },
      {
        id: "r2",
        kirim_no: "CMT-2",
        nama_vendor: "Vendor B",
        qty: 5,
        qty_setor: null,
        status: "dikirim",
      },
    ];
    const groups = groupKirimByNo(rows as never);
    expect(groups.map((g) => g.kirimNo)).toEqual(["CMT-1", "CMT-2"]);
  });

  it("gajiCmtId diambil dari baris mana pun yang terisi", () => {
    const rows = [
      { id: "r1", kirim_no: "CMT-1", status: "selesai", gaji_cmt_id: null },
      { id: "r2", kirim_no: "CMT-1", status: "selesai", gaji_cmt_id: "gc-1" },
    ];
    expect(groupKirimByNo(rows as never)[0].gajiCmtId).toBe("gc-1");
  });

  it("dibayarLangsung true hanya kalau SEMUA baris non-batal sudah dibayar_langsung", () => {
    const semuaDibayar = [
      { id: "r1", kirim_no: "CMT-1", status: "selesai", dibayar_langsung: true },
      { id: "r2", kirim_no: "CMT-1", status: "selesai", dibayar_langsung: true },
    ];
    expect(groupKirimByNo(semuaDibayar as never)[0].dibayarLangsung).toBe(true);

    const campur = [
      { id: "r1", kirim_no: "CMT-2", status: "selesai", dibayar_langsung: true },
      { id: "r2", kirim_no: "CMT-2", status: "selesai", dibayar_langsung: false },
    ];
    expect(groupKirimByNo(campur as never)[0].dibayarLangsung).toBe(false);

    // baris 'batal' diabaikan dari pengecekan -- tidak ikut digaji.
    const adaBatal = [
      { id: "r1", kirim_no: "CMT-3", status: "selesai", dibayar_langsung: true },
      { id: "r2", kirim_no: "CMT-3", status: "batal", dibayar_langsung: false },
    ];
    expect(groupKirimByNo(adaBatal as never)[0].dibayarLangsung).toBe(true);
  });
});

describe("calcTotalUpahSetoranFull", () => {
  it("total qty x harga", () => {
    expect(calcTotalUpahSetoranFull([{ qty: 5 } as never, { qty: 3 } as never], 10000)).toBe(80000);
  });
  it("items kosong -> 0", () => {
    expect(calcTotalUpahSetoranFull([], 10000)).toBe(0);
  });
  it("qty/harga string -> tetap dihitung angka", () => {
    expect(calcTotalUpahSetoranFull([{ qty: "5" } as never], "10000")).toBe(50000);
  });
});

describe("groupRowsByKode", () => {
  it("kosong -> []", () => {
    expect(groupRowsByKode([])).toEqual([]);
  });

  it("satu kode, beberapa warna -> satu grup, totalQty dijumlah", () => {
    const rows = [
      { kode_produk: "D-01", size: "Midi", warna: "HITAM", qty: 10 },
      { kode_produk: "D-01", size: "Midi", warna: "PUTIH", qty: 4 },
    ];
    const groups = groupRowsByKode(rows);
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ kode: "D-01", totalQty: 14 });
    expect(groups[0].rows).toHaveLength(2);
  });

  it("dua kode berbeda -> dua grup terpisah, urutan sesuai kemunculan pertama", () => {
    const rows = [
      { kode_produk: "D-02", size: "Gamis", warna: "MERAH", qty: 3 },
      { kode_produk: "D-01", size: "Midi", warna: "HITAM", qty: 10 },
    ];
    const groups = groupRowsByKode(rows as never);
    expect(groups.map((g) => g.kode)).toEqual(["D-02", "D-01"]);
  });
});

describe("buildSuratJalanCmtName", () => {
  it("menggabungkan CMT, nama vendor, dan SEMUA kode produk (bukan cuma yang pertama)", () => {
    expect(
      buildSuratJalanCmtName("Vendor Jaya", [{ kode: "D-07-OSK" }, { kode: "D-12-SFN" }]),
    ).toBe("CMT Vendor Jaya - D-07-OSK, D-12-SFN - Deera Indonesia");
  });
  it("satu kode saja", () => {
    expect(buildSuratJalanCmtName("Vendor Jaya", [{ kode: "D-07-OSK" }])).toBe(
      "CMT Vendor Jaya - D-07-OSK - Deera Indonesia",
    );
  });
  it("nama vendor kosong -> dilewati, tetap ada kode", () => {
    expect(buildSuratJalanCmtName("", [{ kode: "D-07-OSK" }])).toBe(
      "CMT - D-07-OSK - Deera Indonesia",
    );
  });
  it("kodeGroups kosong/undefined -> dilewati, tetap ada nama vendor", () => {
    expect(buildSuratJalanCmtName("Vendor Jaya", [])).toBe("CMT Vendor Jaya - Deera Indonesia");
    expect(buildSuratJalanCmtName("Vendor Jaya", undefined)).toBe(
      "CMT Vendor Jaya - Deera Indonesia",
    );
  });
  it("nama dan kode kosong -> tetap valid, cuma CMT - Deera Indonesia", () => {
    expect(buildSuratJalanCmtName("", [])).toBe("CMT - Deera Indonesia");
  });
});

describe("calcTotalUpahKirim", () => {
  it("pakai qty kirim kalau belum disetor (qty_setor null)", () => {
    const group = {
      hargaUpah: 7000,
      rows: [
        { qty: 10, qty_setor: null },
        { qty: 5, qty_setor: null },
      ],
    };
    expect(calcTotalUpahKirim(group as never)).toBe(105000);
  });

  it("pakai qty_setor kalau sudah disetor (angka betulan, bukan rencana kirim)", () => {
    const group = { hargaUpah: 7000, rows: [{ qty: 10, qty_setor: 8 }] };
    expect(calcTotalUpahKirim(group as never)).toBe(56000);
  });

  it("hargaUpah 0 -> total 0", () => {
    expect(
      calcTotalUpahKirim({ hargaUpah: 0, rows: [{ qty: 10, qty_setor: null } as never] } as never),
    ).toBe(0);
  });

  it("rows kosong/undefined -> 0, tidak crash", () => {
    expect(calcTotalUpahKirim({ hargaUpah: 7000, rows: [] } as never)).toBe(0);
    expect(calcTotalUpahKirim({ hargaUpah: 7000 } as never)).toBe(0);
  });
});

describe("calcTotalBersihKirim", () => {
  const group = { hargaUpah: 7000, rows: [{ qty: 10, qty_setor: null }] };

  it("tanpa kasbon outstanding -> totalBersih = totalModal", () => {
    expect(calcTotalBersihKirim(group as never, 0)).toEqual({
      totalModal: 70000,
      kasbonDipakai: 0,
      totalBersih: 70000,
    });
  });

  it("kasbon outstanding lebih kecil dari totalModal -> dipotong penuh", () => {
    expect(calcTotalBersihKirim(group as never, 20000)).toEqual({
      totalModal: 70000,
      kasbonDipakai: 20000,
      totalBersih: 50000,
    });
  });

  it("kasbon outstanding lebih besar dari totalModal -> dipotong maksimal sebesar totalModal, tidak sampai minus", () => {
    expect(calcTotalBersihKirim(group as never, 999999)).toEqual({
      totalModal: 70000,
      kasbonDipakai: 70000,
      totalBersih: 0,
    });
  });

  it("kasbon outstanding diabaikan kalau default (tidak dikirim)", () => {
    expect(calcTotalBersihKirim(group as never)).toEqual({
      totalModal: 70000,
      kasbonDipakai: 0,
      totalBersih: 70000,
    });
  });
});

describe("calcKasbonOutstandingByVendor", () => {
  it("kosong -> {}", () => {
    expect(calcKasbonOutstandingByVendor([])).toEqual({});
    expect(calcKasbonOutstandingByVendor(undefined)).toEqual({});
  });

  it("jumlahkan sisa per vendor, lewati yang sudah lunas", () => {
    const rows = [
      { nama_vendor: "Pak Erik", sisa: 100000, status: "belum" },
      { nama_vendor: "Pak Erik", sisa: 50000, status: "belum" },
      { nama_vendor: "Pak Erik", sisa: 0, status: "lunas" },
      { nama_vendor: "Pak Wiwit", sisa: 200000, status: "belum" },
    ];
    expect(calcKasbonOutstandingByVendor(rows as never)).toEqual({
      "Pak Erik": 150000,
      "Pak Wiwit": 200000,
    });
  });
});

describe("isKirimDibayar", () => {
  it("dibayarLangsung true -> dianggap dibayar, tanpa perlu cek finalizedGajiCmtIds", () => {
    expect(isKirimDibayar({ dibayarLangsung: true, gajiCmtId: null }, new Set())).toBe(true);
  });

  it("gajiCmtId ada tapi gajian-nya BELUM final -> belum dianggap dibayar", () => {
    expect(isKirimDibayar({ dibayarLangsung: false, gajiCmtId: "gc-1" }, new Set())).toBe(false);
  });

  it("gajiCmtId ada dan gajian-nya SUDAH final -> dianggap dibayar", () => {
    expect(isKirimDibayar({ dibayarLangsung: false, gajiCmtId: "gc-1" }, new Set(["gc-1"]))).toBe(
      true,
    );
  });

  it("tidak ada gajiCmtId & tidak dibayarLangsung -> belum dibayar", () => {
    expect(isKirimDibayar({ dibayarLangsung: false, gajiCmtId: null }, new Set())).toBe(false);
  });
});

describe("buildInvoiceCmtName", () => {
  it("diawali 'Invoice' lalu nama surat jalan CMT", () => {
    expect(buildInvoiceCmtName("Pak Ebot", [{ kode: "D-112-TEN" }])).toBe(
      "Invoice CMT Pak Ebot - D-112-TEN - Deera Indonesia",
    );
  });
});

describe("buildInvoiceCmt", () => {
  const GROUP = (o = {}) => ({
    kirimNo: "CMT-1",
    namaVendor: "Pak Ebot",
    hargaUpah: 26000,
    rows: [
      {
        id: "r1",
        kode_produk: "D-112-TEN",
        size: "Midi",
        warna: "HITAM",
        qty: 14,
        qty_setor: 13,
        status: "setor",
      },
      {
        id: "r2",
        kode_produk: "D-112-TEN",
        size: "Midi",
        warna: "PUTIH",
        qty: 12,
        qty_setor: null,
        status: "dikirim",
      },
      {
        id: "r3",
        kode_produk: "D-112-TEN",
        size: "Midi",
        warna: "PINK",
        qty: 5,
        qty_setor: null,
        status: "batal",
      },
    ],
    ...o,
  });

  it("pakai qty setor kalau ada, qty kirim kalau belum, baris batal tidak dihitung", () => {
    const inv = buildInvoiceCmt(GROUP({}) as never);
    expect(inv.lines.map((l) => [l.id, l.qty, l.subtotal])).toEqual([
      ["r1", 13, 338000],
      ["r2", 12, 312000],
    ]);
    expect(inv.totalQty).toBe(25);
    expect(inv.totalModal).toBe(650000);
    expect(inv.adaPerkiraan).toBe(true);
    expect(inv.kasbonDipakai).toBe(0);
    expect(inv.totalTransfer).toBe(650000);
    expect(inv.sisaKasbonSetelah).toBe(0);
  });

  it("belum dibayar: kasbon vendor yang belum lunas dipotong, sisanya tercatat", () => {
    const kasbon = [
      { nama_vendor: "Pak Ebot", sisa: 100000, status: "belum" },
      { nama_vendor: "Pak Ebot", sisa: 50000, status: "belum" },
      { nama_vendor: "Pak Ebot", sisa: 0, status: "lunas" },
      { nama_vendor: "Vendor Lain", sisa: 999000, status: "belum" },
    ];
    const inv = buildInvoiceCmt(GROUP({}) as never, kasbon as never);
    expect(inv.kasbonDipakai).toBe(150000);
    expect(inv.totalTransfer).toBe(500000);
    expect(inv.sisaKasbonSetelah).toBe(0);
    expect(inv.dibayar).toBe(false);
  });

  it("belum dibayar: kasbon lebih besar dari upah dipotong maksimal sebesar upah", () => {
    const kasbon = [{ nama_vendor: "Pak Ebot", sisa: 800000, status: "belum" }];
    const inv = buildInvoiceCmt(GROUP({}) as never, kasbon as never);
    expect(inv.kasbonDipakai).toBe(650000);
    expect(inv.totalTransfer).toBe(0);
    expect(inv.sisaKasbonSetelah).toBe(150000);
  });

  it("sudah dibayar: kasbon dipotong diambil dari riwayat potongan kirim ini", () => {
    const kasbon = [
      {
        nama_vendor: "Pak Ebot",
        sisa: 0,
        status: "lunas",
        riwayat_potongan: [
          { kirim_no: "CMT-0", jumlah: 20000 },
          { kirim_no: "CMT-1", jumlah: 30000 },
        ],
      },
      { nama_vendor: "Pak Ebot", sisa: 40000, status: "belum", riwayat_potongan: [] },
    ];
    const inv = buildInvoiceCmt(
      GROUP({ dibayarLangsungAt: "2026-12-14T03:00:00Z" }) as never,
      kasbon as never,
      {
        dibayar: true,
      },
    );
    expect(inv.kasbonDipakai).toBe(30000);
    expect(inv.totalTransfer).toBe(620000);
    expect(inv.sisaKasbonSetelah).toBe(40000);
    expect(inv.dibayar).toBe(true);
    expect(inv.tanggalBayar).toBe("2026-12-14T03:00:00Z");
  });

  it("semua baris sudah disetor -> bukan perkiraan", () => {
    const inv = buildInvoiceCmt(
      GROUP({
        rows: [
          {
            id: "r1",
            kode_produk: "A",
            size: "Midi",
            warna: "_",
            qty: 10,
            qty_setor: 9,
            status: "selesai",
          },
        ],
      }) as never,
    );
    expect(inv.adaPerkiraan).toBe(false);
    expect(inv.totalModal).toBe(234000);
  });
});

describe("mergeCmtVendors", () => {
  it("gabung vendor tersimpan + nama lama, tanpa duplikat (abaikan huruf besar/spasi), urut nama", () => {
    const result = mergeCmtVendors(
      [{ nama: "Pak Ebot", lokasi: "Cideng" }],
      ["pak ebot ", "Bu Ani", "", null, "Bu Ani"],
    );
    expect(result).toEqual([
      { nama: "Bu Ani", lokasi: null, upahTerakhir: null },
      { nama: "Pak Ebot", lokasi: "Cideng", upahTerakhir: null },
    ]);
  });

  it("input kosong/null -> array kosong", () => {
    expect(mergeCmtVendors(null, undefined)).toEqual([]);
  });

  it("lokasi kosong jadi null", () => {
    expect(mergeCmtVendors([{ nama: "A", lokasi: "" }], [])).toEqual([
      { nama: "A", lokasi: null, upahTerakhir: null },
    ]);
  });
});

describe("findCmtVendor", () => {
  const vendors = [{ nama: "Pak Ebot", lokasi: "Cideng" }];
  it("cocok tanpa peduli huruf besar & spasi", () => {
    expect(findCmtVendor(vendors as never, "  PAK EBOT ")).toEqual(vendors[0]);
  });
  it("tidak ketemu / nama kosong -> null", () => {
    expect(findCmtVendor(vendors as never, "Bu Ani")).toBeNull();
    expect(findCmtVendor(vendors as never, "")).toBeNull();
    expect(findCmtVendor(null, "Pak Ebot")).toBeNull();
  });
});

describe("latestUpahByVendor / upahTerakhir", () => {
  const rows = [
    { nama_vendor: "Pak Ebot", harga_upah: 25000, created_at: "2026-12-01T00:00:00Z" },
    { nama_vendor: "pak ebot", harga_upah: 27000, created_at: "2026-12-10T00:00:00Z" },
    { nama_vendor: "Pak Ebot", harga_upah: 0, created_at: "2026-12-12T00:00:00Z" },
    { nama_vendor: "Bu Ani", harga_upah: 30000, created_at: "2026-11-01T00:00:00Z" },
  ];

  it("ambil upah terbaru yang > 0 per vendor (abaikan huruf besar)", () => {
    const m = latestUpahByVendor(rows);
    expect(m.get("pak ebot")).toBe(27000);
    expect(m.get("bu ani")).toBe(30000);
  });

  it("mergeCmtVendors menempelkan upahTerakhir ke vendor", () => {
    const vendors = mergeCmtVendors([], ["Pak Ebot", "Bu Ani", "Mang Udin"], rows);
    expect(vendors).toEqual([
      { nama: "Bu Ani", lokasi: null, upahTerakhir: 30000 },
      { nama: "Mang Udin", lokasi: null, upahTerakhir: null },
      { nama: "Pak Ebot", lokasi: null, upahTerakhir: 27000 },
    ]);
  });
});

describe("nextUpahDariVendor", () => {
  const kosong = { hargaUpah: "", otomatis: false };
  it("upah kosong + vendor punya upah terakhir -> terisi otomatis", () => {
    expect(nextUpahDariVendor(kosong, { upahTerakhir: 25000 })).toEqual({
      hargaUpah: "25000",
      otomatis: true,
    });
  });
  it("upah diketik manual -> tidak ditimpa", () => {
    const manual = { hargaUpah: "20000", otomatis: false };
    expect(nextUpahDariVendor(manual, { upahTerakhir: 25000 })).toBe(manual);
  });
  it("ganti ke vendor lain -> upah otomatis ikut ganti", () => {
    const auto = { hargaUpah: "25000", otomatis: true };
    expect(nextUpahDariVendor(auto, { upahTerakhir: 30000 })).toEqual({
      hargaUpah: "30000",
      otomatis: true,
    });
  });
  it("ganti ke vendor baru tanpa upah -> upah otomatis dikosongkan", () => {
    const auto = { hargaUpah: "25000", otomatis: true };
    expect(nextUpahDariVendor(auto, null)).toEqual(kosong);
    expect(nextUpahDariVendor(kosong, null)).toBe(kosong);
  });
});

describe("buildSuratJalanCmtSpec", () => {
  const group = {
    kirimNo: "CMT-1",
    namaVendor: "Pak Gimung",
    tanggalKirim: "2026-11-19",
    estimasiSelesai: "2026-11-26",
    rows: [
      { kode_produk: "A", size: "Midi", warna: "PUTIH", qty: 3, catatan: "Cepat" },
      { kode_produk: "A", size: "Gamis", warna: "_", qty: "2" },
      { kode_produk: "B", size: null, warna: "", qty: null },
    ],
  };

  it("isi sama dengan surat jalan CMT lama", () => {
    const s = buildSuratJalanCmtSpec(group as never);
    expect(s.no).toBe("CMT-1");
    expect(s.subtitle).toBe("Potongan ke CMT · CMT-1");
    expect(s.boxes[0]).toEqual({ title: "VENDOR (PENERIMA)", lines: ["Pak Gimung"] });
    expect(s.boxes[1].lines[1]).toMatch(/^Estimasi selesai: /);
    expect(s.note).toEqual({ title: "KETERANGAN", text: "Cepat" });
    expect(s.rows[0]).toEqual({ group: "A", right: "5 pcs" });
    expect(s.rows[1].cells).toEqual({ size: "    MIDI", warna: "PUTIH", qty: "3" });
    expect((s.rows as any)[2].cells.warna).toBe("—");
    expect(s.rows[4].cells).toEqual({ size: "    ", warna: "—", qty: "0" });
    expect(s.total.value).toBe("5 pcs");
    expect(s.totalQty).toBe(5);
    expect(s.signatures).toEqual([
      { title: "Pengirim", name: "DEERA INDONESIA" },
      { title: "Penerima", name: "PAK GIMUNG" },
    ]);
  });

  it("tanpa estimasi, catatan dan vendor", () => {
    const s = buildSuratJalanCmtSpec({
      kirimNo: "X",
      namaVendor: null,
      tanggalKirim: null,
      rows: undefined,
    } as never);
    expect(s.boxes[0].lines).toEqual(["-"]);
    expect(s.boxes[1].lines).toEqual(["-", null]);
    expect(s.note).toBeNull();
    expect(s.rows).toEqual([]);
    expect(s.signatures[1].name).toBe("");
  });
});

describe("buildInvoiceCmtSpec", () => {
  const group = {
    kirimNo: "CMT-9",
    namaVendor: "Pak Ebot",
    tanggalKirim: "2026-12-10",
    tanggalSetor: "2026-12-13",
    hargaUpah: 26000,
    rows: [
      {
        id: "1",
        kode_produk: "A",
        size: "Midi",
        warna: "HITAM",
        qty: 14,
        qty_setor: 14,
        catatan: "Rapi",
      },
      { id: "2", kode_produk: "A", size: "Midi", warna: "_", qty: 12, qty_setor: null },
    ],
  };
  const today = new Date(2026, 11, 26);

  it("angka sama dengan invoice lama, kasbon jadi Sudah dibayar", () => {
    const kasbon = [{ nama_vendor: "Pak Ebot", sisa: 1000000, status: "belum" }];
    const inv = buildInvoiceCmt(group as never, kasbon as never);
    const s = buildInvoiceCmtSpec(group as never, inv, today);
    expect(s.no).toBe("INV-CMT-9");
    expect(s.title).toBe("INVOICE");
    expect(s.badge).toEqual({ label: "BELUM DIBAYAR", tone: "pending" });
    expect(s.boxes[0].lines).toEqual(["Pak Ebot", "No. kirim: CMT-9"]);
    expect(s.boxes[1].lines[0]).toEqual(["Invoice", "26 Desember 2026"]);
    expect(s.boxes[1].lines[2]).toEqual(["Setor", "13 Desember 2026"]);
    expect(s.note).toEqual({ title: "KETERANGAN", text: "Rapi" });
    expect(s.rows[0]).toEqual({ group: "A", right: "Rp 676.000", extra: { qty: "26 pcs" } });
    expect(s.rows[1].cells).toEqual({
      size: "    MIDI",
      warna: "HITAM",
      qty: "14",
      subtotal: "Rp 364.000",
    });
    expect(s.rows[2].cells).toMatchObject({ warna: "—", qty: "12*" });
    expect(s.total).toEqual({ label: "TOTAL UPAH (26 pcs × Rp 26.000)", value: "Rp 676.000" });
    expect(s.summary).toEqual([
      { label: "Sudah dibayar", value: "-Rp 676.000", tone: "minus" },
      { label: "Total akan ditransfer", value: "Rp 0", tone: "strong" },
    ]);
    expect(s.footnotes).toEqual([
      "* Belum disetor, memakai jumlah kirim (perkiraan).",
      "Sisa sudah dibayar: Rp 324.000 (dipotong di invoice berikutnya)",
    ]);
    expect(s.signatures).toEqual([{ title: "Hormat kami", name: "DEERA INDONESIA" }]);
  });

  it("lunas tanpa kasbon, tanpa tanggal setor dan catatan", () => {
    const g = {
      ...group,
      tanggalSetor: null,
      dibayarLangsungAt: "2026-12-14T03:00:00Z",
      rows: [{ ...group.rows[0], catatan: null }],
    };
    const s = buildInvoiceCmtSpec(
      g as never,
      buildInvoiceCmt(g as never, [], { dibayar: true }),
      today,
    );
    expect(s.badge).toEqual({ label: "LUNAS · 14 Desember 2026", tone: "approved" });
    expect(s.boxes[1].lines[2]).toBeNull();
    expect(s.note).toBeNull();
    expect(s.summary).toEqual([{ label: "Total ditransfer", value: "Rp 364.000", tone: "strong" }]);
    expect(s.footnotes).toEqual([]);
  });

  it("lunas tanpa tanggal bayar dan tanpa nama vendor", () => {
    const g = { ...group, namaVendor: "", rows: [] };
    const s = buildInvoiceCmtSpec(g, buildInvoiceCmt(g as never, [], { dibayar: true }), today);
    expect(s.badge!.label).toBe("LUNAS");
    expect(s.boxes[0].lines[0]).toBe("-");
  });
});

describe("bisaDikirimCmt", () => {
  it.each([
    [{}, true],
    [{ status: "belum_assign" }, true],
    [{ status: "ready_finishing" }, false],
    [{ status: "done" }, false],
  ])("%o -> %s", (card, expected) => {
    expect(bisaDikirimCmt(card)).toBe(expected);
  });
});

describe("tabOfGroup", () => {
  it.each([
    ["dikirim", false, "vendor"],
    ["setor", false, "bayar"],
    ["selesai", false, "bayar"],
    ["setor", true, "selesai"],
    ["selesai", true, "selesai"],
    ["batal", false, "selesai"],
  ] as const)("%s, paid %s -> %s", (status, dibayar, expected) => {
    expect(tabOfGroup({ status }, dibayar)).toBe(expected);
  });
});

describe("daysLate", () => {
  it("counts from the promised date", () => {
    expect(daysLate("2026-12-26", "2026-12-29")).toBe(3);
    expect(daysLate("2026-12-29", "2026-12-29")).toBe(0);
    expect(daysLate("2026-12-30", "2026-12-29")).toBeNull();
    expect(daysLate(null, "2026-12-29")).toBeNull();
  });
});

describe("vendorsByRecent", () => {
  it("last used first, the others in their own order", () => {
    const vendors = ["Ani", "Budi", "Cici"].map((nama) => ({
      nama,
      lokasi: null,
      upahTerakhir: null,
    }));
    expect(vendorsByRecent(vendors, ["cici", "Budi", "cici"]).map((v) => v.nama)).toEqual([
      "Cici",
      "Budi",
      "Ani",
    ]);
  });
});

describe("cut pieces per code", () => {
  const cards = [
    { id: "1", kode_produk: "A", qty: 10, status: "belum_assign" },
    { id: "2", kode_produk: "A", qty: 4, status: "belum_assign", karyawan_nama: "Sri" },
    { id: "3", kode_produk: "B", qty: 6, status: "ready_finishing", karyawan_nama: "Sri" },
  ];

  it("counts free and held pieces apart and skips what was handed in", () => {
    expect(kodeDenganPotongan(cards)).toEqual([{ kode: "A", free: 10, held: 4 }]);
  });

  it("knows who holds which card", () => {
    expect([...kartuDiPenjahit(cards)]).toEqual([["2", "Sri"]]);
  });
});
