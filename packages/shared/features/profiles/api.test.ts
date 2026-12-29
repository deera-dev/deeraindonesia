import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, resetSupabaseMock } from "../../../../test/helpers/supabaseMock";

const supabaseMock = createSupabaseMock();
vi.mock("../../lib/supabase", () => ({ supabase: supabaseMock }));

const ok = (data) => ({ data: { data }, error: null });
const serverError = (message) => ({ data: { error: message }, error: null });

const { fetchAllProfiles } = await import("./api");

describe("fetchAllProfiles", () => {
  beforeEach(() => {
    resetSupabaseMock(supabaseMock);
  });

  it("meminta daftar profil ke function profiles", async () => {
    const data = [
      { id: "u1", email: "andi@deera.id", full_name: "Andi" },
      { id: "u2", email: "budi@deera.id", full_name: "Budi" },
    ];
    supabaseMock.functions.invoke.mockResolvedValueOnce(ok(data));

    await expect(fetchAllProfiles()).resolves.toEqual(data);
    expect(supabaseMock.functions.invoke).toHaveBeenCalledWith("profiles", {
      body: { action: "list", input: undefined },
    });
  });

  it("menolak baris profil yang bentuknya tidak sesuai", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce(
      ok([{ id: 1, email: null, full_name: null }]),
    );
    await expect(fetchAllProfiles()).rejects.toThrow();
  });

  it("meneruskan pesan error dari server", async () => {
    supabaseMock.functions.invoke.mockResolvedValueOnce(serverError("query failed"));
    await expect(fetchAllProfiles()).rejects.toThrow("query failed");
  });
});
