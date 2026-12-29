export type PettycashJenis = "isi" | "keluar";

export interface PettycashPayload {
  tanggal: string;
  jenis: PettycashJenis;
  kategori: string;
  keterangan: string | null;
  jumlah: number;
}

export interface SavePettycashInput {
  id: string | null;
  payload: PettycashPayload;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function parseId(raw: unknown): string {
  const id = (raw as { id?: unknown } | null)?.id;
  if (typeof id !== "string" || !id.trim()) throw new Error("Data petty cash tidak ditemukan.");
  return id.trim();
}

export function parsePayload(raw: unknown): PettycashPayload {
  const p = (raw ?? {}) as Record<string, unknown>;
  if (typeof p.tanggal !== "string" || !DATE.test(p.tanggal)) {
    throw new Error("Tanggal tidak valid.");
  }
  if (p.jenis !== "isi" && p.jenis !== "keluar") throw new Error("Jenis harus isi atau keluar.");
  const kategori = typeof p.kategori === "string" ? p.kategori.trim() : "";
  if (!kategori) throw new Error("Kategori wajib diisi.");
  if (p.keterangan != null && typeof p.keterangan !== "string") {
    throw new Error("Keterangan tidak valid.");
  }
  const jumlah = p.jumlah;
  if (typeof jumlah !== "number" || !Number.isInteger(jumlah) || jumlah <= 0) {
    throw new Error("Jumlah harus angka bulat lebih dari 0.");
  }
  return {
    tanggal: p.tanggal,
    jenis: p.jenis,
    kategori,
    keterangan: typeof p.keterangan === "string" ? p.keterangan : null,
    jumlah,
  };
}

export function parseSaveInput(raw: unknown): SavePettycashInput {
  const input = (raw ?? {}) as { id?: unknown; payload?: unknown };
  const id = input.id == null ? null : parseId({ id: input.id });
  return { id, payload: parsePayload(input.payload) };
}
