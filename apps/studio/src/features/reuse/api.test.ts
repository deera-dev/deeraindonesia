import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

import { supabase } from "@deera/shared/lib/supabase";
import { fetchSources, fetchTargets, reusePhotos } from "./api";
import { source, target } from "./testData";

const invoke = vi.mocked(supabase.functions.invoke);
const respond = (data: unknown) =>
  invoke.mockResolvedValueOnce({ data: { data }, error: null } as never);
const actions = () =>
  invoke.mock.calls.map(([, o]) => (o?.body as { action: string } | undefined)?.action);

beforeEach(() => vi.clearAllMocks());

describe("lists", () => {
  it("reads sources and targets", async () => {
    respond({ target, sources: [source] });
    expect((await fetchSources("D-133-JTB", "")).sources).toEqual([source]);
    respond({ source, products: [{ ...target, twin: true, hasPhotos: false }] });
    expect((await fetchTargets("s1", "")).products).toHaveLength(1);
  });
});

describe("reusePhotos", () => {
  const input = {
    sourceId: "s1",
    kode: "D-133-JTB",
    picks: [{ key: "main", warna: "HITAM" }],
    prints: ["c1", "c2"],
    size: "Gamis",
  };

  it("copies first, then makes each collage with the new size", async () => {
    respond({ setId: "new", photos: 2 });
    respond({ generationId: "g1" });
    respond({ generationId: "g2" });
    const onPrint = vi.fn();
    expect(await reusePhotos(input, onPrint)).toEqual({ setId: "new", failedPrints: 0 });
    expect(actions()).toEqual(["copy", "print", "print"]);
    expect(invoke.mock.calls[1]?.[1]?.body).toEqual({
      action: "print",
      input: { setId: "new", sourceId: "c1", size: "Gamis" },
    });
    expect(onPrint.mock.calls).toEqual([[0], [1]]);
  });

  it("keeps the photos when a collage fails", async () => {
    respond({ setId: "new", photos: 2 });
    invoke.mockResolvedValueOnce({ data: null, error: new Error("x") } as never);
    respond({ generationId: "g2" });
    expect(await reusePhotos(input)).toEqual({ setId: "new", failedPrints: 1 });
  });

  it("makes no collage when the copy fails", async () => {
    invoke.mockResolvedValueOnce({ data: null, error: new Error("x") } as never);
    await expect(reusePhotos(input)).rejects.toThrow("gagal disalin");
    expect(actions()).toEqual(["copy"]);
  });
});
