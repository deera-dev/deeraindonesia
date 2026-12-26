import { describe, expect, it } from "vitest";
import { callerRole, denyUnlessRole } from "./caller";

function tokenFor(payload: Record<string, unknown>) {
  const enc = (o: unknown) =>
    btoa(JSON.stringify(o)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
  return `${enc({ alg: "HS256", typ: "JWT" })}.${enc(payload)}.sig`;
}

function req(token?: string) {
  return new Request("https://x/functions/v1/f", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

describe("callerRole", () => {
  it("membaca peran dari token", () => {
    expect(callerRole(req(tokenFor({ role: "authenticated" })))).toBe("authenticated");
    expect(callerRole(req(tokenFor({ role: "service_role" })))).toBe("service_role");
    expect(callerRole(req(tokenFor({ role: "anon" })))).toBe("anon");
  });

  it("null untuk token kosong, rusak, atau peran tidak dikenal", () => {
    expect(callerRole(req())).toBeNull();
    expect(callerRole(req("bukan-token"))).toBeNull();
    expect(callerRole(req("a.%%%.c"))).toBeNull();
    expect(callerRole(req(tokenFor({ role: "admin" })))).toBeNull();
  });
});

describe("denyUnlessRole", () => {
  const headers = { "Access-Control-Allow-Origin": "*" };

  it("lolos untuk peran yang diizinkan", () => {
    expect(
      denyUnlessRole(req(tokenFor({ role: "authenticated" })), ["authenticated"], headers),
    ).toBeNull();
  });

  it("menolak pengunjung tanpa login dengan 401", async () => {
    const res = denyUnlessRole(
      req(tokenFor({ role: "anon" })),
      ["authenticated", "service_role"],
      headers,
    );
    expect(res?.status).toBe(401);
    expect(res?.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(await res?.json()).toEqual({ error: "Akses ditolak" });
  });

  it("fungsi khusus jadwal hanya menerima service role", () => {
    expect(
      denyUnlessRole(req(tokenFor({ role: "authenticated" })), ["service_role"], headers)?.status,
    ).toBe(401);
    expect(
      denyUnlessRole(req(tokenFor({ role: "service_role" })), ["service_role"], headers),
    ).toBeNull();
  });
});
