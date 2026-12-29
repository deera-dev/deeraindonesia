export type CallerRole = "anon" | "authenticated" | "service_role";

export function callerRole(req: Request): CallerRole | null {
  const auth = req.headers.get("Authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const role = JSON.parse(json)?.role;
    return role === "anon" || role === "authenticated" || role === "service_role" ? role : null;
  } catch {
    return null;
  }
}

export function denyUnlessRole(
  req: Request,
  allowed: CallerRole[],
  headers: Record<string, string>,
): Response | null {
  const role = callerRole(req);
  if (role && allowed.includes(role)) return null;
  return new Response(JSON.stringify({ error: "Akses ditolak" }), {
    status: 401,
    headers: { ...headers, "Content-Type": "application/json" },
  });
}
