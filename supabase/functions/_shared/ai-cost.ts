export const USD_TO_RP = 17900;

export interface CostLogClient {
  from(table: string): {
    insert(row: Record<string, unknown>): PromiseLike<{ error: { message: string } | null }>;
  };
}

export function usdToRp(usd: number): number {
  return Math.round(usd * USD_TO_RP);
}

export interface AiCostEntry {
  feature: string;
  model?: string;
  costUsd: number | null | undefined;
  refType?: "generation_set" | "generation" | "content_post";
  refId?: string;
  note?: string;
}

export async function logAiCost(admin: CostLogClient, entry: AiCostEntry): Promise<boolean> {
  if (entry.costUsd == null || Number.isNaN(entry.costUsd)) return false;
  try {
    const { error } = await admin.from("ai_cost_log").insert({
      feature: entry.feature,
      model: entry.model ?? null,
      cost_usd: entry.costUsd,
      ref_type: entry.refType ?? null,
      ref_id: entry.refId ?? null,
      note: entry.note ?? null,
    });
    return !error;
  } catch {
    return false;
  }
}
