import { describe, expect, it, vi } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import type { VNode } from "../studio-template/vdom.ts";
import { fetchPngSize, pngSize, print, sizeText } from "./print.ts";
import { COLLAGE_ID } from "./testData.ts";

const SET_ID = "33333333-3333-4333-8333-333333333333";
const png = (width: number, height: number) => {
  const bytes = new Uint8Array(32);
  bytes.set([0x89, 0x50, 0x4e, 0x47]);
  new DataView(bytes.buffer).setUint32(16, width);
  new DataView(bytes.buffer).setUint32(20, height);
  return bytes;
};
const text = (node: VNode | string): string => {
  if (typeof node === "string") return `${node}|`;
  const kids = node.props.children;
  return (Array.isArray(kids) ? kids : kids ? [kids] : []).map(text).join("");
};

function setup(source: Record<string, unknown>, size: { width: number; height: number } | null) {
  const { db, calls } = fakeDb([
    {
      data: {
        id: SET_ID,
        product_kode: "D-133-JTB",
        lineup_color_refs: [{ warna: "HITAM" }, { warna: "MARUN" }],
        lineup_color_order: ["MARUN", "HITAM"],
      },
    },
    { data: { status: "completed", output_image_url: "https://res/old.png", ...source } },
    {},
  ]);
  const tools = {
    store: vi.fn(async () => ({ imageUrl: "https://res/new.png", thumbUrl: null })),
    render: vi.fn(async (_node: VNode, _height: number) => "data:image/png;base64,xx"),
    sized: (url: string) => url,
    sizeOf: async () => size,
  };
  return { db, calls, tools };
}
const input = { setId: SET_ID, sourceId: COLLAGE_ID, size: "Gamis" };

describe("png size", () => {
  it("reads the size from the first bytes", async () => {
    expect(pngSize(png(1080, 1480))).toEqual({ width: 1080, height: 1480 });
    expect(pngSize(new Uint8Array([0xff, 0xd8]))).toBeNull();
    const fetchFn = vi.fn(async () => new Response(png(1080, 1350)));
    expect(await fetchPngSize("https://res/a.png", fetchFn as never)).toEqual({
      width: 1080,
      height: 1350,
    });
  });
});

describe("sizeText", () => {
  it("trims and limits the text", () => {
    expect(sizeText(" Gamis ")).toBe("Gamis");
    expect(sizeText("")).toBeUndefined();
    expect(() => sizeText("x".repeat(41))).toThrow("maksimal 40");
  });
});

describe("print", () => {
  it("puts this set's code and the new size on the collage, for free", async () => {
    const { db, calls, tools } = setup(
      { image_role: "kolase_pilihan" },
      { width: 1080, height: 1480 },
    );
    await print(db, input, tools);
    const [node, height] = tools.render.mock.calls[0] ?? [];
    expect(height).toBe(1480);
    expect(text(node as VNode)).toBe("Gamis|D-133-JTB|");
    expect(tools.store).toHaveBeenCalledWith(
      "data:image/png;base64,xx",
      SET_ID,
      expect.any(String),
    );
    expect(opArgs(calls[2], "insert")[0]?.[0]).toMatchObject({
      generation_set_id: SET_ID,
      image_role: "kolase_pilihan",
      cost: 0,
    });
  });

  it("copies a collage without a strip as it is", async () => {
    const { db, tools } = setup({ image_role: "kolase_pilihan" }, { width: 1080, height: 1350 });
    await print(db, input, tools);
    expect(tools.render).not.toHaveBeenCalled();
    expect(tools.store).toHaveBeenCalledWith("https://res/old.png", SET_ID, expect.any(String));
  });

  it("refuses a picture of another shape instead of guessing where the text is", async () => {
    const { db, tools } = setup({ image_role: "kolase_pilihan" }, { width: 1080, height: 1200 });
    await expect(print(db, input, tools)).rejects.toThrow("tab Kolase");
    expect(tools.store).not.toHaveBeenCalled();
  });

  it("writes the colours in order on a lineup", async () => {
    const { db, tools } = setup(
      {
        image_role: "kolase_warna",
        variant_product_images: { requestId: "r", style: "hanger" },
        ai_generation_sets: { lineup_color_refs: [{ warna: "HITAM" }, { warna: "MAROON" }] },
      },
      { width: 1080, height: 1210 },
    );
    await print(db, input, tools);
    expect(text(tools.render.mock.calls[0]?.[0] as VNode)).toBe("MARUN   ·   HITAM|D-133-JTB|");
  });

  it("refuses a lineup with a colour the code doesn't have", async () => {
    const { db, tools } = setup(
      {
        image_role: "kolase_warna",
        ai_generation_sets: {
          lineup_color_refs: [{ warna: "HITAM" }, { warna: "MARUN" }, { warna: "NAVY" }],
        },
      },
      { width: 1080, height: 1210 },
    );
    await expect(print(db, input, tools)).rejects.toThrow("nggak ada di D-133-JTB");
  });
});
