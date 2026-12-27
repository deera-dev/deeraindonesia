const DATE = /^\d{4}-\d{2}-\d{2}$/;

type Raw = Record<string, unknown>;

function asRaw(raw: unknown): Raw {
  return raw && typeof raw === "object" ? (raw as Raw) : {};
}

function text(value: unknown, message: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(message);
  return value.trim();
}

const MAKS_KASBON = 100_000_000;

function amount(value: unknown, message: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) {
    throw new Error(message);
  }
  if (value > MAKS_KASBON) {
    throw new Error("Jumlah terlalu besar. Maksimal Rp 100.000.000 per kasbon.");
  }
  return value;
}

function date(value: unknown): string {
  if (typeof value !== "string" || !DATE.test(value)) throw new Error("Tanggal tidak valid.");
  return value;
}

function note(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value !== "string") throw new Error("Keterangan tidak valid.");
  return value;
}

export function parseId(raw: unknown): string {
  return text(asRaw(raw).id, "Kasbon tidak ditemukan.");
}

export function parseAddInput(raw: unknown) {
  const r = asRaw(raw);
  return {
    p_karyawan_id: text(r.karyawanId, "Karyawan wajib dipilih."),
    p_tanggal: date(r.tanggal),
    p_jumlah: amount(r.jumlah, "Jumlah kasbon harus lebih dari 0."),
    p_keterangan: note(r.keterangan),
  };
}

export function parsePayInput(raw: unknown) {
  const r = asRaw(raw);
  return {
    p_kasbon_id: parseId(raw),
    p_tanggal: date(r.tanggal),
    p_jumlah: amount(r.jumlah, "Jumlah bayar harus lebih dari 0."),
    p_keterangan: note(r.keterangan),
  };
}

export function parseUpdateJumlahInput(raw: unknown) {
  const r = asRaw(raw);
  return {
    p_kasbon_id: parseId(raw),
    p_jumlah: amount(r.jumlah, "Jumlah kasbon harus lebih dari 0."),
    p_tanggal: date(r.tanggal),
    p_keterangan: note(r.keterangan),
  };
}

export function parseUpdateRiwayatInput(raw: unknown) {
  const r = asRaw(raw);
  if (r.jenis !== "tambah" && r.jenis !== "cicilan")
    throw new Error("Jenis riwayat tidak dikenal.");
  if (typeof r.index !== "number" || !Number.isInteger(r.index) || r.index < 0) {
    throw new Error("Riwayat tidak ditemukan.");
  }
  return {
    p_kasbon_id: parseId(raw),
    p_jenis: r.jenis,
    p_index: r.index,
    p_tanggal: date(r.tanggal),
    p_jumlah: amount(r.jumlah, "Jumlah harus lebih dari 0."),
    p_keterangan: note(r.keterangan),
  };
}

export function parseKaryawanIds(raw: unknown): string[] {
  const ids = asRaw(raw).karyawanIds;
  if (ids == null) return [];
  if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string" || !id.trim())) {
    throw new Error("Daftar karyawan tidak valid.");
  }
  return [...new Set((ids as string[]).map((id) => id.trim()))];
}
