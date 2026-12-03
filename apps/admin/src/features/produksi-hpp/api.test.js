import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({ supabase: { from: vi.fn() } }));
vi.mock("../history/api", () => ({ logHistory: vi.fn().mockResolvedValue(undefined) }));

import { supabase } from "@deera/shared/lib/supabase";
import {
  fetchHppTemplates, fetchHppConfig, fetchHppConfigRows,
  fetchBahanOptions, saveHppTemplates, deleteHppTemplate, saveHppConfigValue,
  seedHppTemplateBahan,
} from "./api";

function makeOrderChain(returnVal = { data: [], error: null }) {
  return {
    select: vi.fn().mockReturnThis(),
    order:  vi.fn().mockResolvedValue(returnVal),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq:     vi.fn().mockReturnThis(),
    in:     vi.fn().mockReturnThis(),
    throwOnError: vi.fn().mockResolvedValue(returnVal),
  };
}

function makeSelectChain(returnVal = { data: [], error: null }) {
  const c = makeOrderChain(returnVal);
  c.select.mockResolvedValue(returnVal);
  return c;
}

function makeEqChain(returnVal = { data: null, error: null }) {
  const c = makeOrderChain(returnVal);
  c.eq.mockResolvedValue(returnVal);
  return c;
}

function makeMaybeSingleChain(returnVal = { data: null, error: null }) {
  const c = makeOrderChain(returnVal);
  c.maybeSingle = vi.fn().mockResolvedValue(returnVal);
  return c;
}

beforeEach(() => vi.clearAllMocks());

describe("fetchHppTemplates", () => {
  it("returns data array", async () => {
    supabase.from.mockReturnValue(makeOrderChain({ data: [{ id: "1" }] }));
    const r = await fetchHppTemplates();
    expect(r).toEqual([{ id: "1" }]);
  });
  it("returns [] on null", async () => {
    supabase.from.mockReturnValue(makeOrderChain({ data: null }));
    expect(await fetchHppTemplates()).toEqual([]);
  });
});

describe("fetchHppConfig", () => {
  it("returns key->nilai map", async () => {
    supabase.from.mockReturnValue(makeSelectChain({ data: [{ key: "plastik", nilai: 1800 }, { key: "hangtag", nilai: 200 }] }));
    const r = await fetchHppConfig();
    expect(r.plastik).toBe(1800);
    expect(r.hangtag).toBe(200);
  });
  it("returns {} on null data", async () => {
    supabase.from.mockReturnValue(makeSelectChain({ data: null }));
    expect(await fetchHppConfig()).toEqual({});
  });
});

describe("fetchHppConfigRows", () => {
  it("returns rows", async () => {
    supabase.from.mockReturnValue(makeOrderChain({ data: [{ key: "plastik" }] }));
    const r = await fetchHppConfigRows();
    expect(r[0].key).toBe("plastik");
  });
  it("returns [] on null", async () => {
    supabase.from.mockReturnValue(makeOrderChain({ data: null }));
    expect(await fetchHppConfigRows()).toEqual([]);
  });
});

describe("fetchBahanOptions", () => {
  it("merges beli and pinjam with _type labels", async () => {
    const beliChain  = makeOrderChain({ data: [{ id: "1", nama_bahan: "Wolfis", kode_bahan: null, satuan: "yard", harga_satuan: 10000, jumlah: 5 }] });
    const pinjamChain = makeOrderChain({ data: [{ id: "2", nama_bahan: "Sifon", kode_bahan: "SFN", satuan: "meter", harga_satuan: 5000, jumlah: 3 }] });
    supabase.from
      .mockReturnValueOnce(beliChain)
      .mockReturnValueOnce(pinjamChain);
    const r = await fetchBahanOptions();
    expect(r[0]._type).toBe("beli");
    expect(r[1]._type).toBe("pinjam");
    expect(r[1]._label).toContain("[Pinjam] Sifon");
  });
});

