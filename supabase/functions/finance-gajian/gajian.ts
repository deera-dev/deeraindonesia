export type Team = "potong" | "qc" | "kreatif" | "cmt" | "finishing";

type FieldKind = "uuid" | "uuid?" | "int" | "text?" | "date?" | "items";

const TEAM_FIELDS: Record<Team, { table: string; fields: Record<string, FieldKind> }> = {
  potong: {
    table: "gaji_potong",
    fields: {
      gajian_id: "uuid",
      karyawan_id: "uuid?",
      jumlah_pola: "int",
      jumlah_sampel: "int",
      qty_potongan: "int",
      tarif_potongan: "int",
      total_upah: "int",
      catatan: "text?",
    },
  },
  qc: {
    table: "gaji_qc",
    fields: {
      gajian_id: "uuid",
      karyawan_id: "uuid?",
      kode_produk: "text?",
      jumlah_pcs: "int",
      total_upah: "int",
      catatan: "text?",
    },
  },
  kreatif: {
    table: "gaji_kreatif",
    fields: {
      gajian_id: "uuid",
      karyawan_id: "uuid?",
      jumlah_video: "int",
      jumlah_foto: "int",
      jumlah_logo: "int",
      total_upah: "int",
      catatan: "text?",
    },
  },
  cmt: {
    table: "gaji_cmt",
    fields: {
      gajian_id: "uuid",
      nama_vendor: "text?",
      no_rekening: "text?",
      nama_bank: "text?",
      tanggal_kirim: "date?",
      tanggal_terima: "date?",
      jumlah_kirim: "int",
      jumlah_terima: "int",
      harga_upah: "int",
      total_upah: "int",
      catatan: "text?",
    },
  },
  finishing: {
    table: "gaji_finishing",
    fields: {
      gajian_id: "uuid",
      karyawan_id: "uuid?",
      items: "items",
      total_upah: "int",
      catatan: "text?",
    },
  },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function tableFor(team: Team): string {
  return TEAM_FIELDS[team].table;
}

export function parseTeam(raw: unknown): Team {
  if (typeof raw === "string" && raw in TEAM_FIELDS) return raw as Team;
  throw new Error("Jenis tim tidak dikenal.");
}

export function parseId(raw: unknown, label = "Data gaji tidak ditemukan."): string {
  if (typeof raw !== "string" || !UUID.test(raw.trim())) throw new Error(label);
  return raw.trim();
}

function parseField(key: string, kind: FieldKind, value: unknown): unknown {
  switch (kind) {
    case "uuid":
      if (key === "gajian_id") return parseId(value, "Periode gajian tidak ditemukan.");
      return parseId(value);
    case "uuid?":
      if (value == null || value === "") return null;
      return parseId(value, "Karyawan tidak ditemukan.");
    case "int":
      if (value == null) return 0;
      if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
        throw new Error("Angka harus bulat dan tidak boleh minus.");
      }
      return value;
    case "text?":
      if (value == null) return null;
      if (typeof value !== "string") throw new Error("Isian teks tidak valid.");
      return value;
    case "date?":
      if (value == null || value === "") return null;
      if (typeof value !== "string" || !DATE.test(value)) throw new Error("Tanggal tidak valid.");
      return value;
    case "items":
      if (value == null) return [];
      if (!Array.isArray(value) || value.some((it) => typeof it !== "object" || it === null)) {
        throw new Error("Daftar item finishing tidak valid.");
      }
      return value;
  }
}

export function parseTeamPayload(team: Team, raw: unknown): Record<string, unknown> {
  const p = (raw ?? {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, kind] of Object.entries(TEAM_FIELDS[team].fields)) {
    if (!(key in p) && kind !== "uuid") continue;
    out[key] = parseField(key, kind, p[key]);
  }
  return out;
}

export interface SaveTeamInput {
  team: Team;
  id: string | null;
  payload: Record<string, unknown>;
}

export function parseSaveTeamInput(raw: unknown): SaveTeamInput {
  const input = (raw ?? {}) as { team?: unknown; id?: unknown; payload?: unknown };
  const team = parseTeam(input.team);
  const id = input.id == null || input.id === "" ? null : parseId(input.id);
  return { team, id, payload: parseTeamPayload(team, input.payload) };
}

