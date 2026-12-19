import { supabase } from "@deera/shared/lib/supabase";
import { DEFAULT_FINANCE_CONFIG, type FinanceConfig, type FinanceConfigKey } from "./utils";

interface FinanceConfigRow {
  key: string;
  nilai: number;
}

function isConfigKey(config: FinanceConfig, key: string): key is FinanceConfigKey {
  return key in config;
}

export async function fetchFinanceConfig(): Promise<FinanceConfig> {
  const { data, error } = await supabase.from("finance_config").select("key, nilai");
  if (error) throw error;
  const config: FinanceConfig = { ...DEFAULT_FINANCE_CONFIG };
  for (const row of (data ?? []) as FinanceConfigRow[]) {
    if (isConfigKey(config, row.key)) config[row.key] = row.nilai;
  }
  return config;
}

export async function saveFinanceConfigValue(key: FinanceConfigKey, nilai: number): Promise<void> {
  const { error } = await supabase
    .from("finance_config")
    .upsert({ key, nilai, updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (error) throw error;
}