describe("saveHppTemplates", () => {
  it("inserts when no existing template for kode_produk", async () => {
    const hppChain = makeOrderChain();
    const prodChain = makeEqChain();
    supabase.from
      .mockReturnValueOnce(hppChain)
      .mockReturnValueOnce(prodChain);
    await saveHppTemplates(
      [{ kode_produk: "D-01-OSK", total_hpp: 50000, bahan_items: [] }],
      { templates: [], userEmail: "a@b.com" }
    );
    expect(hppChain.insert).toHaveBeenCalled();
  });
  it("updates when existing template found", async () => {
    const hppChain = makeOrderChain();
    const prodChain = makeEqChain();
    supabase.from
      .mockReturnValueOnce(hppChain)
      .mockReturnValueOnce(prodChain);
    await saveHppTemplates(
      [{ kode_produk: "D-01-OSK", total_hpp: 60000, bahan_items: [] }],
      { templates: [{ id: "t1", kode_produk: "D-01-OSK", total_hpp: 50000 }], userEmail: "a@b.com" }
    );
    expect(hppChain.update).toHaveBeenCalled();
  });
  it("also updates products.hpp", async () => {
    const hppChain = makeOrderChain();
    const prodChain = makeEqChain();
    supabase.from
      .mockReturnValueOnce(hppChain)
      .mockReturnValueOnce(prodChain);
    await saveHppTemplates(
      [{ kode_produk: "D-02-SFN", total_hpp: 70000, bahan_items: [] }],
      { templates: [], userEmail: "a@b.com" }
    );
    expect(supabase.from).toHaveBeenCalledWith("products");
  });
  it("returns count of payloads processed", async () => {
    supabase.from.mockReturnValue(makeEqChain());
    const n = await saveHppTemplates(
      [
        { kode_produk: "D-03-OSK", total_hpp: 1000, bahan_items: [] },
        { kode_produk: "D-04-OSK", total_hpp: 2000, bahan_items: [] },
      ],
      { templates: [], userEmail: "x@y.com" }
    );
    expect(n).toBe(2);
  });
});

describe("deleteHppTemplate", () => {
  it("calls delete on hpp_template", async () => {
    const chain = makeEqChain();
    supabase.from.mockReturnValue(chain);
    await deleteHppTemplate({ id: "t1", kode_produk: "D-01-OSK", total_hpp: 50000 });
    expect(chain.delete).toHaveBeenCalled();
    expect(chain.eq).toHaveBeenCalledWith("id", "t1");
  });
});

describe("seedHppTemplateBahan", () => {
  it("does nothing when kodeProduk is empty", async () => {
    await seedHppTemplateBahan("", [{ id: "b1", nama_bahan: "Wolfis" }]);
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("does nothing when bahanList is empty", async () => {
    await seedHppTemplateBahan("D-01-OSK", []);
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("does nothing when a template already exists for the kode (does not overwrite)", async () => {
    const chain = makeMaybeSingleChain({ data: { id: "t1" } });
    supabase.from.mockReturnValue(chain);
    await seedHppTemplateBahan("D-01-OSK", [
      { id: "b1", nama_bahan: "Wolfis", kode_bahan: "WLF", satuan: "yard", harga_satuan: 25000, _type: "beli" },
    ]);
    expect(chain.insert).not.toHaveBeenCalled();
  });

  it("inserts a new template with bahan_items derived from the picked bahan when none exists", async () => {
    const chain = makeMaybeSingleChain({ data: null });
    supabase.from.mockReturnValue(chain);
    await seedHppTemplateBahan("D-01-OSK", [
      { id: "b1", nama_bahan: "Wolfis", kode_bahan: "WLF", satuan: "yard", harga_satuan: 25000, _type: "beli" },
      { id: "b2", nama_bahan: "Kancing", kode_bahan: "", satuan: "biji", harga_satuan: 500, _type: "pinjam" },
    ]);
    expect(chain.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        kode_produk: "D-01-OSK",
        total_hpp: 0,
        bahan_items: [
          expect.objectContaining({ nama_bahan: "Wolfis", bahan_id: "b1", bahan_type: "beli", jenis: "motif" }),
          expect.objectContaining({ nama_bahan: "Kancing", bahan_id: "b2", bahan_type: "pinjam", jenis: "tambahan" }),
        ],
      }),
    );
  });
});

describe("saveHppConfigValue", () => {
  it("calls update on hpp_config", async () => {
    const chain = makeEqChain();
    supabase.from.mockReturnValue(chain);
    await saveHppConfigValue({ key: "plastik", nilai: 2000, userEmail: "a@b.com" });
    expect(chain.update).toHaveBeenCalled();
  });
});
