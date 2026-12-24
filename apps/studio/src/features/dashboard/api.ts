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

const dashboardDataSchema = z.object({
  sets: z.array(dashboardSetSchema),
  posts: z.array(dashboardPostSchema),
  costLogs: z.array(costLogSchema),
  generations: z.array(generationCostSchema),
  activeModels: z.number(),
});

export function fetchDashboardData(now: Date): Promise<DashboardData> {
  return invokeAction(
    "studio-data",
    "dashboard",
    { since: startOfMonthISO(now), limit: RAW_FETCH_LIMIT },
    dashboardDataSchema,
    "Ringkasan dashboard gagal dimuat. Coba muat ulang halaman.",
  );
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
