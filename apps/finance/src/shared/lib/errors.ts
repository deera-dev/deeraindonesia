const NETWORK = /failed to fetch|network ?error|network request failed|load failed|fetch failed/i;
const SESSION = /jwt|refresh token|not authenticated|session/i;
const PERMISSION = /permission denied|row-level security|not authorized|forbidden/i;
const TIMEOUT = /timeout|timed out|statement canceled/i;

function reasonFor(err: unknown): string {
  const e = (err ?? {}) as { message?: unknown; code?: unknown; status?: unknown };
  const message = typeof e.message === "string" ? e.message : String(err ?? "");
  const code = typeof e.code === "string" ? e.code : "";

  if (NETWORK.test(message)) return "Koneksi internet terputus. Cek internet lalu coba lagi.";
  if (code === "PGRST301" || e.status === 401 || SESSION.test(message))
    return "Sesi login sudah habis. Keluar lalu masuk lagi.";
  if (code === "42501" || e.status === 403 || PERMISSION.test(message))
    return "Akun ini tidak punya izin untuk melakukannya. Hubungi admin.";
  if (code === "23505") return "Data yang sama sudah ada.";
  if (code === "23503") return "Data ini masih dipakai di catatan lain.";
  if (code === "57014" || TIMEOUT.test(message))
    return "Server terlalu lama menjawab. Coba lagi sebentar lagi.";
  if (err instanceof Error && err.constructor === Error && !code && message) return message;
  if (!message) return "Coba lagi. Kalau masih gagal, hubungi admin.";
  return `Coba lagi. Kalau masih gagal, kirim pesan ini ke admin: ${message}`;
}

export function errorText(action: string, err: unknown): string {
  return `${action} ${reasonFor(err)}`;
}
