import { beforeEach, expect, it, vi } from "vitest";

vi.mock("./supabase", () => ({ supabase: { rpc: vi.fn() } }));

import { fetchBatchStock } from "./batchStock";
import { supabase } from "./supabase";

const answers = (v: unknown) => vi.mocked(supabase.rpc).mockResolvedValue(v as never);

beforeEach(() => vi.mocked(supabase.rpc).mockReset());

it("asks for the given codes, or for everything still unchecked", async () => {
  const row = { kode: "D-01", size: "Midi", warna: "ABU", unchecked: 4 };
  answers({ data: [row], error: null });
  expect(await fetchBatchStock(["D-01"])).toEqual([row]);
  expect(supabase.rpc).toHaveBeenCalledWith("get_batch_stock", { p_kodes: ["D-01"] });
  await fetchBatchStock();
  expect(supabase.rpc).toHaveBeenLastCalledWith("get_batch_stock", { p_kodes: null });
});

it("has nothing while the server part isn't installed yet", async () => {
  answers({ data: null, error: { code: "PGRST202" } });
  expect(await fetchBatchStock()).toEqual([]);
});

it("does not take a failed request for nothing", async () => {
  answers({ data: null, error: { code: "", message: "Failed to fetch" } });
  await expect(fetchBatchStock()).rejects.toMatchObject({ message: "Failed to fetch" });
});
