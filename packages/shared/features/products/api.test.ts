import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, resetSupabaseMock } from "../../../../test/helpers/supabaseMock";

const supabaseMock = createSupabaseMock();
vi.mock("../../lib/supabase", () => ({ supabase: supabaseMock }));

const ok = (data) => ({ data: { data }, error: null });
const serverError = (message) => ({ data: { error: message }, error: null });

const { fetchProducts } = await import("./api");

const validProduct = {
  kode: "D-07-OSK",
  bahan: "OSK",
  hpp: 50000,
  image: null,
  video: null,
  seri_warna: null,
  detail: [],
  variants: [{ size: "Midi", harga: 150000, ld: 110, pb: 130 }],
  warna: ["HITAM"],
  warna_images: null,
  position: 0,
  created_at: "2026-01-01T00:00:00",
};

describe("fetchProducts", () => {
  beforeEach(() => {
    resetSupabaseMock(supabaseMock);
  });

  it("meminta daftar produk ke function products dan membuang nama lama", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce(
      ok([{ ...validProduct, nama: "Gamis Lama" }]),
    );

    await expect(fetchProducts()).resolves.toEqual([validProduct]);
    expect(supabaseMock.functions.invoke).toHaveBeenCalledWith("products", {
      body: { action: "list", input: undefined },
    });
  });

  it("melempar error saat data tidak sesuai schema (kolom wajib hilang)", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce(ok([{ kode: "D-07-OSK" }]));
    await expect(fetchProducts()).rejects.toThrow();
  });

  it("meneruskan pesan error dari server", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce(serverError("network down"));
    await expect(fetchProducts()).rejects.toThrow("network down");
  });
});
