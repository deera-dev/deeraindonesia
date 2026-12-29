import { invokeAction } from "../../shared/lib/edgeFunction";
import { DEFAULT_FINANCE_CONFIG, type FinanceConfig, type FinanceConfigKey } from "./utils";

interface FinanceConfigRow {
  key: string;
  nilai: number;
}

function isConfigKey(config: FinanceConfig, key: string): key is FinanceConfigKey {
  return key in config;
}

export async function fetchFinanceConfig(): Promise<FinanceConfig> {
  const rows = await invokeAction<FinanceConfigRow[]>(
    "finance-config",
    "list",
    {},
    "Tarif gaji belum bisa dimuat.",
  );
  const config: FinanceConfig = { ...DEFAULT_FINANCE_CONFIG };
  for (const row of rows ?? []) {
    if (isConfigKey(config, row.key)) config[row.key] = row.nilai;
  }
  return config;
}

export async function saveFinanceConfigValue(key: FinanceConfigKey, nilai: number): Promise<void> {
  await invokeAction("finance-config", "save", { key, nilai }, "Tarif belum tersimpan.");
}