export function parseRemoveTeamInput(raw: unknown): { team: Team; id: string } {
  const input = (raw ?? {}) as { team?: unknown; id?: unknown };
  return { team: parseTeam(input.team), id: parseId(input.id) };
}

export interface SaveRequestInput {
  gajianId: string;
  update: {
    pettycash: number;
    tambahan: unknown[];
    kasbon_deductions: unknown[];
    total_request: number;
  };
}

function nonNegativeInt(value: unknown, label: string): number {
  if (value == null) return 0;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new Error(`${label} harus angka bulat dan tidak boleh minus.`);
  }
  return value;
}

function objectList(value: unknown, label: string): unknown[] {
  if (value == null) return [];
  if (!Array.isArray(value) || value.some((it) => typeof it !== "object" || it === null)) {
    throw new Error(`${label} tidak valid.`);
  }
  return value;
}

export function parseSaveRequestInput(raw: unknown): SaveRequestInput {
  const input = (raw ?? {}) as Record<string, unknown>;
  return {
    gajianId: parseId(input.gajianId, "Periode gajian tidak ditemukan."),
    update: {
      pettycash: nonNegativeInt(input.pettycash, "Petty cash"),
      tambahan: objectList(input.tambahan, "Daftar tambahan"),
      kasbon_deductions: objectList(input.kasbonDeductions, "Daftar potongan kasbon"),
      total_request: nonNegativeInt(input.totalRequest, "Total request"),
    },
  };
}

export interface KancingCandidate {
  kode_produk: string;
  kancing: number;
}

export function parseKancingCandidates(raw: unknown): KancingCandidate[] {
  const items = (raw as { items?: unknown } | null)?.items;
  if (items == null) return [];
  if (!Array.isArray(items)) throw new Error("Daftar item finishing tidak valid.");
  const out: KancingCandidate[] = [];
  for (const it of items) {
    const row = (it ?? {}) as { kode_produk?: unknown; kancing_per_pcs?: unknown };
    const kode = typeof row.kode_produk === "string" ? row.kode_produk.trim() : "";
    const kancing = Number(row.kancing_per_pcs);
    if (!kode || !(kancing > 0)) continue;
    if (out.some((c) => c.kode_produk === kode)) continue;
    out.push({ kode_produk: kode, kancing });
  }
  return out;
}

export function pickKancingUpdates(
  candidates: KancingCandidate[],
  templates: { kode_produk: string; kancing_qty: number | null }[],
): KancingCandidate[] {
  return candidates.filter((c) => {
    const tpl = templates.find((t) => t.kode_produk === c.kode_produk);
    return tpl != null && !(Number(tpl.kancing_qty) > 0);
  });
}

export function dbError(error: { code?: string; message?: string }): Error {
  if (error.code === "23505") return new Error("Data yang sama sudah ada.");
  if (error.code === "23503") return new Error("Data ini masih dipakai di catatan lain.");
  if (error.code === "42501") {
    return new Error("Akun ini tidak punya izin untuk melakukannya. Hubungi admin.");
  }
  return new Error(
    `Coba lagi. Kalau masih gagal, kirim pesan ini ke admin: ${error.message ?? "galat database"}`,
  );
}

export type ListTeam = "potong" | "jahit" | "qc" | "kreatif" | "cmt";
export type RincianTeam = "potong" | "jahit" | "qc" | "kreatif" | "finishing";

const KARYAWAN_RINCIAN = "karyawan(nama, no_rekening, nama_bank, tim), total_upah";

const LIST_SELECT: Record<ListTeam, { table: string; select: string }> = {
  potong: { table: "gaji_potong", select: "*, karyawan(nama)" },
  jahit: { table: "gaji_jahit", select: "*, karyawan(nama)" },
  qc: { table: "gaji_qc", select: "*, karyawan(nama)" },
  kreatif: { table: "gaji_kreatif", select: "*, karyawan(nama)" },
  cmt: { table: "gaji_cmt", select: "*" },
};

