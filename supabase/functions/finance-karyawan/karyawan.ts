export interface KaryawanPayload {
  nama: string;
  tim: string;
  no_rekening: string | null;
  nama_bank: string | null;
  aktif: boolean;
}

export interface SaveKaryawanInput {
  id: string | null;
  payload: KaryawanPayload;
}

export interface SetAktifInput {
  id: string;
  aktif: boolean;
}

export function parseId(raw: unknown): string {
  const id = (raw as { id?: unknown } | null)?.id;
  if (typeof id !== "string" || !id.trim()) throw new Error("Data karyawan tidak ditemukan.");
  return id.trim();
}

function optionalText(value: unknown, label: string): string | null {
  if (value == null) return null;
  if (typeof value !== "string") throw new Error(`${label} tidak valid.`);
  return value.trim() || null;
}

export function parsePayload(raw: unknown): KaryawanPayload {
  const p = (raw ?? {}) as Record<string, unknown>;
  const nama = typeof p.nama === "string" ? p.nama.trim() : "";
  if (!nama) throw new Error("Nama karyawan wajib diisi.");
  const tim = typeof p.tim === "string" ? p.tim.trim() : "";
  if (!tim) throw new Error("Tim wajib dipilih.");
  if (typeof p.aktif !== "boolean") throw new Error("Status aktif tidak valid.");
  return {
    nama,
    tim,
    no_rekening: optionalText(p.no_rekening, "Nomor rekening"),
    nama_bank: optionalText(p.nama_bank, "Nama bank"),
    aktif: p.aktif,
  };
}

export function parseSaveInput(raw: unknown): SaveKaryawanInput {
  const input = (raw ?? {}) as { id?: unknown; payload?: unknown };
  const id = input.id == null ? null : parseId({ id: input.id });
  return { id, payload: parsePayload(input.payload) };
}

export function parseSetAktifInput(raw: unknown): SetAktifInput {
  const id = parseId(raw);
  const aktif = (raw as { aktif?: unknown }).aktif;
  if (typeof aktif !== "boolean") throw new Error("Status aktif tidak valid.");
  return { id, aktif };
}

export function parseListInput(raw: unknown): { onlyActive: boolean } {
  return { onlyActive: (raw as { onlyActive?: unknown } | null)?.onlyActive === true };
}
