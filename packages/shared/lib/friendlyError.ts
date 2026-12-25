interface ErrorLike {
  message?: string;
  code?: string;
  status?: number;
}

export function errorHint(err: unknown): string {
  const e = (typeof err === "object" && err !== null ? err : { message: String(err) }) as ErrorLike;
  const msg = (e.message ?? "").toLowerCase();
  if (
    (typeof navigator !== "undefined" && navigator.onLine === false) ||
    msg.includes("failed to fetch") ||
    msg.includes("network") ||
    msg.includes("load failed")
  ) {
    return "Periksa internet lalu coba lagi.";
  }
  if (
    e.code === "42501" ||
    e.status === 401 ||
    e.status === 403 ||
    msg.includes("permission denied") ||
    msg.includes("jwt")
  ) {
    return "Akun ini tidak punya izin. Coba keluar lalu masuk lagi.";
  }
  if (e.code === "23505" || msg.includes("duplicate key")) {
    return "Data yang sama sudah ada.";
  }
  return "Coba lagi. Kalau masih gagal, hubungi admin.";
}

export function friendlyError(action: string, err: unknown): string {
  console.error(`[${action}]`, err);
  return `Gagal ${action}. ${errorHint(err)}`;
}
