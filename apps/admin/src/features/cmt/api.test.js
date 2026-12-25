import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { from: vi.fn(), rpc: vi.fn() },
}));
vi.mock("../history/api", () => ({
  logHistory: vi.fn().mockResolvedValue(undefined),
}));

import { supabase } from "@deera/shared/lib/supabase";
import { logHistory } from "../history/api";
import {
  batalKirimCmtJahit,
  createCmtFullKirim,
  createCmtKasbon,
  createKirimCmtJahit,
  createSetoranFull,
  deleteCmtFullKirim,
  deleteCmtKasbon,
  fetchAvailablePotonganByKode,
  fetchCmtFullKirim,
  fetchCmtJahitKirim,
  fetchCmtKasbon,
  fetchCmtSetoranFull,
  fetchCmtVendors,
  fetchGajiCmtFinalizedIds,
  generateKirimNo,
  resyncKirimQtyFromCards,
  saveCmtVendor,
  setorKirimCmtJahit,
  tandaiCmtJahitDibayarLangsung,
  updateHargaUpahKirim,
  updateKirimCmtJahit,
  updateQtyKirimCmtJahitRows,
} from "./api";

function makeOrderChain(returnVal = { data: [], error: null }) {
  const chain = {
    select: vi.fn(),
    neq: vi.fn(),
    eq: vi.fn(),
    in: vi.fn(),
    is: vi.fn(),
    limit: vi.fn(),
    order: vi.fn(),
    then: (resolve) => resolve(returnVal),
  };
  for (const key of ["select", "neq", "eq", "in", "is", "limit", "order"]) {
    chain[key].mockReturnValue(chain);
  }
  return chain;
}
function makeUpdateEqChain(returnVal = { error: null }) {
  return { update: vi.fn().mockReturnThis(), eq: vi.fn().mockResolvedValue(returnVal) };
}
function makeUpdateInChain(returnVal = { error: null }) {
  return { update: vi.fn().mockReturnThis(), in: vi.fn().mockResolvedValue(returnVal) };
}
function makeInsertChain(returnVal = { error: null }) {
  return { insert: vi.fn().mockResolvedValue(returnVal) };
}
function makeSelectEqMaybeSingleChain(returnVal = { data: null, error: null }) {
  return {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue(returnVal),
  };
}
function makeSelectEqResolvedChain(returnVal = { data: [], error: null }) {
  return {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockResolvedValue(returnVal),
  };
}

const user = { email: "a@b.com", user_metadata: { full_name: "A" } };

beforeEach(() => vi.clearAllMocks());

function makeInsertSelectSingleChain(returnVal = { data: null, error: null }) {
  return {
    insert: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue(returnVal),
  };
}

describe("generateKirimNo", () => {
  it("format CMT-YYYYMMDD-xxx", () => {
    expect(generateKirimNo()).toMatch(/^CMT-\d{8}-\d{3}$/);
  });
});

describe("fetchCmtJahitKirim", () => {
  it("select semua kolom TERMASUK status selesai (supaya kelihatan di riwayat), urut created_at desc", async () => {
    const chain = makeOrderChain({ data: [{ id: "k1" }], error: null });
    supabase.from.mockReturnValue(chain);

    const result = await fetchCmtJahitKirim();

    expect(supabase.from).toHaveBeenCalledWith("cmt_jahit_kirim");
    expect(chain.neq).not.toHaveBeenCalled();
    expect(chain.order).toHaveBeenCalledWith("created_at", { ascending: false });
    expect(result).toEqual([{ id: "k1" }]);
  });

  it("data null -> array kosong", async () => {
    supabase.from.mockReturnValue(makeOrderChain({ data: null, error: null }));
    expect(await fetchCmtJahitKirim()).toEqual([]);
  });

  it("throws kalau error", async () => {
    supabase.from.mockReturnValue(makeOrderChain({ data: null, error: new Error("boom") }));
    await expect(fetchCmtJahitKirim()).rejects.toThrow("boom");
  });
});

