import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import { createSupabaseMock, resetSupabaseMock } from "../../../../../test/helpers/supabaseMock";

const supabaseMock = createSupabaseMock();
vi.mock("@deera/shared/lib/supabase", () => ({ supabase: supabaseMock }));

const { fetchProducts } = await import("./api");

const invoke = supabaseMock.functions.invoke as unknown as Mock;

const validProduct = {
  kode: "D-07-OSK",
  nama: "Gamis Oscar",
  bahan: "OSK",
  image: null,
  video: null,
  seri_warna: null,
  detail: [],
  variants: [{ size: "Midi", ld: 110, pb: 130 }],
  warna: ["HITAM"],
  warna_images: null,
  position: 0,
  created_at: "2026-01-01T00:00:00",
};

function respond(data: unknown) {
  invoke.mockResolvedValueOnce({ data: { data }, error: null });
}

describe("fetchProducts (lewat Edge Function products, aksi listPublic)", () => {
  beforeEach(() => {
    resetSupabaseMock(supabaseMock);
  });

  it("memanggil Edge Function products dengan aksi listPublic", async () => {
    respond([validProduct]);

    const result = await fetchProducts();

    expect(invoke).toHaveBeenCalledWith("products", {
      body: { action: "listPublic", input: {} },
    });
    expect(supabaseMock.from).not.toHaveBeenCalled();
    expect(result).toEqual([validProduct]);
  });

  it("hpp tidak ada di hasil walau server ikut mengirimnya", async () => {
    respond([{ ...validProduct, hpp: 90000 }]);

    const result = await fetchProducts();

    expect(result[0]).not.toHaveProperty("hpp");
  });

  it("harga tidak ada di hasil walau server ikut mengirimnya", async () => {
    respond([{ ...validProduct, variants: [{ size: "Midi", harga: 150000 }] }]);

    const result = await fetchProducts();

    expect(result[0]?.variants).toEqual([{ size: "Midi" }]);
  });

  it("melempar error saat data tidak sesuai schema (kolom wajib hilang)", async () => {
    respond([{ kode: "D-07-OSK" }]);

    await expect(fetchProducts()).rejects.toThrow();
  });

  it("melempar pesan error dari server", async () => {
    const context = new Response(JSON.stringify({ error: "network down" }), { status: 400 });
    invoke.mockResolvedValueOnce({ data: null, error: { context } });

    await expect(fetchProducts()).rejects.toThrow("network down");
  });
});
