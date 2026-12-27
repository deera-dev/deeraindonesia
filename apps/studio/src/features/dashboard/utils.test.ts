import { describe, expect, it } from "vitest";
import {
  computeStats,
  formatRpShort,
  formatUsd,
  greeting,
  startOfMonthISO,
  timeAgo,
  ungeneratedItem,
  usdToRp,
} from "./utils";

const NOW = new Date(2026, 11, 12, 10, 0, 0);
const thisMonth = new Date(2026, 11, 5).toISOString();
const lastMonth = new Date(2026, 10, 20).toISOString();

const set = (over = {}) => ({
  id: "s1",
  product_kode: "D-01-OSK",
  sampel_nomor: null,
  status: "completed",
  total_cost: 10000,
  video_cost: null,
  video_status: null,
  created_at: thisMonth,
  ...over,
});

const data = (over = {}) => ({
  sets: [],
  posts: [],
  costLogs: [],
  generations: [],
  activeModels: 0,
  ...over,
});
const gen = (cost, created_at = thisMonth, video_cost = null) => ({ cost, video_cost, created_at });

describe("small helpers", () => {
  it("converts usd at the fixed rate and rounds", () => {
    expect(usdToRp(1)).toBe(17900);
    expect(usdToRp(0.15)).toBe(2685);
    expect(formatUsd(12.4)).toBe("$12.40");
  });

  it("finds the start of the month in local time", () => {
    expect(startOfMonthISO(NOW)).toBe(new Date(2026, 11, 1).toISOString());
  });

  it("greets by hour", () => {
    expect(greeting(new Date(2026, 0, 1, 8))).toBe("Selamat pagi");
    expect(greeting(new Date(2026, 0, 1, 12))).toBe("Selamat siang");
    expect(greeting(new Date(2026, 0, 1, 16))).toBe("Selamat sore");
    expect(greeting(new Date(2026, 0, 1, 20))).toBe("Selamat malam");
  });

  it("says how long ago something happened", () => {
    const ago = (ms) => new Date(NOW.getTime() - ms).toISOString();
    expect(timeAgo(ago(10_000), NOW)).toBe("baru saja");
    expect(timeAgo(ago(5 * 60_000), NOW)).toBe("5 menit lalu");
    expect(timeAgo(ago(3 * 3_600_000), NOW)).toBe("3 jam lalu");
    expect(timeAgo(ago(2 * 86_400_000), NOW)).toBe("2 hari lalu");
  });
});