describe("fetchAvailablePotonganByKode", () => {
  it("kode kosong -> [] tanpa query", async () => {
    expect(await fetchAvailablePotonganByKode("")).toEqual([]);
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("select jahit_cards blm dikirim ke CMT (cmt_jahit_kirim_id null) & blm done", async () => {
    const chain = makeOrderChain({
      data: [{ id: "c1", kode_produk: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 10 }],
      error: null,
    });
    supabase.from.mockReturnValue(chain);

    const result = await fetchAvailablePotonganByKode("D-01-OSK");

    expect(supabase.from).toHaveBeenCalledWith("jahit_cards");
    expect(chain.eq).toHaveBeenCalledWith("kode_produk", "D-01-OSK");
    expect(chain.is).toHaveBeenCalledWith("cmt_jahit_kirim_id", null);
    expect(chain.neq).toHaveBeenCalledWith("status", "done");
    expect(result).toEqual([
      { id: "c1", kode_produk: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 10 },
    ]);
  });

  it("data null -> array kosong", async () => {
    supabase.from.mockReturnValue(makeOrderChain({ data: null, error: null }));
    expect(await fetchAvailablePotonganByKode("D-01")).toEqual([]);
  });

  it("throws kalau error", async () => {
    supabase.from.mockReturnValue(makeOrderChain({ data: null, error: new Error("boom") }));
    await expect(fetchAvailablePotonganByKode("D-01")).rejects.toThrow("boom");
  });
});

describe("createKirimCmtJahit", () => {
  // Insert cmt_jahit_kirim (N baris) + link jahit_cards.cmt_jahit_kirim_id
  // per grup sekarang 1 RPC atomik (create_kirim_cmt_jahit), identitas
  // dari auth.uid() — lihat supabase/migrations/20261120_cmt_crud.sql.
  // groupCardsByKodeSizeWarna() (pure JS) masih dites tersendiri di
  // utils.test.js; di sini cuma tes createKirimCmtJahit manggil RPC
  // dengan groups yang benar.
  const baseArgs = {
    namaVendor: "Vendor A",
    tanggalKirim: "2026-11-18",
    estimasiSelesai: "2026-11-25",
    hargaUpah: "7000",
    cards: [
      {
        id: "c1",
        kode_produk: "D-01-OSK",
        nama_produk: "Gamis A",
        size: "Midi",
        warna: "HITAM",
        qty: 10,
      },
    ],
    catatan: "",
  };

  it("throws kalau nama vendor kosong", async () => {
    await expect(createKirimCmtJahit({ ...baseArgs, namaVendor: "" })).rejects.toThrow("vendor");
  });

  it("throws kalau cards kosong", async () => {
    await expect(createKirimCmtJahit({ ...baseArgs, cards: [] })).rejects.toThrow("produk");
  });

  it("memanggil create_kirim_cmt_jahit dengan groups per kombinasi kode+size+warna", async () => {
    supabase.rpc.mockResolvedValue({ error: null });

    await createKirimCmtJahit(baseArgs);

    expect(supabase.rpc).toHaveBeenCalledWith(
      "create_kirim_cmt_jahit",
      expect.objectContaining({
        p_nama_vendor: "Vendor A",
        p_harga_upah: 7000,
        p_groups: [
          expect.objectContaining({
            kode_produk: "D-01-OSK",
            size: "Midi",
            warna: "HITAM",
            qty: 10,
            cardIds: ["c1"],
          }),
        ],
      }),
    );
    expect(supabase.rpc.mock.calls[0][1].p_kirim_no).toMatch(/^CMT-\d{8}-\d{3}$/);
  });

  it("dua kartu kode+size+warna sama (misal dari 2 batch) -> qty dijumlah jadi satu grup, kedua card id ikut", async () => {
    supabase.rpc.mockResolvedValue({ error: null });

    await createKirimCmtJahit({
      ...baseArgs,
      cards: [
        {
          id: "c1",
          kode_produk: "D-01-OSK",
          nama_produk: "Gamis A",
          size: "Midi",
          warna: "HITAM",
          qty: 10,
        },
        {
          id: "c2",
          kode_produk: "D-01-OSK",
          nama_produk: "Gamis A",
          size: "Midi",
          warna: "HITAM",
          qty: 4,
        },
      ],
    });

    const groups = supabase.rpc.mock.calls[0][1].p_groups;
    expect(groups).toHaveLength(1);
    expect(groups[0].qty).toBe(14);
    expect(groups[0].cardIds).toEqual(["c1", "c2"]);
  });

  it("harga_upah tidak diisi -> default 0 (opsional, bisa diisi nanti)", async () => {
    supabase.rpc.mockResolvedValue({ error: null });
    await createKirimCmtJahit({ ...baseArgs, hargaUpah: "" });
    expect(supabase.rpc.mock.calls[0][1].p_harga_upah).toBe(0);
  });

  it("throws kalau RPC gagal", async () => {
    supabase.rpc.mockResolvedValue({ error: { message: "db down" } });
    await expect(createKirimCmtJahit(baseArgs)).rejects.toThrow("db down");
  });
});

describe("setorKirimCmtJahit", () => {
  // Loop update per baris sekarang 1 RPC atomik (setor_kirim_cmt_jahit) —
  // lihat supabase/migrations/20261120_cmt_crud.sql.
  it("throws kalau itemsSetor kosong", async () => {
    await expect(
      setorKirimCmtJahit({ kirimNo: "CMT-1", tanggalSetor: "2026-11-18", itemsSetor: [] }),
    ).rejects.toThrow();
  });

  it("memanggil setor_kirim_cmt_jahit dengan items & catatan", async () => {
    supabase.rpc.mockResolvedValue({ error: null });

    await setorKirimCmtJahit({
      kirimNo: "CMT-1",
      tanggalSetor: "2026-11-18",
      itemsSetor: [
        { id: "k1", qtySetor: 9 },
        { id: "k2", qtySetor: 5 },
      ],
      catatan: "ok",
    });

    expect(supabase.rpc).toHaveBeenCalledWith("setor_kirim_cmt_jahit", {
      p_kirim_no: "CMT-1",
      p_tanggal_setor: "2026-11-18",
      p_items: [
        { id: "k1", qtySetor: 9 },
        { id: "k2", qtySetor: 5 },
      ],
      p_catatan: "ok",
    });
  });

  it("throws kalau RPC gagal", async () => {
    supabase.rpc.mockResolvedValue({ error: { message: "boom" } });
    await expect(
      setorKirimCmtJahit({
        kirimNo: "CMT-1",
        tanggalSetor: "2026-11-18",
        itemsSetor: [{ id: "k1", qtySetor: 1 }],
      }),
    ).rejects.toThrow("boom");
  });
});

describe("batalKirimCmtJahit", () => {
  // update status + lepas tautan jahit_cards sekarang 1 RPC atomik
  // (batal_kirim_cmt_jahit) — lihat
  // supabase/migrations/20261120_cmt_crud.sql.
  it("ids kosong -> tidak panggil RPC sama sekali", async () => {
    await batalKirimCmtJahit({ kirimNo: "CMT-1", ids: [] });
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("memanggil batal_kirim_cmt_jahit dengan kirim_no & ids", async () => {
    supabase.rpc.mockResolvedValue({ error: null });

    await batalKirimCmtJahit({ kirimNo: "CMT-1", ids: ["k1", "k2"] });

    expect(supabase.rpc).toHaveBeenCalledWith("batal_kirim_cmt_jahit", {
      p_kirim_no: "CMT-1",
      p_ids: ["k1", "k2"],
    });
  });

  it("throws kalau RPC gagal", async () => {
    supabase.rpc.mockResolvedValue({ error: { message: "boom" } });
    await expect(batalKirimCmtJahit({ kirimNo: "CMT-1", ids: ["k1"] })).rejects.toThrow("boom");
  });
});

describe("updateHargaUpahKirim", () => {
  it("update harga_upah utk semua baris kirim_no itu, lalu logHistory", async () => {
    const chain = makeUpdateEqChain({ error: null });
    supabase.from.mockReturnValue(chain);

    await updateHargaUpahKirim({ kirimNo: "CMT-1", hargaUpah: "7000" });

    expect(supabase.from).toHaveBeenCalledWith("cmt_jahit_kirim");
    expect(chain.update).toHaveBeenCalledWith(expect.objectContaining({ harga_upah: 7000 }));
    expect(chain.eq).toHaveBeenCalledWith("kirim_no", "CMT-1");
    expect(logHistory).toHaveBeenCalledWith(
      expect.objectContaining({ action: "cmt-jahit-upah", kode: "CMT-1" }),
    );
  });

  it("hargaUpah kosong/bukan angka -> fallback ke 0", async () => {
    const chain = makeUpdateEqChain({ error: null });
    supabase.from.mockReturnValue(chain);

    await updateHargaUpahKirim({ kirimNo: "CMT-1", hargaUpah: "" });

    expect(chain.update).toHaveBeenCalledWith(expect.objectContaining({ harga_upah: 0 }));
  });

  it("throws kalau update gagal", async () => {
    supabase.from.mockReturnValue(makeUpdateEqChain({ error: new Error("boom") }));
    await expect(updateHargaUpahKirim({ kirimNo: "CMT-1", hargaUpah: "7000" })).rejects.toThrow(
      "boom",
    );
  });
});

describe("updateQtyKirimCmtJahitRows", () => {
  it("items kosong -> tidak query sama sekali", async () => {
    await updateQtyKirimCmtJahitRows({ kirimNo: "CMT-1", items: [] });
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("update qty tiap baris, lalu logHistory", async () => {
    const chain = makeUpdateEqChain({ error: null });
    supabase.from.mockReturnValue(chain);

    await updateQtyKirimCmtJahitRows({
      kirimNo: "CMT-1",
      items: [
        { id: "k1", qty: 10 },
        { id: "k2", qty: 5 },
      ],
    });

    expect(supabase.from).toHaveBeenCalledWith("cmt_jahit_kirim");
    expect(chain.update).toHaveBeenCalledTimes(2);
    expect(chain.update).toHaveBeenCalledWith(expect.objectContaining({ qty: 10 }));
    expect(chain.eq).toHaveBeenCalledWith("id", "k1");
    expect(chain.eq).toHaveBeenCalledWith("id", "k2");
    expect(logHistory).toHaveBeenCalledWith(
      expect.objectContaining({ action: "cmt-jahit-edit-qty", kode: "CMT-1" }),
    );
  });

  it("qty bukan angka -> fallback ke 0", async () => {
    const chain = makeUpdateEqChain({ error: null });
    supabase.from.mockReturnValue(chain);
    await updateQtyKirimCmtJahitRows({ kirimNo: "CMT-1", items: [{ id: "k1", qty: "" }] });
    expect(chain.update).toHaveBeenCalledWith(expect.objectContaining({ qty: 0 }));
  });

  it("throws kalau update gagal", async () => {
    supabase.from.mockReturnValue(makeUpdateEqChain({ error: new Error("boom") }));
    await expect(
      updateQtyKirimCmtJahitRows({ kirimNo: "CMT-1", items: [{ id: "k1", qty: 1 }] }),
    ).rejects.toThrow("boom");
  });
});

describe("resyncKirimQtyFromCards", () => {
  it("array kosong -> tidak query sama sekali", async () => {
    await resyncKirimQtyFromCards([]);
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("duplikat id -> cuma diproses sekali", async () => {
    supabase.from.mockReturnValue(makeSelectEqMaybeSingleChain({ data: null, error: null }));
    await resyncKirimQtyFromCards(["k1", "k1"]);
    expect(supabase.from).toHaveBeenCalledTimes(1);
  });

  it("kirim tidak ditemukan -> skip, tidak update", async () => {
    supabase.from.mockReturnValue(makeSelectEqMaybeSingleChain({ data: null, error: null }));
    await resyncKirimQtyFromCards(["k1"]);
    expect(supabase.from).toHaveBeenCalledTimes(1);
  });

  it("status kirim bukan 'dikirim' -> skip, tidak hitung ulang/update", async () => {
    supabase.from.mockReturnValue(
      makeSelectEqMaybeSingleChain({ data: { id: "k1", qty: 17, status: "setor" }, error: null }),
    );
    await resyncKirimQtyFromCards(["k1"]);
    expect(supabase.from).toHaveBeenCalledTimes(1);
  });

  it("qty sudah sama dgn jumlah kartu tertaut -> tidak update", async () => {
    const kirimChain = makeSelectEqMaybeSingleChain({
      data: { id: "k1", qty: 10, status: "dikirim" },
      error: null,
    });
    const cardsChain = makeSelectEqResolvedChain({ data: [{ qty: 10 }], error: null });
    supabase.from.mockImplementation((table) =>
      table === "cmt_jahit_kirim" ? kirimChain : cardsChain,
    );
    await resyncKirimQtyFromCards(["k1"]);
    expect(supabase.from).toHaveBeenCalledTimes(2);
  });

  it("qty beda dari jumlah kartu tertaut -> update qty kirim ke angka terbaru", async () => {
    const kirimSelectChain = makeSelectEqMaybeSingleChain({
      data: { id: "k1", qty: 17, status: "dikirim" },
      error: null,
    });
    const cardsChain = makeSelectEqResolvedChain({ data: [{ qty: 10 }], error: null });
    const kirimUpdateChain = makeUpdateEqChain({ error: null });
    let cmtCallCount = 0;
    supabase.from.mockImplementation((table) => {
      if (table === "jahit_cards") return cardsChain;
      cmtCallCount++;
      return cmtCallCount === 1 ? kirimSelectChain : kirimUpdateChain;
    });

    await resyncKirimQtyFromCards(["k1"]);

    expect(kirimUpdateChain.update).toHaveBeenCalledWith(expect.objectContaining({ qty: 10 }));
    expect(kirimUpdateChain.eq).toHaveBeenCalledWith("id", "k1");
  });

  it("throws kalau update qty gagal", async () => {
    const kirimSelectChain = makeSelectEqMaybeSingleChain({
      data: { id: "k1", qty: 17, status: "dikirim" },
      error: null,
    });
    const cardsChain = makeSelectEqResolvedChain({ data: [{ qty: 10 }], error: null });
    const kirimUpdateChain = makeUpdateEqChain({ error: new Error("boom") });
    let cmtCallCount = 0;
    supabase.from.mockImplementation((table) => {
      if (table === "jahit_cards") return cardsChain;
      cmtCallCount++;
      return cmtCallCount === 1 ? kirimSelectChain : kirimUpdateChain;
    });

    await expect(resyncKirimQtyFromCards(["k1"])).rejects.toThrow("boom");
  });
});

describe("fetchCmtSetoranFull", () => {
  it("select order created_at desc, limit 100", async () => {
    const chain = makeOrderChain({ data: [{ id: "f1" }], error: null });
    supabase.from.mockReturnValue(chain);

    const result = await fetchCmtSetoranFull();

    expect(supabase.from).toHaveBeenCalledWith("cmt_setoran_full");
    expect(chain.limit).toHaveBeenCalledWith(100);
    expect(result).toEqual([{ id: "f1" }]);
  });

  it("throws kalau error", async () => {
    supabase.from.mockReturnValue(makeOrderChain({ data: null, error: new Error("boom") }));
    await expect(fetchCmtSetoranFull()).rejects.toThrow("boom");
  });
});

describe("createSetoranFull", () => {
  // Insert cmt_setoran_full + loop (increment_stok_gudang + insert
  // stok_masuk_log) sekarang 1 RPC atomik (create_setoran_full),
  // identitas dari auth.uid() — lihat
  // supabase/migrations/20261120_cmt_crud.sql.
  const baseArgs = {
    namaVendor: "Vendor B",
    kodeProduk: "D-02-SFN",
    namaProduk: "Mukena B",
    tanggalSetor: "2026-11-18",
    hargaUpah: "10000",
    items: [
      { size: "Midi", warna: "HITAM", qty: "5" },
      { size: "Gamis", warna: "MERAH", qty: "3" },
    ],
    catatan: "",
  };

  it("throws kalau nama vendor kosong", async () => {
    await expect(createSetoranFull({ ...baseArgs, namaVendor: "" })).rejects.toThrow("vendor");
  });

  it("throws kalau kode produk kosong", async () => {
    await expect(createSetoranFull({ ...baseArgs, kodeProduk: "" })).rejects.toThrow("Kode produk");
  });

  it("throws kalau tidak ada baris size/warna dgn qty > 0", async () => {
    await expect(
      createSetoranFull({ ...baseArgs, items: [{ size: "Midi", warna: "HITAM", qty: 0 }] }),
    ).rejects.toThrow();
  });

  it("memanggil create_setoran_full dengan item yang sudah difilter qty>0", async () => {
    supabase.rpc.mockResolvedValue({ data: { id: "f1" }, error: null });

    const result = await createSetoranFull(baseArgs);

    expect(supabase.rpc).toHaveBeenCalledWith("create_setoran_full", {
      p_nama_vendor: "Vendor B",
      p_kode_produk: "D-02-SFN",
      p_nama_produk: "Mukena B",
      p_tanggal_setor: "2026-11-18",
      p_items: [
        { size: "Midi", warna: "HITAM", qty: "5" },
        { size: "Gamis", warna: "MERAH", qty: "3" },
      ],
      p_harga_upah: 10000,
      p_catatan: null,
    });
    expect(result).toEqual({ id: "f1" });
  });

  it("item dgn qty 0 diabaikan (tidak ikut dikirim ke RPC)", async () => {
    supabase.rpc.mockResolvedValue({ data: { id: "f1" }, error: null });
    await createSetoranFull({
      ...baseArgs,
      items: [
        { size: "Midi", warna: "HITAM", qty: 5 },
        { size: "Gamis", warna: "MERAH", qty: 0 },
      ],
    });
    expect(supabase.rpc.mock.calls[0][1].p_items).toEqual([
      { size: "Midi", warna: "HITAM", qty: 5 },
    ]);
  });

  it("throws kalau RPC gagal", async () => {
    supabase.rpc.mockResolvedValue({ data: null, error: { message: "boom" } });
    await expect(createSetoranFull(baseArgs)).rejects.toThrow("boom");
  });
});

describe("fetchCmtFullKirim", () => {
  it("select order created_at desc, limit 100", async () => {
    const chain = makeOrderChain({ data: [{ id: "b1" }], error: null });
    supabase.from.mockReturnValue(chain);

    const result = await fetchCmtFullKirim();

    expect(supabase.from).toHaveBeenCalledWith("cmt_full_kirim");
    expect(chain.limit).toHaveBeenCalledWith(100);
    expect(result).toEqual([{ id: "b1" }]);
  });

  it("throws kalau error", async () => {
    supabase.from.mockReturnValue(makeOrderChain({ data: null, error: new Error("boom") }));
    await expect(fetchCmtFullKirim()).rejects.toThrow("boom");
  });
});

describe("createCmtFullKirim", () => {
  // Insert tunggal, sudah atomik dari sananya — cuma identitas yang
  // diperbaiki (sekarang 1 RPC, created_by dari auth.uid() bukan
  // objek `user` client) — lihat
  // supabase/migrations/20261120_cmt_crud.sql.
  const baseArgs = {
    namaVendor: "Vendor C",
    tanggalKirim: "2026-11-18",
    estimasiSelesai: "2026-11-25",
    bahan: [{ nama_bahan: "Wolfis", kode_bahan: "WLF-01", satuan: "yard", jumlah: "50" }],
    catatan: "",
  };

  it("throws kalau nama vendor kosong", async () => {
    await expect(createCmtFullKirim({ ...baseArgs, namaVendor: "" })).rejects.toThrow("vendor");
  });

  it("throws kalau tidak ada bahan dgn jumlah > 0", async () => {
    await expect(
      createCmtFullKirim({
        ...baseArgs,
        bahan: [{ nama_bahan: "Wolfis", satuan: "yard", jumlah: 0 }],
      }),
    ).rejects.toThrow();
  });

  it("memanggil create_cmt_full_kirim dengan bahan yang sudah dibersihkan", async () => {
    supabase.rpc.mockResolvedValue({ data: { id: "b1" }, error: null });

    const result = await createCmtFullKirim(baseArgs);

    expect(supabase.rpc).toHaveBeenCalledWith("create_cmt_full_kirim", {
      p_nama_vendor: "Vendor C",
      p_tanggal_kirim: "2026-11-18",
      p_estimasi_selesai: "2026-11-25",
      p_bahan: [{ nama_bahan: "Wolfis", kode_bahan: "WLF-01", satuan: "yard", jumlah: 50 }],
      p_catatan: null,
    });
    expect(result).toEqual({ id: "b1" });
  });

  it("kode_bahan kosong -> null", async () => {
    supabase.rpc.mockResolvedValue({ data: { id: "b1" }, error: null });

    await createCmtFullKirim({
      ...baseArgs,
      bahan: [{ nama_bahan: "Sifon", satuan: "meter", jumlah: 20 }],
    });

    expect(supabase.rpc.mock.calls[0][1].p_bahan[0].kode_bahan).toBeNull();
  });

  it("throws kalau RPC gagal", async () => {
    supabase.rpc.mockResolvedValue({ data: null, error: { message: "boom" } });
    await expect(createCmtFullKirim(baseArgs)).rejects.toThrow("boom");
  });
});

describe("deleteCmtFullKirim", () => {
  it("delete by id", async () => {
    const chain = makeUpdateEqChain({ error: null });
    chain.delete = vi.fn().mockReturnValue(chain);
    supabase.from.mockReturnValue(chain);

    await deleteCmtFullKirim("b1");

    expect(supabase.from).toHaveBeenCalledWith("cmt_full_kirim");
    expect(chain.delete).toHaveBeenCalled();
    expect(chain.eq).toHaveBeenCalledWith("id", "b1");
  });

  it("throws kalau error", async () => {
    const chain = makeUpdateEqChain({ error: new Error("boom") });
    chain.delete = vi.fn().mockReturnValue(chain);
    supabase.from.mockReturnValue(chain);
    await expect(deleteCmtFullKirim("b1")).rejects.toThrow("boom");
  });
});

describe("fetchCmtKasbon", () => {
  it("select semua kolom, urut tanggal ascending", async () => {
    const chain = makeOrderChain({ data: [{ id: "kb1" }], error: null });
    supabase.from.mockReturnValue(chain);

    const result = await fetchCmtKasbon();

    expect(supabase.from).toHaveBeenCalledWith("cmt_kasbon");
    expect(chain.order).toHaveBeenCalledWith("tanggal", { ascending: true });
    expect(result).toEqual([{ id: "kb1" }]);
  });

  it("data null -> array kosong", async () => {
    supabase.from.mockReturnValue(makeOrderChain({ data: null, error: null }));
    expect(await fetchCmtKasbon()).toEqual([]);
  });

  it("throws kalau error", async () => {
    supabase.from.mockReturnValue(makeOrderChain({ data: null, error: new Error("boom") }));
    await expect(fetchCmtKasbon()).rejects.toThrow("boom");
  });
});

describe("createCmtKasbon", () => {
  const baseArgs = {
    namaVendor: "Pak Erik",
    tanggal: "2026-12-01",
    jumlah: "100000",
    keterangan: "Buat beli benang",
    user,
  };

  it("throws kalau nama vendor kosong", async () => {
    await expect(createCmtKasbon({ ...baseArgs, namaVendor: "  " })).rejects.toThrow("vendor");
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("throws kalau jumlah <= 0", async () => {
    await expect(createCmtKasbon({ ...baseArgs, jumlah: 0 })).rejects.toThrow("Jumlah");
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("insert row dgn sisa = jumlah, lalu logHistory", async () => {
    const chain = makeInsertSelectSingleChain({ data: { id: "kb1" }, error: null });
    supabase.from.mockReturnValue(chain);

    const result = await createCmtKasbon(baseArgs);

    expect(supabase.from).toHaveBeenCalledWith("cmt_kasbon");
    expect(chain.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        nama_vendor: "Pak Erik",
        tanggal: "2026-12-01",
        jumlah: 100000,
        sisa: 100000,
        keterangan: "Buat beli benang",
        created_by: "a@b.com",
      }),
    );
    expect(logHistory).toHaveBeenCalledWith(
      expect.objectContaining({ action: "cmt-kasbon-tambah", kode: "Pak Erik" }),
    );
    expect(result).toEqual({ id: "kb1" });
  });

  it("tanggal kosong -> default hari ini, keterangan kosong -> null", async () => {
    const chain = makeInsertSelectSingleChain({ data: { id: "kb1" }, error: null });
    supabase.from.mockReturnValue(chain);

    await createCmtKasbon({ ...baseArgs, tanggal: "", keterangan: "" });

    const row = chain.insert.mock.calls[0][0];
    expect(row.tanggal).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(row.keterangan).toBeNull();
  });

  it("throws kalau insert gagal", async () => {
    supabase.from.mockReturnValue(
      makeInsertSelectSingleChain({ data: null, error: new Error("boom") }),
    );
    await expect(createCmtKasbon(baseArgs)).rejects.toThrow("boom");
  });
});

describe("deleteCmtKasbon", () => {
  it("delete by id", async () => {
    const chain = makeUpdateEqChain({ error: null });
    chain.delete = vi.fn().mockReturnValue(chain);
    supabase.from.mockReturnValue(chain);

    await deleteCmtKasbon("kb1");

    expect(supabase.from).toHaveBeenCalledWith("cmt_kasbon");
    expect(chain.delete).toHaveBeenCalled();
    expect(chain.eq).toHaveBeenCalledWith("id", "kb1");
  });

  it("throws kalau error", async () => {
    const chain = makeUpdateEqChain({ error: new Error("boom") });
    chain.delete = vi.fn().mockReturnValue(chain);
    supabase.from.mockReturnValue(chain);
    await expect(deleteCmtKasbon("kb1")).rejects.toThrow("boom");
  });
});

describe("fetchGajiCmtFinalizedIds", () => {
  it("filter hanya id yg gajian_minggu.status === 'final'", async () => {
    const chain = {
      select: vi.fn().mockResolvedValue({
        data: [
          { id: "gc1", gajian_minggu: { status: "final" } },
          { id: "gc2", gajian_minggu: { status: "draft" } },
          { id: "gc3", gajian_minggu: null },
        ],
        error: null,
      }),
    };
    supabase.from.mockReturnValue(chain);

    const result = await fetchGajiCmtFinalizedIds();

    expect(supabase.from).toHaveBeenCalledWith("gaji_cmt");
    expect(chain.select).toHaveBeenCalledWith("id, gajian_minggu(status)");
    expect(result).toEqual(["gc1"]);
  });

  it("data null -> array kosong", async () => {
    supabase.from.mockReturnValue({
      select: vi.fn().mockResolvedValue({ data: null, error: null }),
    });
    expect(await fetchGajiCmtFinalizedIds()).toEqual([]);
  });

  it("throws kalau error", async () => {
    supabase.from.mockReturnValue({
      select: vi.fn().mockResolvedValue({ data: null, error: new Error("boom") }),
    });
    await expect(fetchGajiCmtFinalizedIds()).rejects.toThrow("boom");
  });
});

describe("tandaiCmtJahitDibayarLangsung", () => {
  const baseArgs = {
    kirimNo: "CMT-1",
    namaVendor: "Pak Erik",
    ids: ["k1", "k2"],
    totalModal: 100000,
    user,
  };

  function mockChains({ kasbonRows = [], jahitError = null } = {}) {
    const selectChain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: kasbonRows, error: null }),
    };
    const kasbonUpdateChains = kasbonRows.map(() => makeUpdateEqChain({ error: null }));
    const jahitUpdateChain = makeUpdateInChain({ error: jahitError });
    let kasbonCallCount = 0;
    supabase.from.mockImplementation((table) => {
      if (table === "cmt_jahit_kirim") return jahitUpdateChain;
      const chain = kasbonCallCount === 0 ? selectChain : kasbonUpdateChains[kasbonCallCount - 1];
      kasbonCallCount++;
      return chain;
    });
    return { selectChain, kasbonUpdateChains, jahitUpdateChain };
  }

  it("ids kosong -> throws tanpa query", async () => {
    await expect(tandaiCmtJahitDibayarLangsung({ ...baseArgs, ids: [] })).rejects.toThrow();
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("tidak ada kasbon outstanding -> totalBersih = totalModal, tidak ada update cmt_kasbon", async () => {
    const { jahitUpdateChain } = mockChains({ kasbonRows: [] });

    const result = await tandaiCmtJahitDibayarLangsung(baseArgs);

    expect(result).toEqual({ kasbonDipakai: 0, totalBersih: 100000 });
    expect(jahitUpdateChain.update).toHaveBeenCalledWith(
      expect.objectContaining({ dibayar_langsung: true, dibayar_langsung_jumlah: 100000 }),
    );
    expect(jahitUpdateChain.in).toHaveBeenCalledWith("id", ["k1", "k2"]);
  });

  it("kasbon outstanding < totalModal -> dipotong penuh, sisa jadi 0 & status lunas", async () => {
    const kasbonRows = [
      { id: "kb1", nama_vendor: "Pak Erik", sisa: 30000, riwayat_potongan: [], status: "belum" },
    ];
    const { kasbonUpdateChains, jahitUpdateChain } = mockChains({ kasbonRows });

    const result = await tandaiCmtJahitDibayarLangsung(baseArgs);

    expect(result).toEqual({ kasbonDipakai: 30000, totalBersih: 70000 });
    expect(kasbonUpdateChains[0].update).toHaveBeenCalledWith(
      expect.objectContaining({ sisa: 0, status: "lunas" }),
    );
    expect(jahitUpdateChain.update).toHaveBeenCalledWith(
      expect.objectContaining({ dibayar_langsung_jumlah: 70000 }),
    );
  });

  it("kasbon outstanding > totalModal -> dipotong maksimal totalModal, sisa kasbon TETAP ada", async () => {
    const kasbonRows = [
      { id: "kb1", nama_vendor: "Pak Erik", sisa: 500000, riwayat_potongan: [], status: "belum" },
    ];
    const { kasbonUpdateChains } = mockChains({ kasbonRows });

    const result = await tandaiCmtJahitDibayarLangsung(baseArgs);

    expect(result).toEqual({ kasbonDipakai: 100000, totalBersih: 0 });
    expect(kasbonUpdateChains[0].update).toHaveBeenCalledWith(
      expect.objectContaining({ sisa: 400000, status: "belum" }),
    );
  });

  it("beberapa baris kasbon -> dipotong FIFO berurutan sampai sisaButuh 0", async () => {
    const kasbonRows = [
      { id: "kb1", nama_vendor: "Pak Erik", sisa: 40000, riwayat_potongan: [], status: "belum" },
      { id: "kb2", nama_vendor: "Pak Erik", sisa: 90000, riwayat_potongan: [], status: "belum" },
    ];
    const { kasbonUpdateChains } = mockChains({ kasbonRows });

    const result = await tandaiCmtJahitDibayarLangsung(baseArgs);

    expect(result).toEqual({ kasbonDipakai: 100000, totalBersih: 0 });
    expect(kasbonUpdateChains[0].update).toHaveBeenCalledWith(
      expect.objectContaining({ sisa: 0, status: "lunas" }),
    );
    expect(kasbonUpdateChains[1].update).toHaveBeenCalledWith(
      expect.objectContaining({ sisa: 30000, status: "belum" }),
    );
  });

  it("throws kalau select kasbon gagal", async () => {
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: null, error: new Error("boom") }),
    });
    await expect(tandaiCmtJahitDibayarLangsung(baseArgs)).rejects.toThrow("boom");
  });

  it("throws kalau update final cmt_jahit_kirim gagal", async () => {
    mockChains({ kasbonRows: [], jahitError: new Error("update fail") });
    await expect(tandaiCmtJahitDibayarLangsung(baseArgs)).rejects.toThrow("update fail");
  });
});

describe("fetchCmtVendors", () => {
  function mockTables(map) {
    supabase.from.mockImplementation((table) => ({
      select: vi.fn().mockResolvedValue(map[table] ?? { data: [], error: null }),
    }));
  }

  it("gabung cmt_vendor + nama vendor dari kiriman lama", async () => {
    mockTables({
      cmt_vendor: { data: [{ nama: "Pak Ebot", lokasi: "Cideng" }], error: null },
      cmt_jahit_kirim: {
        data: [
          { nama_vendor: "Bu Ani", harga_upah: 26000, created_at: "2026-12-01T00:00:00Z" },
          { nama_vendor: "pak ebot", harga_upah: 0, created_at: "2026-12-02T00:00:00Z" },
        ],
        error: null,
      },
      cmt_kasbon: { data: [{ nama_vendor: "Mang Udin" }], error: null },
    });
    expect(await fetchCmtVendors()).toEqual([
      { nama: "Bu Ani", lokasi: null, upahTerakhir: 26000 },
      { nama: "Mang Udin", lokasi: null, upahTerakhir: null },
      { nama: "Pak Ebot", lokasi: "Cideng", upahTerakhir: null },
    ]);
  });

  it("tabel cmt_vendor belum ada -> tetap jalan dari data lama", async () => {
    mockTables({
      cmt_vendor: { data: null, error: { message: "relation does not exist" } },
      cmt_setoran_full: { data: [{ nama_vendor: "Bu Ani" }], error: null },
    });
    expect(await fetchCmtVendors()).toEqual([{ nama: "Bu Ani", lokasi: null, upahTerakhir: null }]);
  });

  it("error dari tabel kiriman -> throw", async () => {
    mockTables({ cmt_full_kirim: { data: null, error: new Error("boom") } });
    await expect(fetchCmtVendors()).rejects.toThrow("boom");
  });
});

describe("saveCmtVendor", () => {
  it("tanpa lokasi -> upsert nama saja, tidak menimpa lokasi lama", async () => {
    const upsert = vi.fn().mockResolvedValue({ error: null });
    supabase.from.mockReturnValue({ upsert });
    await saveCmtVendor({ nama: " Pak Ebot " });
    expect(supabase.from).toHaveBeenCalledWith("cmt_vendor");
    expect(upsert).toHaveBeenCalledWith(
      { nama: "Pak Ebot" },
      { onConflict: "nama", ignoreDuplicates: true },
    );
  });

  it("dengan lokasi -> upsert nama + lokasi (kosong jadi null)", async () => {
    const upsert = vi.fn().mockResolvedValue({ error: null });
    supabase.from.mockReturnValue({ upsert });
    await saveCmtVendor({ nama: "Pak Ebot", lokasi: " Cideng " });
    expect(upsert.mock.calls[0][0]).toMatchObject({ nama: "Pak Ebot", lokasi: "Cideng" });
    expect(upsert.mock.calls[0][1]).toEqual({ onConflict: "nama" });

    await saveCmtVendor({ nama: "Pak Ebot", lokasi: "" });
    expect(upsert.mock.calls[1][0]).toMatchObject({ lokasi: null });
  });

  it("nama kosong -> tidak query", async () => {
    await saveCmtVendor({ nama: "  " });
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("error -> throw", async () => {
    supabase.from.mockReturnValue({
      upsert: vi.fn().mockResolvedValue({ error: new Error("no table") }),
    });
    await expect(saveCmtVendor({ nama: "A", lokasi: "B" })).rejects.toThrow("no table");
  });
});

describe("updateKirimCmtJahit", () => {
  it("update semua baris kirim_no + catat history", async () => {
    const chain = makeUpdateEqChain();
    supabase.from.mockReturnValue(chain);
    await updateKirimCmtJahit({
      kirimNo: "CMT-1",
      namaVendor: " Pak Ebot ",
      tanggalKirim: "2026-12-14",
      estimasiSelesai: "",
      catatan: " cepat ",
    });
    expect(supabase.from).toHaveBeenCalledWith("cmt_jahit_kirim");
    expect(chain.update.mock.calls[0][0]).toMatchObject({
      nama_vendor: "Pak Ebot",
      tanggal_kirim: "2026-12-14",
      estimasi_selesai: null,
      catatan: "cepat",
    });
    expect(chain.eq).toHaveBeenCalledWith("kirim_no", "CMT-1");
    expect(logHistory).toHaveBeenCalledWith(
      expect.objectContaining({ action: "cmt-jahit-edit", kode: "CMT-1" }),
    );
  });

  it("validasi: vendor / tanggal kosong -> throw tanpa query", async () => {
    await expect(
      updateKirimCmtJahit({ kirimNo: "CMT-1", namaVendor: "", tanggalKirim: "2026-12-14" }),
    ).rejects.toThrow("Nama vendor wajib diisi.");
    await expect(
      updateKirimCmtJahit({ kirimNo: "CMT-1", namaVendor: "A", tanggalKirim: "" }),
    ).rejects.toThrow("Tanggal kirim wajib diisi.");
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("error update -> throw, tidak catat history", async () => {
    supabase.from.mockReturnValue(makeUpdateEqChain({ error: new Error("gagal") }));
    await expect(
      updateKirimCmtJahit({ kirimNo: "CMT-1", namaVendor: "A", tanggalKirim: "2026-12-14" }),
    ).rejects.toThrow("gagal");
    expect(logHistory).not.toHaveBeenCalled();
  });
});
