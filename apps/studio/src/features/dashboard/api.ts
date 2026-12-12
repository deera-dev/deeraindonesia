import { supabase } from "@deera/shared/lib/supabase";
import { z } from "zod";
import { invokeAction } from "../../shared/lib/edgeFunction";
import {
  costLogSchema,
  type DashboardData,
  dashboardPostSchema,
  dashboardSetSchema,
  type FalAccount,
  falAccountSchema,
  generationCostSchema,
} from "./schema";
import { RAW_FETCH_LIMIT, startOfMonthISO } from "./utils";

export async function fetchDashboardData(now: Date): Promise<DashboardData> {
  const since = startOfMonthISO(now);
  const [setsRes, postsRes, logsRes, gensRes, modelsRes] = await Promise.all([
    supabase
      .from("ai_generation_sets")
      .select(
        "id, product_kode, sampel_nomor, status, total_cost, video_cost, video_status, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(RAW_FETCH_LIMIT),
    supabase
      .from("content_posts")
      .select("id, product_kode, status, created_at")
      .order("created_at", { ascending: false })
      .limit(RAW_FETCH_LIMIT),
    supabase.from("ai_cost_log").select("feature, cost_usd, created_at").gte("created_at", since),
    supabase.from("ai_generations").select("cost, video_cost, created_at").gte("created_at", since),
    supabase.from("ai_models").select("id", { count: "exact", head: true }).eq("is_active", true),
  ]);
  for (const res of [setsRes, postsRes, logsRes, gensRes, modelsRes]) {
    if (res.error) throw res.error;
  }
  return {
    sets: z.array(dashboardSetSchema).parse(setsRes.data ?? []),
    posts: z.array(dashboardPostSchema).parse(postsRes.data ?? []),
    costLogs: z.array(costLogSchema).parse(logsRes.data ?? []),
    generations: z.array(generationCostSchema).parse(gensRes.data ?? []),
    activeModels: modelsRes.count ?? 0,
  };
}

export async function fetchFalAccount(): Promise<FalAccount> {
  return invokeAction(
    "studio-fal-account",
    "summary",
    {},
    falAccountSchema,
    "Sisa kredit fal.ai belum bisa dibaca.",
  );
}
