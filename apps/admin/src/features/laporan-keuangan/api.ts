import { supabase } from "@deera/shared/lib/supabase";
import type { KeuanganSale } from "./schema";

const PAGE_SIZE = 1000;

export async function fetchSalesRange(from: string, to: string): Promise<KeuanganSale[]> {
  const all: KeuanganSale[] = [];
  for (let start = 0; ; start += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("sales")
      .select("id, date, created_at, type, total, discount, items")
      .gte("date", from)
      .lte("date", to)
      .order("created_at", { ascending: false })
      .range(start, start + PAGE_SIZE - 1);
    if (error) throw error;
    const rows = (data ?? []) as KeuanganSale[];
    all.push(...rows);
    if (rows.length < PAGE_SIZE) return all;
  }
}
