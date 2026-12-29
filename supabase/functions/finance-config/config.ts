export const FINANCE_CONFIG_KEYS = [
  "tarif_pola",
  "tarif_sampel",
  "tarif_gosok",
  "tarif_lipat",
  "tarif_buang_benang",
  "tarif_pasang_pin",
  "tarif_hangtag",
  "tarif_seri",
  "tarif_kancing",
  "tarif_lubang",
  "tarif_qc",
  "tarif_video",
  "tarif_foto",
  "tarif_logo",
] as const;

export type FinanceConfigKey = (typeof FINANCE_CONFIG_KEYS)[number];

export interface SaveConfigInput {
  key: FinanceConfigKey;
  nilai: number;
}

export interface ConfigRow {
  key: string;
  nilai: number;
}

function isConfigKey(value: unknown): value is FinanceConfigKey {
  return typeof value === "string" && (FINANCE_CONFIG_KEYS as readonly string[]).includes(value);
}

export function parseSaveInput(raw: unknown): SaveConfigInput {
  const input = (raw ?? {}) as { key?: unknown; nilai?: unknown };
  if (!isConfigKey(input.key)) throw new Error("Jenis tarif tidak dikenal.");
  const nilai = input.nilai;
  if (typeof nilai !== "number" || !Number.isInteger(nilai)) {
    throw new Error("Tarif harus angka bulat.");
  }
  if (nilai < 0) throw new Error("Tarif tidak boleh kurang dari 0.");
  return { key: input.key, nilai };
}

export function toConfigRows(data: unknown): ConfigRow[] {
  if (!Array.isArray(data)) return [];
  return data
    .filter(
      (row): row is ConfigRow =>
        isConfigKey((row as ConfigRow)?.key) && typeof (row as ConfigRow)?.nilai === "number",
    )
    .map((row) => ({ key: row.key, nilai: row.nilai }));
}
