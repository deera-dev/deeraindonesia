import { z } from "zod";

export const setStatusSchema = z.enum(["queued", "processing", "completed", "partial", "failed"]);
export const postStatusSchema = z.enum(["draft", "scheduled", "published", "failed"]);

export const dashboardSetSchema = z.object({
  id: z.string(),
  product_kode: z.string().nullable(),
  sampel_nomor: z.string().nullable(),
  status: setStatusSchema,
  total_cost: z.number().nullable(),
  video_cost: z.number().nullable(),
  video_status: z.string().nullable(),
  created_at: z.string(),
});

export const dashboardPostSchema = z.object({
  id: z.string(),
  product_kode: z.string(),
  status: postStatusSchema,
  scheduled_at: z.string().nullable().optional(),
  created_at: z.string(),
});

export const generationCostSchema = z.object({
  cost: z.coerce.number().nullable(),
  video_cost: z.coerce.number().nullable(),
  created_at: z.string(),
});

export const falAccountSchema = z.object({
  balanceUsd: z.number(),
  currency: z.string(),
  monthCostUsd: z.number(),
  checkedAt: z.string(),
});

export const costLogSchema = z.object({
  feature: z.string(),
  cost_usd: z.coerce.number(),
  created_at: z.string(),
});

export type SetStatus = z.infer<typeof setStatusSchema>;
export type PostStatus = z.infer<typeof postStatusSchema>;
export type DashboardSet = z.infer<typeof dashboardSetSchema>;
export type DashboardPost = z.infer<typeof dashboardPostSchema>;
export type CostLog = z.infer<typeof costLogSchema>;
export type GenerationCost = z.infer<typeof generationCostSchema>;
export type FalAccount = z.infer<typeof falAccountSchema>;

export interface DashboardData {
  sets: DashboardSet[];
  posts: DashboardPost[];
  costLogs: CostLog[];
  generations: GenerationCost[];
  activeModels: number;
}

export type Tone = "success" | "warning" | "danger" | "info" | "neutral";

export interface ActivityItem {
  key: string;
  kind: "generate" | "content";
  label: string;
  sub: string;
  createdAt: string;
  tone: Tone;
}

export type AttentionItem = { key: string; label: string; sub: string } & (
  | { to: "/hasil-foto/$setId"; setId: string }
  | { to: "/content" }
  | { to: "/generate" }
);

export interface DashboardStats {
  skuThisMonth: number;
  contentThisMonth: number;
  costThisMonth: number;
  activeModels: number;
  breakdown: { label: string; rp: number }[];
  attention: AttentionItem[];
  recent: ActivityItem[];
}
