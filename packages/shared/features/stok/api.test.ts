import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, resetSupabaseMock } from "../../../../test/helpers/supabaseMock";

const supabaseMock = createSupabaseMock();
vi.mock("../../lib/supabase", () => ({ supabase: supabaseMock }));

const ok = (data) => ({ data: { data }, error: null });
const serverError = (message) => ({ data: { error: message }, error: null });

const { fetchStokByLocation } = await import("./api");

const row = (over = {}) => ({
  id: "1",
  kode: "D-07-OSK",
  size: "Midi",
  warna: "HITAM",
  gudang: 5,
  cideng: 0,
  tegalgubug: 0,
  ngorder: 0,
  ...over,
});

describe("fetchStokByLocation", () => {
  beforeEach(() => {
    resetSupabaseMock(supabaseMock);
  });

  it("mengembalikan array kosong tanpa memanggil server saat location kosong", async () => {
    await expect(fetchStokByLocation(null)).resolves.toEqual([]);
    await expect(fetchStokByLocation("")).resolves.toEqual([]);
    expect(supabaseMock.functions.invoke).not.toHaveBeenCalled();
  });

  it("meminta stok lokasi ke function stok dan mengembalikan data", async () => {
    const data = [row()];
    supabaseMock.functions.invoke.mockResolvedValueOnce(ok(data));

    await expect(fetchStokByLocation("gudang")).resolves.toEqual(data);
    expect(supabaseMock.functions.invoke).toHaveBeenCalledWith("stok", {
      body: { action: "by-location", input: { location: "gudang" } },
    });
  });

  it("bisa lokasi ngorder dan kolom ngorder ikut terbaca", async () => {
    const data = [row({ gudang: 0, ngorder: 3 })];
    supabaseMock.functions.invoke.mockResolvedValueOnce(ok(data));

    const result = await fetchStokByLocation("ngorder");
    expect(result[0].ngorder).toBe(3);
  });

  it("menolak lokasi yang tidak dikenal tanpa memanggil server", async () => {
    await expect(fetchStokByLocation("invalid" as never)).rejects.toThrow();
    expect(supabaseMock.functions.invoke).not.toHaveBeenCalled();
  });

  it("menolak baris yang bentuknya tidak sesuai", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce(ok([{ id: "1" }]));
    await expect(fetchStokByLocation("cideng")).rejects.toThrow();
  });

  it("meneruskan pesan error dari server", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce(serverError("query failed"));
    await expect(fetchStokByLocation("tegalgubug")).rejects.toThrow("query failed");
  });
});
