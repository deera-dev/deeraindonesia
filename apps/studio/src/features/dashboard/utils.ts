import type {
  ActivityItem,
  AttentionItem,
  DashboardData,
  DashboardSet,
  DashboardStats,
  PostStatus,
  SetStatus,
  Tone,
} from "./schema";

export const RAW_FETCH_LIMIT = 500;
export const USD_TO_RP = 17900;

export const FEATURE_LABELS: Record<string, string> = {
  nano_banana_pro: "Foto produk (Generate)",
  kontext_crop: "Foto close-up derivatif",
  kling_video_clip: "Klip video (Kling, Konten)",
  ffmpeg_merge: "Gabung video",
  nano_banana_marketing_photo: "Foto Marketing AI (Konten)",
  nano_banana_combo_photo: "Foto Gabungan Produk AI (Konten)",
  text_gen_caption: "Caption & hashtag (Konten)",
  text_gen_headline: "Saran headline poster",
  text_gen_storyboard: "Saran alur cerita (Foto Marketing AI)",
  text_gen_group_storyboard: "Saran alur cerita (Foto Gabungan Produk)",
  text_gen_bottom_caption: "Saran caption bar bawah poster",
  text_gen_combo_scene: "Saran ide scene (Foto Gabungan Produk)",
  text_gen_video_motion: "Saran catatan gaya video",
};

const SET_STATUS_LABEL: Record<SetStatus, string> = {
  completed: "Selesai",
  partial: "Sebagian gagal",
  processing: "Diproses",
  queued: "Antre",
  failed: "Gagal",
};

const SET_STATUS_TONE: Record<SetStatus, Tone> = {
  completed: "success",
  partial: "warning",
  processing: "info",
  queued: "neutral",
  failed: "danger",
};

const POST_STATUS_LABEL: Record<PostStatus, string> = {
  published: "Diposting",
  scheduled: "Dijadwalkan",
  draft: "Draft",
  failed: "Gagal",
};

const POST_STATUS_TONE: Record<PostStatus, Tone> = {
  published: "success",
  scheduled: "info",
  draft: "neutral",
  failed: "danger",
};

export function usdToRp(usd: number): number {
  return Math.round(usd * USD_TO_RP);
}

export function startOfMonthISO(now: Date): string {
  return new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
}

export function greeting(now: Date): string {
  const h = now.getHours();
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 18) return "Selamat sore";
  return "Selamat malam";
}

