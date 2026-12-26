import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import { bepSources, pasarHistory, saveBiayaPasar } from "./laporan.ts";

function withLt(fake: ReturnType<typeof fakeDb>) {
  const from = fake.raw.from.bind(fake.raw);
  fake.raw.from = (table: string) => {
    const chain = from(table) as Record<string, unknown>;
    chain.lt = (...args: unknown[]) => {
      fake.calls[fake.calls.length - 1]?.ops.push(["lt", args]);
      return chain;
    };
    return chain;
  };
  return fake;
}

describe("bepSources", () => {
  it("reads the five sources and reports each error on its own", async () => {
    const { db, calls } = fakeDb([
      { data: [{ lokasi: "cideng" }] },
      { data: [{ date: "2026-12-01" }] },
      { data: [{ total_hpp: 1 }] },
      { error: { message: "rls" } },
      { data: [] },
    ]);
    const out = await bepSources(db);
    expect(out.biaya).toEqual({ data: [{ lokasi: "cideng" }], error: null });
    expect(out.sales).toEqual({ data: [{ date: "2026-12-01" }], error: null });
    expect(out.hpp).toEqual({ data: [{ total_hpp: 1 }], error: null });
    expect(out.pembelian).toEqual({ data: null, error: "rls" });
    expect(out.pinjam).toEqual({ data: [], error: null });
    expect(calls.map((c) => c.table)).toEqual([
      "lokasi_pasar_biaya",
      "sales",
      "hpp_template",
      "bahan_pembelian",
      "bahan_pinjam",
    ]);
    expect(opArgs(calls[4], "eq")).toEqual([
      ["status_bayar", "belum"],
      ["arah_pinjam", "masuk"],
    ]);
  });

  it("reads sales page by page", async () => {
    const page = Array.from({ length: 1000 }, (_, i) => ({ i }));
    const { db, calls } = fakeDb([
      { data: [] },
      { data: page },
      { data: [] },
      { data: [] },
      { data: [] },
      { data: [{ i: 1000 }] },
    ]);
    const out = await bepSources(db);
    expect((out.sales.data as unknown[]).length).toBe(1001);
    expect(calls.filter((c) => c.table === "sales")).toHaveLength(2);
  });
});

describe("saveBiayaPasar", () => {
  it("saves the costs for one market", async () => {
    const { db, calls } = fakeDb([{ data: null }]);
    expect(
      await saveBiayaPasar(db, {
        lokasi: "cideng",
        transport_per_trip: 50000,
        sewa_lapak_per_tahun: 0,
      }),
    ).toEqual({ ok: true });
    const [row, opts] = opArgs(calls[0], "upsert")[0] as [Record<string, unknown>, unknown];
    expect(row).toMatchObject({
      lokasi: "cideng",
      transport_per_trip: 50000,
      sewa_lapak_per_tahun: 0,
    });
    expect(typeof row.updated_at).toBe("string");
    expect(opts).toEqual({ onConflict: "lokasi" });
  });

  it("refuses a missing market or a negative amount", async () => {
    const { db } = fakeDb([]);
    await expect(
      saveBiayaPasar(db, { transport_per_trip: 1, sewa_lapak_per_tahun: 1 }),
    ).rejects.toThrow("Lokasi pasar tidak valid.");
    await expect(
      saveBiayaPasar(db, { lokasi: "cideng", transport_per_trip: -1, sewa_lapak_per_tahun: 0 }),
    ).rejects.toThrow("Biaya transport tidak valid.");
  });

  it("passes a database error on", async () => {
    const { db } = fakeDb([{ error: { message: "boom" } }]);
    await expect(
      saveBiayaPasar(db, { lokasi: "cideng", transport_per_trip: 1, sewa_lapak_per_tahun: 1 }),
    ).rejects.toEqual({ message: "boom" });
  });
});

describe("pasarHistory", () => {
  it("reads market sales between the two dates", async () => {
    const fake = withLt(fakeDb([{ data: [{ id: "s1" }] }]));
    expect(await pasarHistory(fake.db, { since: "2026-09-27", today: "2026-12-26" })).toEqual([
      { id: "s1" },
    ]);
    const call = fake.calls[0];
    expect(call?.table).toBe("sales");
    expect(opArgs(call, "in")).toEqual([["location", ["cideng", "tegalgubug"]]]);
    expect(opArgs(call, "gte")).toEqual([["date", "2026-09-27"]]);
    expect(opArgs(call, "lt")).toEqual([["date", "2026-12-26"]]);
  });

  it("refuses a bad date", async () => {
    const { db } = fakeDb([]);
    await expect(pasarHistory(db, { since: "kemarin", today: "2026-12-26" })).rejects.toThrow(
      "Tanggal tidak valid.",
    );
  });
});