describe("computeStats", () => {
  it("adds this month's photo, video and logged costs, not the set total", () => {
    const stats = computeStats(
      data({
        sets: [
          set({ total_cost: 999999, video_cost: 5000 }),
          set({ id: "s2", created_at: lastMonth, video_cost: 7000 }),
        ],
        generations: [gen(2700), gen(2700, thisMonth, 3000 as never), gen(2700, lastMonth)],
        costLogs: [
          { feature: "text_gen_caption", cost_usd: 1, created_at: thisMonth },
          { feature: "text_gen_caption", cost_usd: 1, created_at: lastMonth },
        ],
      }),
      NOW,
    );
    expect(stats.skuThisMonth).toBe(1);
    expect(stats.costThisMonth).toBe(2700 * 2 + 3000 + 5000 + 17900);
  });

  it("breaks the month's cost down by feature, biggest first", () => {
    const stats = computeStats(
      data({
        sets: [set({ video_cost: 30000 })],
        generations: [gen(1000)],
        costLogs: [
          { feature: "nano_banana_combo_photo", cost_usd: 1, created_at: thisMonth },
          { feature: "fitur_baru", cost_usd: 0.01, created_at: thisMonth },
        ],
      }),
      NOW,
    );
    expect(stats.breakdown.map((b) => b.label)).toEqual([
      "Video (Generate)",
      "Foto Gabungan Produk AI (Konten)",
      "Foto produk (Generate)",
      "fitur_baru",
    ]);
  });

  it("lists failed sets, failed videos and failed posts", () => {
    const stats = computeStats(
      data({
        sets: [
          set({ status: "failed" }),
          set({ id: "s2", status: "partial", product_kode: null, sampel_nomor: "SMP-3" }),
          set({ id: "s3", video_status: "failed", created_at: lastMonth }),
        ],
        posts: [{ id: "p1", product_kode: "D-09", status: "failed", created_at: thisMonth }],
      }),
      NOW,
    );
    expect(stats.attention.map((a) => `${a.label}|${a.sub}`)).toEqual([
      "Set D-01-OSK|Generate foto gagal",
      "Set SMP-3|Sebagian foto gagal",
      "Video D-01-OSK|Generate video gagal",
      "Konten D-09|Konten gagal diposting",
    ]);
  });

  it("links failed sets to their result page", () => {
    const { attention } = computeStats(data({ sets: [set({ status: "failed" })] }), NOW);
    expect(attention[0]).toMatchObject({ to: "/hasil-foto/$setId", setId: "s1" });
  });

  it("puts posts scheduled today first, earliest first", () => {
    const post = (id, scheduled_at, status = "scheduled") => ({
      id,
      product_kode: id,
      status,
      scheduled_at,
      created_at: lastMonth,
    });
    const { attention } = computeStats(
      data({
        sets: [set({ status: "failed" })],
        posts: [
          post("D-02", new Date(2026, 11, 12, 15, 0).toISOString()),
          post("D-01", new Date(2026, 11, 12, 9, 30).toISOString()),
          post("D-03", new Date(2026, 11, 13, 9, 0).toISOString()),
          post("D-04", new Date(2026, 11, 12, 8, 0).toISOString(), "published"),
          post("D-05", null),
        ],
      }),
      NOW,
    );
    expect(attention.map((a) => a.label)).toEqual(["Konten D-01", "Konten D-02", "Set D-01-OSK"]);
    expect(attention[0]).toMatchObject({ to: "/content" });
    expect(attention[0].sub).toMatch(/^Dijadwalkan hari ini jam 09.30$/);
  });

  it("merges recent sets and posts, newest first, six at most", () => {
    const sets = Array.from({ length: 5 }, (_, i) =>
      set({ id: `s${i}`, created_at: new Date(2026, 11, 1 + i).toISOString() }),
    );
    const posts = [
      {
        id: "p1",
        product_kode: "D-09",
        status: "draft",
        created_at: new Date(2026, 11, 10).toISOString(),
      },
      { id: "p2", product_kode: "D-08", status: "published", created_at: lastMonth },
    ];
    const { recent } = computeStats(data({ sets, posts }), NOW);
    expect(recent).toHaveLength(6);
    expect(recent[0]).toMatchObject({
      key: "post-p1",
      kind: "content",
      sub: "Draft",
      tone: "neutral",
    });
    expect(recent[1]).toMatchObject({
      kind: "generate",
      label: "Set foto D-01-OSK",
      tone: "success",
    });
    expect(recent.at(-1)!.key).toBe("set-s0");
    expect(recent.some((r) => r.key === "post-p2")).toBe(false);
  });

  it("returns an empty month when nothing happened", () => {
    const stats = computeStats(data({ activeModels: 4 }), NOW);
    expect(stats).toMatchObject({
      costThisMonth: 0,
      breakdown: [],
      attention: [],
      recent: [],
      activeModels: 4,
    });
  });
});

describe("ungeneratedItem", () => {
  it("names up to three products and links to Generate", () => {
    expect(ungeneratedItem([])).toBeNull();
    expect(ungeneratedItem(["D-01", "D-02"])).toEqual({
      key: "ungenerated",
      label: "2 produk tanpa foto AI",
      sub: "D-01, D-02",
      to: "/generate",
    });
    expect(ungeneratedItem(["A", "B", "C", "D"])!.sub).toBe("A, B, C, dll");
  });
});

describe("formatRpShort", () => {
  it("keeps big amounts short enough for a tile", () => {
    expect(formatRpShort(950)).toBe("950");
    expect(formatRpShort(25_000)).toBe("25 rb");
    expect(formatRpShort(1_250_000)).toBe("1,3 jt");
    expect(formatRpShort(12_000_000)).toBe("12 jt");
  });
});