const RINCIAN_SELECT: Record<RincianTeam, { table: string; select: string }> = {
  potong: {
    table: "gaji_potong",
    select: `${KARYAWAN_RINCIAN}, jumlah_pola, jumlah_sampel, qty_potongan, tarif_potongan`,
  },
  jahit: { table: "gaji_jahit", select: `${KARYAWAN_RINCIAN}, kartu_items, permak_items` },
  qc: { table: "gaji_qc", select: `${KARYAWAN_RINCIAN}, jumlah_pcs` },
  kreatif: {
    table: "gaji_kreatif",
    select: `${KARYAWAN_RINCIAN}, jumlah_video, jumlah_foto, jumlah_logo`,
  },
  finishing: { table: "gaji_finishing", select: `${KARYAWAN_RINCIAN}, items` },
};

export function listQueryFor(raw: unknown): { table: string; select: string; gajianId: string } {
  const input = (raw ?? {}) as { team?: unknown; gajianId?: unknown };
  const team = input.team;
  if (typeof team !== "string" || !(team in LIST_SELECT))
    throw new Error("Jenis tim tidak dikenal.");
  return {
    ...LIST_SELECT[team as ListTeam],
    gajianId: parseId(input.gajianId, "Periode gajian tidak ditemukan."),
  };
}

export function rincianQueryFor(raw: unknown): { table: string; select: string; gajianId: string } {
  const input = (raw ?? {}) as { team?: unknown; gajianId?: unknown };
  const team = input.team;
  if (typeof team !== "string" || !(team in RINCIAN_SELECT)) {
    throw new Error("Jenis tim tidak dikenal.");
  }
  return {
    ...RINCIAN_SELECT[team as RincianTeam],
    gajianId: parseId(input.gajianId, "Periode gajian tidak ditemukan."),
  };
}

export function parseGajianId(raw: unknown): string {
  return parseId(
    (raw as { gajianId?: unknown } | null)?.gajianId,
    "Periode gajian tidak ditemukan.",
  );
}

export function parseOptionalKode(raw: unknown): string | null {
  const kode = (raw as { kode?: unknown } | null)?.kode;
  if (kode == null || kode === "") return null;
  if (typeof kode !== "string") throw new Error("Kode produk tidak valid.");
  return kode;
}

export function parseKodes(raw: unknown): string[] {
  const kodes = (raw as { kodes?: unknown } | null)?.kodes;
  if (kodes == null) return [];
  if (!Array.isArray(kodes) || kodes.some((k) => typeof k !== "string" || !k.trim())) {
    throw new Error("Daftar kode produk tidak valid.");
  }
  return [...new Set(kodes as string[])];
}

export interface IntakeCheck {
  cardId: string | null;
  cmtKirimId: string | null;
  kode: string;
  size: string;
  warna: string;
}

export function parseIntakeChecks(raw: unknown): {
  gajianFinishingId: string | null;
  rows: IntakeCheck[];
} {
  const input = (raw ?? {}) as { gajianFinishingId?: unknown; rows?: unknown };
  const gajianFinishingId =
    input.gajianFinishingId == null || input.gajianFinishingId === ""
      ? null
      : parseId(input.gajianFinishingId);
  if (input.rows != null && !Array.isArray(input.rows)) {
    throw new Error("Daftar stok masuk tidak valid.");
  }
  const rows = ((input.rows ?? []) as Record<string, unknown>[]).map((r) => {
    const text = (v: unknown) => (typeof v === "string" ? v : "");
    return {
      cardId: r?.cardId ? parseId(r.cardId, "Kartu jahit tidak ditemukan.") : null,
      cmtKirimId: r?.cmtKirimId ? parseId(r.cmtKirimId, "Kiriman CMT tidak ditemukan.") : null,
      kode: text(r?.kode),
      size: text(r?.size),
      warna: text(r?.warna),
    };
  });
  return { gajianFinishingId, rows };
}

export function sumUpah(rows: { total_upah?: number | null }[] | null | undefined): number {
  return (rows ?? []).reduce((s, r) => s + (Number(r.total_upah) || 0), 0);
}

