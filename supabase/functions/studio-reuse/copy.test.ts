import { describe, expect, it, vi } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import { copy } from "./copy.ts";
import { product, SOURCE_ID, sourceSetRow } from "./testData.ts";

const own = { data: product("D-132-JTB", ["HITAM", "MARUN", "NAVY"], ["Midi Jumbo"]) };
const target = { data: product("D-133-JTB", ["HITAM", "MARUN"], ["Gamis"]) };
const request = {
  sourceId: SOURCE_ID,
  kode: "D-133-JTB",
  picks: [
    { key: "main", warna: "HITAM" },
    { key: "seri:MARUN", warna: "MARUN" },
  ],
};
const store = () =>
  vi.fn(async (_url: string, setId: string, id: string) => ({
    imageUrl: `https://res.cloudinary.com/x/${setId}/${id}.png`,
    thumbUrl: null,
  }));

describe("copy", () => {
  it("gives the other code its own files and leaves the first set alone", async () => {
    const { db, calls } = fakeDb([{ data: sourceSetRow() }, own, target, {}, {}]);
    const upload = store();
    const result = await copy(db, request, null, upload);
    expect(result.photos).toBe(4);
    expect(upload.mock.calls.map(([url]) => url)).toEqual([
      "https://res/u.png",
      "https://res/a.png",
      "https://res/s1.png",
      "https://res/s1b.png",
    ]);
    const [set] = opArgs(calls[3], "insert")[0] as [Record<string, unknown>];
    expect(set).toMatchObject({ id: result.setId, product_kode: "D-133-JTB", total_cost: 0 });
    const [rows] = opArgs(calls[4], "insert")[0] as [Record<string, unknown>[]];
    expect(rows).toHaveLength(4);
    for (const row of rows) {
      expect(row.generation_set_id).toBe(result.setId);
      expect(row.cost).toBe(0);
      expect(row.output_image_url).toContain(`${result.setId}/${row.id}`);
    }
    for (const call of calls) {
      expect(opArgs(call, "update")).toEqual([]);
      expect(opArgs(call, "delete")).toEqual([]);
    }
  });

  it("saves nothing when a file can't be copied", async () => {
    const { db, calls } = fakeDb([{ data: sourceSetRow() }, own, target]);
    const failing = vi.fn(async (url: string) => ({ imageUrl: url, thumbUrl: null }));
    await expect(copy(db, request, null, failing)).rejects.toThrow("gagal disalin");
    expect(calls).toHaveLength(3);
  });

  it("removes the new set again when its photos can't be saved", async () => {
    const { db, calls } = fakeDb([
      { data: sourceSetRow() },
      own,
      target,
      {},
      { error: { message: "x" } },
      {},
    ]);
    await expect(copy(db, request, null, store())).rejects.toThrow("gagal disimpan");
    expect(opArgs(calls[5], "delete")).toHaveLength(1);
    expect(opArgs(calls[5], "eq")[0]?.[1]).not.toBe(SOURCE_ID);
  });

  it("waits for a set that is still being made and refuses the same code", async () => {
    const running = fakeDb([{ data: sourceSetRow({ status: "processing" }) }]);
    await expect(copy(running.db, request, null, store())).rejects.toThrow("masih diproses");
    const same = fakeDb([{ data: sourceSetRow() }]);
    await expect(copy(same.db, { ...request, kode: "D-132-JTB" }, null, store())).rejects.toThrow(
      "Kodenya sama",
    );
  });
});
