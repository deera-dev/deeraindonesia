import { supabase } from "./supabase";

/** Pieces of a production batch that went into Gudang when the batch was saved. */
export interface BatchStock {
  kode: string;
  batch_id: string;
  size: string;
  warna: string;
  qty: number;
  in_stock: number;
  /** Still to be confirmed at payroll or a stock count. */
  unchecked: number;
  /** A stock count already settled these pieces. */
  counted: boolean;
  kirim_ids: string[] | null;
}

const NOT_INSTALLED = ["PGRST202", "42883"];

/** With codes: everything about those codes. Without: only what still needs a check. */
export async function fetchBatchStock(kodes: string[] | null = null): Promise<BatchStock[]> {
  const { data, error } = await supabase.rpc("get_batch_stock", { p_kodes: kodes });
  if (error && !NOT_INSTALLED.includes(error.code)) throw error;
  return Array.isArray(data) ? (data as BatchStock[]) : [];
}
