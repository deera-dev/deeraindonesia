import type { BlastTarget } from "./schema";

export { buildWaLink, normalizePhone } from "../../shared/waLink";

export function composeBlastMessage(baseText: string | null | undefined): string {
  return (baseText ?? "").trim();
}

export function applyTemplatePlaceholders(
  message: string | null | undefined,
  target: { nama?: string | null } | null | undefined,
): string {
  const nama = target?.nama?.trim();
  if (!nama) return message ?? "";
  return (message ?? "").replaceAll("{{nama}}", nama);
}

export function calcProgress(targets: BlastTarget[] | null | undefined) {
  const total = targets?.length ?? 0;
  const terkirim = (targets ?? []).filter((t) => t.status === "terkirim").length;
  const dilewati = (targets ?? []).filter((t) => t.status === "dilewati").length;
  const pending = total - terkirim - dilewati;
  const selesai = total > 0 && pending === 0;
  return { total, terkirim, dilewati, pending, selesai };
}

/** People with a number come first; those without can only be skipped. */
export function splitTargets(targets: BlastTarget[] | null | undefined) {
  const list = targets ?? [];
  const pending = list.filter((t) => t.status === "pending");
  const next = pending.find((t) => t.no_hp) ?? pending[0] ?? null;
  return {
    next,
    waiting: pending.filter((t) => t !== next),
    done: list.filter((t) => t.status !== "pending"),
  };
}

interface TargetContact {
  nama: string;
  no_hp?: string | null;
  daerah?: string | null;
  status_approach?: string | null;
}

export function filterTargets<T extends TargetContact>(
  list: T[],
  { tab, search, belumSaja }: { tab: string; search: string; belumSaja: boolean },
): T[] {
  const q = search.trim().toLowerCase();
  return list.filter((c) => {
    if (tab === "toko" && belumSaja && c.status_approach === "sudah") return false;
    if (!q) return true;
    return (
      c.nama.toLowerCase().includes(q) ||
      (c.no_hp ?? "").toLowerCase().includes(q) ||
      (tab === "toko" && (c.daerah ?? "").toLowerCase().includes(q))
    );
  });
}
