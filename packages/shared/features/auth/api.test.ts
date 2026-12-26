import { beforeEach, describe, expect, it, vi } from "vitest";

const signInWithPassword = vi.fn();
const signOutMock = vi.fn();
const getUser = vi.fn();
const invokeEdgeFunction = vi.fn();

vi.mock("../../lib/edgeFunction", () => ({ invokeEdgeFunction }));

vi.mock("../../lib/supabase", () => ({
  supabase: {
    auth: {
      signInWithPassword: (...args) => signInWithPassword(...args),
      signOut: (...args) => signOutMock(...args),
      getUser: (...args) => getUser(...args),
    },
  },
}));

const { signIn, signOut, getCurrentUser, displayName, upsertProfile, verifyPassword } =
  await import("./api");

describe("signIn", () => {
  beforeEach(() => {
    signInWithPassword.mockReset();
  });

  it("mengubah username menjadi email internal @deera.id, trim + lowercase", async () => {
    signInWithPassword.mockResolvedValue({ data: { user: {} }, error: null });

    await signIn("  Budi  ", "secret123");

    expect(signInWithPassword).toHaveBeenCalledWith({
      email: "budi@deera.id",
      password: "secret123",
    });
  });

  // BUG FIX (November 2026) — laporan admin: toggle "tampilkan password"
  // di beberapa device/browser tetap bikin keyboard mobile kapital-in huruf
  // pertama/setelah spasi walau autoCapitalize="none" sudah dipasang di
  // input-nya. Semua password akun Deera memang selalu lowercase, jadi
  // password dipaksa lowercase sebelum dikirim ke API, apa pun yang
  // sebenarnya ditik/dikapitalkan keyboard.
  it("memaksa password jadi lowercase sebelum dikirim ke API (fix bug capslock otomatis saat show password)", async () => {
    signInWithPassword.mockResolvedValue({ data: { user: {} }, error: null });

    await signIn("budi", "Secret123");

    expect(signInWithPassword).toHaveBeenCalledWith({
      email: "budi@deera.id",
      password: "secret123",
    });
  });

  it("meneruskan hasil dari supabase.auth.signInWithPassword", async () => {
    const response = { data: { user: { id: "u1" } }, error: null };
    signInWithPassword.mockResolvedValue(response);

    const result = await signIn("admin", "pw");

    expect(result).toBe(response);
  });
});

describe("verifyPassword", () => {
  beforeEach(() => {
    signInWithPassword.mockReset();
  });

  it("mengembalikan true saat signInWithPassword sukses (tidak ada error)", async () => {
    signInWithPassword.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });

    const result = await verifyPassword("budi@deera.id", "secret123");

    expect(signInWithPassword).toHaveBeenCalledWith({
      email: "budi@deera.id",
      password: "secret123",
    });
    expect(result).toBe(true);
  });

  it("mengembalikan false saat password salah (error dari signInWithPassword)", async () => {
    signInWithPassword.mockResolvedValue({ data: null, error: new Error("Invalid credentials") });

    const result = await verifyPassword("budi@deera.id", "salah");

    expect(result).toBe(false);
  });

  it("memaksa password jadi lowercase sebelum dikirim ke API", async () => {
    signInWithPassword.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });

    await verifyPassword("budi@deera.id", "Secret123");

    expect(signInWithPassword).toHaveBeenCalledWith({
      email: "budi@deera.id",
      password: "secret123",
    });
  });
});

describe("signOut", () => {
  it("memanggil supabase.auth.signOut dan meneruskan hasilnya", async () => {
    const response = { error: null };
    signOutMock.mockResolvedValue(response);

    const result = await signOut();

    expect(signOutMock).toHaveBeenCalled();
    expect(result).toBe(response);
  });
});

describe("getCurrentUser", () => {
  it("mengembalikan user dari supabase.auth.getUser", async () => {
    const user = { id: "u1", email: "budi@deera.id" };
    getUser.mockResolvedValue({ data: { user } });

    const result = await getCurrentUser();

    expect(result).toBe(user);
  });

  it("mengembalikan null/undefined apa adanya saat tidak ada user", async () => {
    getUser.mockResolvedValue({ data: { user: null } });

    const result = await getCurrentUser();

    expect(result).toBeNull();
  });
});

describe("displayName", () => {
  it("mengembalikan '-' saat user null", () => {
    expect(displayName(null)).toBe("-");
  });

  it("mengembalikan '-' saat user undefined", () => {
    expect(displayName(undefined)).toBe("-");
  });

  it("menggunakan full_name dari metadata jika ada, diubah ke uppercase", () => {
    const user = {
      user_metadata: { full_name: "budi santoso" },
      email: "budi@deera.id",
    };
    expect(displayName(user as never)).toBe("BUDI SANTOSO");
  });

  it("fallback ke username dari email (memangkas domain @deera.id) saat full_name tidak ada", () => {
    const user = { user_metadata: {}, email: "budi@deera.id" };
    expect(displayName(user as never)).toBe("BUDI");
  });

  it("fallback ke email penuh saat email bukan domain internal @deera.id", () => {
    const user = { email: "external@gmail.com" };
    expect(displayName(user as never)).toBe("EXTERNAL@GMAIL.COM");
  });

  it("fallback ke '-' saat full_name dan email keduanya tidak ada", () => {
    const user = { user_metadata: {} };
    expect(displayName(user as never)).toBe("-");
  });

  it("fallback ke '-' saat full_name kosong dan email persis sama dengan domain (toUsername menghasilkan string kosong)", () => {
    const user = { email: "@deera.id" };
    expect(displayName(user as never)).toBe("-");
  });
});

describe("upsertProfile", () => {
  beforeEach(() => {
    invokeEdgeFunction.mockReset().mockResolvedValue({ ok: true });
  });

  it("mengirim full_name dari user_metadata ke function profiles", async () => {
    const user = { id: "u1", email: "budi@deera.id", user_metadata: { full_name: "Budi Santoso" } };
    await upsertProfile(user as never);

    expect(invokeEdgeFunction).toHaveBeenCalledWith("profiles", "upsert", {
      full_name: "Budi Santoso",
    });
  });

  it("fallback full_name ke username dari email saat user_metadata.full_name kosong", async () => {
    const user = { id: "u2", email: "andi@deera.id", user_metadata: {} };
    await upsertProfile(user as never);

    expect(invokeEdgeFunction).toHaveBeenCalledWith("profiles", "upsert", { full_name: "andi" });
  });

  it("tidak melakukan apa pun saat user tidak punya id", async () => {
    await upsertProfile({ email: "x@deera.id" } as never);
    expect(invokeEdgeFunction).not.toHaveBeenCalled();
  });

  it("tidak melakukan apa pun saat user null/undefined", async () => {
    await upsertProfile(null);
    await upsertProfile(undefined);
    expect(invokeEdgeFunction).not.toHaveBeenCalled();
  });

  it("gagal upsert TIDAK melempar error (best-effort, fire-and-forget)", async () => {
    invokeEdgeFunction.mockRejectedValue(new Error("network down"));
    const user = { id: "u3", email: "citra@deera.id", user_metadata: { full_name: "Citra" } };
    await expect(upsertProfile(user as never)).resolves.toBeUndefined();
  });
});
