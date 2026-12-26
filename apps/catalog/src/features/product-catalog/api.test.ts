import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, resetSupabaseMock } from "../../../../../test/helpers/supabaseMock";

const supabaseMock = createSupabaseMock();
vi.mock("@deera/shared/lib/supabase", () => ({ supabase: supabaseMock }));

const { fetchSoldOutKodes, fetchLimitedStokKodes, fetchBaruKodes, fetchTerlarisKodes } =
  await import("./api");

function respond(data) {
  supabaseMock.functions.invoke.mockResolvedValueOnce({ data: { data }, error: null });
}

function fail() {
  const context = new Response(JSON.stringify({ error: "boom" }), { status: 400 });
  supabaseMock.functions.invoke.mockResolvedValueOnce({ data: null, error: { context } });
}

function expectAction(action) {
  expect(supabaseMock.functions.invoke).toHaveBeenCalledWith("products", {
    body: { action, input: {} },
  });
}

beforeEach(() => {
  resetSupabaseMock(supabaseMock);
});

describe.each([
  ["fetchSoldOutKodes", fetchSoldOutKodes, "soldOut"],
  ["fetchLimitedStokKodes", fetchLimitedStokKodes, "limitedStok"],
  ["fetchBaruKodes", fetchBaruKodes, "baru"],
])("%s", (_name, fetchKodes, action) => {
  it("mengembalikan array kode dari Edge Function products", async () => {
    respond([{ kode: "D-01-OSK" }, { kode: "D-02-SFN" }]);

    const result = await fetchKodes();

    expectAction(action);
    expect(supabaseMock.rpc).not.toHaveBeenCalled();
    expect(result).toEqual(["D-01-OSK", "D-02-SFN"]);
  });

  it("mengembalikan [] saat error", async () => {
    fail();
    expect(await fetchKodes()).toEqual([]);
  });

  it("mengembalikan [] saat data null tanpa error", async () => {
    respond(null);
    expect(await fetchKodes()).toEqual([]);
  });
});

describe("fetchTerlarisKodes", () => {
  it("mengembalikan array {kode, periode} apa adanya", async () => {
    const rows = [
      { kode: "D-05-OSK", periode: "7d" },
      { kode: "D-06-SFN", periode: "30d" },
    ];
    respond(rows);

    const result = await fetchTerlarisKodes();

    expectAction("terlaris");
    expect(result).toEqual(rows);
  });

  it("mengembalikan [] saat error", async () => {
    fail();
    expect(await fetchTerlarisKodes()).toEqual([]);
  });

  it("mengembalikan [] saat data null tanpa error", async () => {
    respond(null);
    expect(await fetchTerlarisKodes()).toEqual([]);
  });
});