export function uniqueKaryawanIds(
  lists: ({ karyawan_id?: string | null }[] | null | undefined)[],
): string[] {
  const ids = lists.flatMap((rows) => (rows ?? []).map((r) => r.karyawan_id));
  return [...new Set(ids.filter((id): id is string => Boolean(id)))];
}

export interface IntakeBatch {
  id: string;
  sizes?: { size?: string; warna?: { warna?: string; qty?: number | string }[] | null }[] | null;
}

export interface IntakeCard {
  id: string;
  batch_id?: string | null;
  size: string;
  warna: string;
  qty: number;
  cmt_jahit_kirim_id?: string | null;
  stok_masuk_log?: { id: string }[] | null;
}

type Counts = Record<string, Record<string, Record<string, number>>>;

function batchPairs(batch: IntakeBatch) {
  return (batch.sizes ?? []).flatMap((s) =>
    (s.warna ?? [])
      .map((w) => ({ size: s.size ?? "", warna: w.warna ?? "", qty: Number(w.qty) || 0 }))
      .filter((p) => p.qty > 0),
  );
}

export function cutTotal(batches: IntakeBatch[]): number {
  return batches.flatMap(batchPairs).reduce((sum, p) => sum + p.qty, 0);
}

/**
 * The cards that stand for pieces of their batch as it is now. After a size or color change a
 * finished card keeps its old name: it then counts as the new one, and a second card for the same
 * pieces doesn't count once the old one went into stock.
 */
export function currentCards<T extends IntakeCard>(cards: T[], batches: IntakeBatch[]): T[] {
  const kept = new Map<string, T>();
  for (const batch of batches) {
    const pairs = batchPairs(batch);
    const own = cards.filter((c) => c.batch_id === batch.id);
    if (pairs.length === 0) {
      for (const c of own) kept.set(c.id, c);
      continue;
    }
    const fits = (c: T, p: { size: string; warna: string }) =>
      c.size === p.size && c.warna === p.warna;
    const old = own.filter((c) => !pairs.some((p) => fits(c, p)));
    const take = (match: (c: T) => boolean) => {
      const i = old.findIndex(match);
      return i < 0 ? undefined : old.splice(i, 1)[0];
    };
    for (const p of pairs) {
      const card = own.find((c) => fits(c, p));
      if (!card) continue;
      const covered =
        !card.stok_masuk_log?.length &&
        take((c) => c.warna === p.warna && c.qty === p.qty && !!c.stok_masuk_log?.length);
      if (!covered) kept.set(card.id, card);
    }
    for (const p of pairs) {
      if (own.some((c) => fits(c, p))) continue;
      const card =
        take((c) => c.warna === p.warna && c.qty === p.qty) ??
        take((c) => c.warna === p.warna) ??
        take((c) => c.size === p.size && c.qty === p.qty);
      if (card) kept.set(card.id, { ...card, size: p.size, warna: p.warna });
    }
  }
  const known = new Set(batches.map((b) => b.id));
  return cards.flatMap((c) => (c.batch_id && known.has(c.batch_id) ? (kept.get(c.id) ?? []) : c));
}

/** Sold pieces plus the ones sent to a customer but not paid yet: both have left the stock. */
export function addCounts(a: Counts | null | undefined, b: Counts | null | undefined): Counts {
  const out: Counts = {};
  for (const map of [a, b]) {
    for (const [kode, sizes] of Object.entries(map ?? {})) {
      for (const [size, colors] of Object.entries(sizes ?? {})) {
        for (const [warna, qty] of Object.entries(colors ?? {})) {
          out[kode] ??= {};
          out[kode][size] ??= {};
          out[kode][size][warna] = (out[kode][size][warna] ?? 0) + Math.max(0, Number(qty) || 0);
        }
      }
    }
  }
  return out;
}

export function finishedTotal(
  rows: { items?: { kode_produk?: string; jumlah?: number | string | null }[] | null }[],
  kode: string,
): number {
  return rows
    .flatMap((r) => r.items ?? [])
    .filter((it) => it.kode_produk === kode)
    .reduce((sum, it) => sum + (Number(it.jumlah) || 0), 0);
}
