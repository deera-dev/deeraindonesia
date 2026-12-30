import { describe, expect, it } from "vitest";
import { productInfo } from "./groups.ts";
import { parseCopyRequest, planCopy } from "./plan.ts";
import { product, SOURCE_ID, sourceSetRow } from "./testData.ts";

const target = (warna: string[]) => productInfo(product("D-133-JTB", warna, ["Gamis"]));
const picks = [
  { key: "main", warna: "HITAM" },
  { key: "seri:MARUN", warna: "MARUN" },
];
const roles = (plan: ReturnType<typeof planCopy>) =>
  plan.photos.map((p) => [p.source.id, p.image_role, p.variant_warna]);

describe("parseCopyRequest", () => {
  it("refuses a half filled request", () => {
    expect(() => parseCopyRequest({ sourceId: "x", kode: "D-1" })).toThrow("nggak ketemu");
    expect(() => parseCopyRequest({ sourceId: SOURCE_ID })).toThrow("Pilih kode");
    expect(() =>
      parseCopyRequest({ sourceId: SOURCE_ID, kode: "D-1", picks: [{ key: "main" }] }),
    ).toThrow("nggak lengkap");
  });
});

describe("planCopy", () => {
  it("copies only the picked colours, never a collage, and costs nothing", () => {
    const plan = planCopy(sourceSetRow(), ["HITAM"], target(["MARUN", "HITAM"]), picks);
    expect(roles(plan)).toEqual([
      ["u", "utama", null],
      ["a", "angle", null],
      ["s1", "seri", "MARUN"],
      ["s1b", "seri_angle", "MARUN"],
    ]);
    expect(plan.set).toMatchObject({
      product_kode: "D-133-JTB",
      product_warna: "HITAM",
      model_id: "m1",
      status: "completed",
      total_cost: 0,
      product_images: { front: "https://res/front.jpg" },
    });
  });

  it("uses the other code's own spelling of a colour", () => {
    const plan = planCopy(sourceSetRow(), [], target(["Hitam", "Maroon"]), [
      { key: "main", warna: "HITAM" },
      { key: "seri:MARUN", warna: "Maroon" },
    ]);
    expect(plan.set.product_warna).toBe("Hitam");
    expect(plan.photos[2]?.variant_warna).toBe("Maroon");
  });

  it("makes a colour photo the main one when the main colour isn't in the other code", () => {
    const plan = planCopy(sourceSetRow(), [], target(["NAVY", "MARUN"]), [
      { key: "seri:MARUN", warna: "MARUN" },
      { key: "seri:NAVY", warna: "NAVY" },
    ]);
    expect(roles(plan)).toEqual([
      ["s2", "utama", null],
      ["s1", "seri", "MARUN"],
      ["s1b", "seri_angle", "MARUN"],
    ]);
    expect(plan.set.product_warna).toBe("NAVY");
    expect(plan.set.product_images).toEqual({
      front: "https://res/upload-NAVY.jpg",
      usePin: true,
    });
  });

  it("takes only the main photos for a code without a colour list", () => {
    const plan = planCopy(sourceSetRow(), [], target([]), []);
    expect(roles(plan).map(([id]) => id)).toEqual(["u", "a"]);
  });

  it("never puts a photo under a colour the code doesn't have", () => {
    const run = (p: { key: string; warna: string }[]) => () =>
      planCopy(sourceSetRow(), [], target(["HITAM", "MARUN"]), p);
    expect(run([{ key: "main", warna: "NAVY" }])).toThrow("NAVY nggak ada di D-133-JTB");
    expect(run([])).toThrow("minimal satu");
    expect(run([{ key: "seri:ABU", warna: "HITAM" }])).toThrow("berubah");
    expect(
      run([
        { key: "main", warna: "HITAM" },
        { key: "seri:NAVY", warna: "HITAM" },
      ]),
    ).toThrow("dua kali");
    expect(
      run([
        { key: "main", warna: "HITAM" },
        { key: "main", warna: "MARUN" },
      ]),
    ).toThrow("cuma bisa jadi satu");
  });

  it("carries the lineup colours that the other code has", () => {
    const refs = ["HITAM", "NAVY", "MARUN"].map((warna) => ({ warna, image: `${warna}.jpg` }));
    const source = sourceSetRow({
      lineup_color_refs: refs,
      lineup_color_order: ["NAVY", "MARUN", "HITAM"],
    });
    const plan = planCopy(source, [], target(["HITAM", "Maroon"]), [
      { key: "main", warna: "HITAM" },
      { key: "seri:MARUN", warna: "Maroon" },
    ]);
    expect(plan.set.lineup_color_refs).toEqual([
      { warna: "HITAM", image: "HITAM.jpg" },
      { warna: "Maroon", image: "MARUN.jpg" },
    ]);
    expect(plan.set.lineup_color_order).toEqual(["Maroon", "HITAM"]);
  });
});
