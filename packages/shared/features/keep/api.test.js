import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, resetSupabaseMock } from "../../../../test/helpers/supabaseMock";

const supabaseMock = createSupabaseMock();
vi.mock("../../lib/supabase", () => ({ supabase: supabaseMock }));

const ok = (data) => ({ data: { data }, error: null });
const serverError = (message) => ({ data: { error: message }, error: null });

const { fetchActiveKeepItems } = await import("./api");

describe("fetchActiveKeepItems", () => {
  beforeEach(() => {
    resetSupabaseMock(supabaseMock);
  });

  it("meminta item keep aktif ke function keep", async () => {
    const items = [
      { kode: "D-07-OSK", qty: 2 },
      { kode: "D-08-OSK", qty: 1 },
    ];
    supabaseMock.functions.invoke.mockResolvedValueOnce(ok(items));

    await expect(fetchActiveKeepItems()).resolves.toEqual(items);
    expect(supabaseMock.functions.invoke).toHaveBeenCalledWith("keep", {
      body: { action: "active-items", input: undefined },
    });
  });

  it("mengembalikan array kosong saat data null", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce(ok(null));
    await expect(fetchActiveKeepItems()).resolves.toEqual([]);
  });

  it("meneruskan pesan error dari server", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce(serverError("query failed"));
    await expect(fetchActiveKeepItems()).rejects.toThrow("query failed");
  });
});
