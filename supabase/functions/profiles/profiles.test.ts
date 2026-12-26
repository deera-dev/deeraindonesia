import { describe, expect, it } from "vitest";
import { fakeDb, opArgs } from "../_shared/fake-db.ts";
import { listProfiles, upsertOwnProfile } from "./profiles.ts";

describe("listProfiles", () => {
  it("reads id, email and name ordered by name", async () => {
    const rows = [{ id: "1", email: "a@deera.id", full_name: "A" }];
    const { db, calls } = fakeDb([{ data: rows }]);
    await expect(listProfiles(db)).resolves.toEqual(rows);
    expect(opArgs(calls[0], "select")[0]).toEqual(["id, email, full_name"]);
    expect(opArgs(calls[0], "order")[0]).toEqual(["full_name", { ascending: true }]);
  });

  it("handles no rows and passes errors on", async () => {
    await expect(listProfiles(fakeDb([{ data: null }]).db)).resolves.toEqual([]);
    await expect(listProfiles(fakeDb([{ error: new Error("x") }]).db)).rejects.toThrow("x");
  });
});

describe("upsertOwnProfile", () => {
  const user = { id: "u1", email: "budi@deera.id", user_metadata: { full_name: "Budi S" } };

  it("writes the signed-in user's own row, ignoring any id from the caller", async () => {
    const { db, calls } = fakeDb([{ error: null }], user);
    await expect(upsertOwnProfile(db, { id: "someone-else", full_name: "Budi" })).resolves.toEqual({
      ok: true,
    });
    const [row, opts] = opArgs(calls[0], "upsert")[0] as [Record<string, unknown>, unknown];
    expect(row).toMatchObject({ id: "u1", email: "budi@deera.id", full_name: "Budi" });
    expect(opts).toEqual({ onConflict: "id" });
  });

  it("falls back to the account name, then the email", async () => {
    const a = fakeDb([{ error: null }], user);
    await upsertOwnProfile(a.db, {});
    expect((opArgs(a.calls[0], "upsert")[0]?.[0] as { full_name: string }).full_name).toBe(
      "Budi S",
    );
    const b = fakeDb([{ error: null }], { id: "u2", email: "x@y.z" });
    await upsertOwnProfile(b.db, null);
    expect((opArgs(b.calls[0], "upsert")[0]?.[0] as { full_name: string }).full_name).toBe("x@y.z");
  });

  it("refuses when nobody is signed in and passes errors on", async () => {
    await expect(upsertOwnProfile(fakeDb([]).db, {})).rejects.toThrow("Belum masuk");
    const failed = fakeDb([{ error: new Error("rls") }], user);
    await expect(upsertOwnProfile(failed.db, {})).rejects.toThrow("rls");
  });
});
