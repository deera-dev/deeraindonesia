import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));
vi.mock("../../lib/db", () => ({
  db: {
    pelanggan: {
      get: vi.fn().mockResolvedValue(undefined),
      put: vi.fn().mockResolvedValue(undefined),
      update: vi.fn().mockResolvedValue(1),
      delete: vi.fn().mockResolvedValue(undefined),
    },
  },
}));

import { supabase } from "@deera/shared/lib/supabase";
import { db } from "../../lib/db";
import {
  addPelanggan,
  deletePelanggan,
  fetchSalesByBuyerName,
  fetchSalesByPelanggan,
  updatePelanggan,
} from "./api";

const invoke = supabase.functions.invoke;
const ok = (data) => vi.mocked(invoke).mockResolvedValue({ data: { data }, error: null });
const fail = (message) =>
  vi.mocked(invoke).mockResolvedValue({ data: null, error: new Error(message) });
const body = (action, input) => ["pos-pelanggan", { body: { action, input } }];

function setOnline(value) {
  Object.defineProperty(navigator, "onLine", { value, writable: true, configurable: true });
}

beforeEach(() => {
  vi.clearAllMocks();
  setOnline(true);
});

describe("fetchSalesByPelanggan / fetchSalesByBuyerName", () => {
  it("asks pos-pelanggan for the customer's sales, with the name for returs", async () => {
    ok([{ id: "s1" }]);
    expect(await fetchSalesByPelanggan("p1", "BUDI")).toEqual([{ id: "s1" }]);
    expect(invoke).toHaveBeenCalledWith(
      ...body("sales-by-pelanggan", { pelangganId: "p1", nama: "BUDI" }),
    );
  });

  it("asks for an unregistered buyer by name", async () => {
    ok([]);
    await fetchSalesByBuyerName("HJ MIMI");
    expect(invoke).toHaveBeenCalledWith(...body("sales-by-buyer", { buyerName: "HJ MIMI" }));
  });

  it("passes a failed call on", async () => {
    fail("Failed to fetch");
    await expect(fetchSalesByPelanggan("p1")).rejects.toThrow("Failed to fetch");
  });
});

describe("addPelanggan", () => {
  it("online: saves on the server and keeps the saved row on the phone", async () => {
    ok({ id: "p9", nama: "SARI" });
    expect(await addPelanggan({ nama: "SARI", no_hp: "081", alamat: "" })).toEqual({
      id: "p9",
      nama: "SARI",
    });
    expect(invoke).toHaveBeenCalledWith(...body("add", { nama: "SARI", no_hp: "081", alamat: "" }));
    expect(db.pelanggan.put).toHaveBeenCalledWith({ id: "p9", nama: "SARI" });
  });

  it("online: a server error stops it before anything is saved on the phone", async () => {
    fail("offline");
    await expect(addPelanggan({ nama: "SARI" })).rejects.toThrow("offline");
    expect(db.pelanggan.put).not.toHaveBeenCalled();
  });

  it("offline: saves only on the phone with a new id and trimmed fields", async () => {
    setOnline(false);
    const out = await addPelanggan({ nama: " SARI ", no_hp: " 081 ", alamat: "" });
    expect(invoke).not.toHaveBeenCalled();
    expect(out).toMatchObject({
      nama: "SARI",
      no_hp: "081",
      alamat: null,
      sync_state: "new",
    });
    expect(typeof out.id).toBe("string");
    expect(db.pelanggan.put).toHaveBeenCalledWith(out);
  });
});

describe("updatePelanggan", () => {
  it("online: updates the server, then the phone", async () => {
    ok({ id: "p1" });
    await updatePelanggan("p1", { nama: " BUDI ", no_hp: "", alamat: "Jl. A" });
    expect(invoke).toHaveBeenCalledWith(
      ...body("update", { id: "p1", nama: " BUDI ", no_hp: "", alamat: "Jl. A" }),
    );
    expect(db.pelanggan.update).toHaveBeenCalledWith(
      "p1",
      expect.objectContaining({ nama: "BUDI", no_hp: null, alamat: "Jl. A" }),
    );
  });

  it("online: a server error leaves the phone unchanged", async () => {
    fail("rls");
    await expect(updatePelanggan("p1", { nama: "BUDI" })).rejects.toThrow("rls");
    expect(db.pelanggan.update).not.toHaveBeenCalled();
  });

  it("offline: updates the phone and marks the change to be sent later", async () => {
    setOnline(false);
    await updatePelanggan("p1", { nama: "BUDI" });
    expect(invoke).not.toHaveBeenCalled();
    expect(db.pelanggan.update).toHaveBeenCalledWith(
      "p1",
      expect.objectContaining({ nama: "BUDI", sync_state: "edited" }),
    );
  });
});

describe("deletePelanggan", () => {
  it("online: deletes on the server, then on the phone", async () => {
    ok({ ok: true });
    await deletePelanggan("p1");
    expect(invoke).toHaveBeenCalledWith(...body("delete", { id: "p1" }));
    expect(db.pelanggan.delete).toHaveBeenCalledWith("p1");
  });

  it("online: a server error keeps the customer on the phone", async () => {
    fail("rls");
    await expect(deletePelanggan("p1")).rejects.toThrow("rls");
    expect(db.pelanggan.delete).not.toHaveBeenCalled();
  });

  it("offline: refuses, because the customer would come back with the next sync", async () => {
    setOnline(false);
    await expect(deletePelanggan("p1")).rejects.toThrow("Tidak ada koneksi internet");
    expect(db.pelanggan.delete).not.toHaveBeenCalled();
  });
});