export function timeAgo(iso: string, now: Date): string {
  const mins = Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000);
  if (mins < 1) return "baru saja";
  if (mins < 60) return `${mins} menit lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

export function formatRp(n: number): string {
  return `Rp ${n.toLocaleString("id-ID")}`;
}

export function formatRpShort(n: number): string {
  const one = (v: number) => v.toLocaleString("id-ID", { maximumFractionDigits: 1 });
  if (n >= 1_000_000) return `${one(n / 1_000_000)} jt`;
  if (n >= 1_000) return `${Math.round(n / 1_000).toLocaleString("id-ID")} rb`;
  return n.toLocaleString("id-ID");
}

function setLabel(s: Pick<DashboardSet, "product_kode" | "sampel_nomor">): string {
  return s.sampel_nomor ?? s.product_kode ?? "—";
}

export function formatUsd(n: number): string {
  return `$${n.toFixed(2)}`;
}

function isSameDay(iso: string, now: Date): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

function clock(iso: string): string {
  return new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

export function computeStats(data: DashboardData, now: Date): DashboardStats {
  const since = startOfMonthISO(now);
  const { sets, posts, costLogs, generations } = data;
  const setsThisMonth = sets.filter((s) => s.created_at >= since);
  const postsThisMonth = posts.filter((p) => p.created_at >= since);
  const logsThisMonth = costLogs.filter((c) => c.created_at >= since);
  const gensThisMonth = generations.filter((g) => g.created_at >= since);

  const breakdownMap = new Map<string, number>();
  const fotoRp = gensThisMonth.reduce((sum, g) => sum + (g.cost ?? 0), 0);
  const videoRp =
    gensThisMonth.reduce((sum, g) => sum + (g.video_cost ?? 0), 0) +
    setsThisMonth.reduce((sum, s) => sum + (s.video_cost ?? 0), 0);
  if (fotoRp > 0) breakdownMap.set("Foto produk (Generate)", fotoRp);
  if (videoRp > 0) breakdownMap.set("Video (Generate)", videoRp);
  for (const c of logsThisMonth) {
    const label = FEATURE_LABELS[c.feature] ?? c.feature;
    breakdownMap.set(label, (breakdownMap.get(label) ?? 0) + usdToRp(c.cost_usd));
  }
  const breakdown = Array.from(breakdownMap, ([label, rp]) => ({ label, rp })).sort(
    (a, b) => b.rp - a.rp,
  );
  const costThisMonth = breakdown.reduce((sum, row) => sum + row.rp, 0);

  const attention: DashboardStats["attention"] = [
    ...posts
      .filter((p) => p.status === "scheduled" && p.scheduled_at && isSameDay(p.scheduled_at, now))
      .sort((a, b) => (a.scheduled_at ?? "").localeCompare(b.scheduled_at ?? ""))
      .map((p) => ({
        key: `today-${p.id}`,
        label: `Konten ${p.product_kode}`,
        sub: `Dijadwalkan hari ini jam ${clock(p.scheduled_at ?? "")}`,
        to: "/content" as const,
      })),
    ...setsThisMonth
      .filter((s) => s.status === "failed" || s.status === "partial")
      .slice(0, 3)
      .map((s) => ({
        key: `set-${s.id}`,
        label: `Set ${setLabel(s)}`,
        sub: s.status === "failed" ? "Generate foto gagal" : "Sebagian foto gagal",
        to: "/hasil-foto/$setId" as const,
        setId: s.id,
      })),
    ...sets
      .filter((s) => s.video_status === "failed")
      .slice(0, 3)
      .map((s) => ({
        key: `video-${s.id}`,
        label: `Video ${setLabel(s)}`,
        sub: "Generate video gagal",
        to: "/hasil-foto/$setId" as const,
        setId: s.id,
      })),
    ...postsThisMonth
      .filter((p) => p.status === "failed")
      .slice(0, 3)
      .map((p) => ({
        key: `post-${p.id}`,
        label: `Konten ${p.product_kode}`,
        sub: "Konten gagal diposting",
        to: "/content" as const,
      })),
  ];

  const recent: ActivityItem[] = [
    ...sets.slice(0, 8).map((s) => ({
      key: `set-${s.id}`,
      kind: "generate" as const,
      label: `Set foto ${setLabel(s)}`,
      sub: SET_STATUS_LABEL[s.status],
      createdAt: s.created_at,
      tone: SET_STATUS_TONE[s.status],
    })),
    ...posts.slice(0, 8).map((p) => ({
      key: `post-${p.id}`,
      kind: "content" as const,
      label: `Konten ${p.product_kode}`,
      sub: POST_STATUS_LABEL[p.status],
      createdAt: p.created_at,
      tone: POST_STATUS_TONE[p.status],
    })),
  ]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);

  return {
    skuThisMonth: setsThisMonth.length,
    contentThisMonth: postsThisMonth.length,
    costThisMonth,
    activeModels: data.activeModels,
    breakdown,
    attention,
    recent,
  };
}

export function ungeneratedItem(kodes: string[]): AttentionItem | null {
  if (kodes.length === 0) return null;
  const shown = kodes.slice(0, 3).join(", ");
  return {
    key: "ungenerated",
    label: `${kodes.length} produk tanpa foto AI`,
    sub: kodes.length > 3 ? `${shown}, dll` : shown,
    to: "/generate",
  };
}
