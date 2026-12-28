import { describe, expect, it, vi } from "vitest";
import {
  bearerToken,
  clampInt,
  contentPosts,
  createPost,
  dashboard,
  deletePost,
  ensureProductSet,
  generateProducts,
  generationSet,
  generationSets,
  newPostRow,
  postPatch,
  productPhotos,
  searchTerm,
  transferTargets,
  ungeneratedProducts,
  updatePost,
} from "./data.ts";

type Result = { data?: unknown; error?: unknown; count?: number | null };

function fakeDb(results: Result[]) {
  const calls: { table: string; ops: [string, unknown[]][] }[] = [];
  const queue = [...results];
  const db = {
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { email: "a@b.c" } } }) },
    from(table: string) {
      const entry = { table, ops: [] as [string, unknown[]][] };
      calls.push(entry);
      const result = queue.shift() ?? { data: null, error: null };
      const chain: Record<string, unknown> = {
        then: (resolve: (r: Result) => unknown) => resolve(result),
      };
      for (const op of [
        "select",
        "insert",
        "update",
        "delete",
        "eq",
        "neq",
        "is",
        "not",
        "or",
        "ilike",
        "gte",
        "order",
        "limit",
        "range",
        "single",
        "maybeSingle",
      ]) {
        chain[op] = (...args: unknown[]) => {
          entry.ops.push([op, args]);
          return chain;
        };
      }
      return chain;
    },
  };
  return { db: db as never, calls, auth: db.auth };
}

function op(call: { ops: [string, unknown[]][] }, name: string) {
  return call.ops.filter(([n]) => n === name).map(([, args]) => args);
}

describe("input helpers", () => {
  it("strips characters that would break a PostgREST filter", () => {
    expect(searchTerm(" D-07,(x)%*\\ ")).toBe("D-07x");
    expect(searchTerm(42)).toBe("");
  });

  it("keeps numbers inside bounds", () => {
    expect(clampInt(999, 1, 50, 10)).toBe(50);
    expect(clampInt(-3, 0, 5, 1)).toBe(0);
    expect(clampInt("7", 0, 5, 1)).toBe(1);
    expect(clampInt(2.5, 0, 5, 1)).toBe(1);
  });

  it("reads the bearer token", () => {
    const req = new Request("https://x", { headers: { Authorization: "Bearer abc" } });
    expect(bearerToken(req)).toBe("abc");
  });
});

describe("dashboard", () => {
  it("reads five tables and returns counts", async () => {
    const { db, calls } = fakeDb([
      { data: [{ id: "s" }] },
      { data: [{ id: "p" }] },
      { data: null },
      { data: [{ cost: 1 }] },
      { count: 3 },
    ]);
    const res = await dashboard(db, { since: "2026-12-01T00:00:00Z", limit: 9999 });
    expect(res).toEqual({
      sets: [{ id: "s" }],
      posts: [{ id: "p" }],
      costLogs: [],
      generations: [{ cost: 1 }],
      activeModels: 3,
    });
    expect(calls.map((c) => c.table)).toEqual([
      "ai_generation_sets",
      "content_posts",
      "ai_cost_log",
      "ai_generations",
      "ai_models",
    ]);
    expect(op(calls[0], "limit")).toEqual([[500]]);
    expect(op(calls[1], "select")).toEqual([
      ["id, product_kode, status, scheduled_at, created_at"],
    ]);
    expect(op(calls[2], "gte")).toEqual([["created_at", "2026-12-01T00:00:00Z"]]);
  });

  it("needs a start date", async () => {
    await expect(dashboard(fakeDb([]).db, {})).rejects.toThrow("Tanggal awal wajib diisi.");
  });

  it("throws the first table error", async () => {
    const { db } = fakeDb([{ error: new Error("boom") }]);
    await expect(dashboard(db, { since: "x" })).rejects.toThrow("boom");
  });
});

describe("generateProducts", () => {
  it("searches by kode or fabric", async () => {
    const { db, calls } = fakeDb([{ data: [{ kode: "D-1" }] }]);
    expect(await generateProducts(db, { search: "d-1", limit: 30 })).toEqual([{ kode: "D-1" }]);
    expect(op(calls[0], "select")).toEqual([["kode, warna, image"]]);
    expect(op(calls[0], "or")).toEqual([["kode.ilike.%d-1%,bahan.ilike.%d-1%"]]);
    expect(op(calls[0], "order")).toEqual([["kode"]]);
  });

  it("orders by catalog position with no search", async () => {
    const { db, calls } = fakeDb([{ data: null }]);
    expect(await generateProducts(db, {})).toEqual([]);
    expect(op(calls[0], "order")).toEqual([["position", { ascending: true }]]);
    expect(op(calls[0], "limit")).toEqual([[30]]);
  });
});

describe("transferTargets", () => {
  it("skips the query when the search is empty", async () => {
    const { db, calls } = fakeDb([]);
    expect(await transferTargets(db, { search: " , " })).toEqual([]);
    expect(calls).toHaveLength(0);
  });
});

describe("productPhotos", () => {
  it("reads one product by kode", async () => {
    const row = { image: "a", detail: [], seri_warna: [] };
    const { db, calls } = fakeDb([{ data: row }]);
    expect(await productPhotos(db, { kode: "D-1" })).toEqual(row);
    expect(op(calls[0], "eq")).toEqual([["kode", "D-1"]]);
  });
});

describe("ungeneratedProducts", () => {
  it("leaves out products that already have a set", async () => {
    const { db } = fakeDb([
      { data: [{ kode: "A" }, { kode: "B" }] },
      { data: [{ product_kode: "A" }] },
    ]);
    expect(await ungeneratedProducts(db)).toEqual([{ kode: "B" }]);
  });
});

describe("generationSets", () => {
  it("pages and searches", async () => {
    const { db, calls } = fakeDb([{ data: [{ id: "s1" }], count: 12 }]);
    const res = await generationSets(db, { search: "D-7", page: 1, pageSize: 10 });
    expect(res).toEqual({ sets: [{ id: "s1" }], total: 12 });
    expect(op(calls[0], "range")).toEqual([[10, 19]]);
    expect(op(calls[0], "or")).toEqual([["product_kode.ilike.%D-7%,sampel_nomor.ilike.%D-7%"]]);
  });
});

describe("generationSet", () => {
  it("reads one set by id", async () => {
    const { db, calls } = fakeDb([{ data: { id: "s1" } }]);
    expect(await generationSet(db, { id: "s1" })).toEqual({ set: { id: "s1" } });
    expect(op(calls[0], "eq")).toEqual([["id", "s1"]]);
  });

  it("returns null when the set does not exist", async () => {
    const { db } = fakeDb([{ data: null }]);
    expect(await generationSet(db, { id: "x" })).toEqual({ set: null });
  });

  it("requires an id", async () => {
    const { db } = fakeDb([]);
    await expect(generationSet(db, {})).rejects.toThrow("Id set wajib diisi.");
  });
});

describe("ensureProductSet", () => {
  it("reuses a set without model and pose", async () => {
    const { db, calls } = fakeDb([{ data: { id: "s1" } }]);
    expect(await ensureProductSet(db, { kode: "D-1" })).toEqual({ id: "s1" });
    expect(calls).toHaveLength(1);
  });

  it("creates one when none exists", async () => {
    const { db, calls } = fakeDb([{ data: null }, { data: { id: "s2" } }]);
    expect(await ensureProductSet(db, { kode: "D-1" })).toEqual({ id: "s2" });
    expect(op(calls[1], "insert")).toEqual([
      [{ product_kode: "D-1", product_images: { front: "" }, status: "completed" }],
    ]);
  });

  it("gives a friendly error when the insert fails", async () => {
    const { db } = fakeDb([{ data: null }, { error: new Error("rls") }]);
    await expect(ensureProductSet(db, { kode: "D-1" })).rejects.toThrow("Gagal membuka produk.");
  });
});

describe("content posts", () => {
  it("pages and filters by kode", async () => {
    const { db, calls } = fakeDb([{ data: [], count: null }]);
    expect(await contentPosts(db, { search: "D-1", page: 0, pageSize: 10 })).toEqual({
      posts: [],
      total: 0,
    });
    expect(op(calls[0], "ilike")).toEqual([["product_kode", "%D-1%"]]);
  });

  it("builds the edit and schedule patches", () => {
    expect(postPatch({ caption: "Halo", hashtags: ["#a", 3] })).toEqual({
      caption: "Halo",
      hashtags: ["#a"],
    });
    expect(postPatch({ scheduledAt: "2026-12-25T10:00:00Z" })).toEqual({
      scheduled_at: "2026-12-25T10:00:00Z",
      status: "scheduled",
    });
    expect(postPatch({ scheduledAt: null })).toEqual({ scheduled_at: null, status: "draft" });
    expect(() => postPatch({ caption: "  " })).toThrow("Caption wajib diisi.");
  });

  it("refuses to change a published post", async () => {
    const { db, calls } = fakeDb([{ data: [] }]);
    await expect(updatePost(db, { id: "p1", caption: "x" })).rejects.toThrow("sudah diterbitkan");
    expect(op(calls[0], "neq")).toEqual([["status", "published"]]);
  });

  it("deletes an unpublished post", async () => {
    const { db } = fakeDb([{ data: [{ id: "p1" }] }]);
    expect(await deletePost(db, { id: "p1" })).toEqual({ ok: true });
  });

  it("checks a new post and records who made it", async () => {
    expect(() => newPostRow({ caption: " ", imageUrls: ["a"] }, null)).toThrow("Caption");
    expect(() => newPostRow({ caption: "x", imageUrls: [] }, null)).toThrow("minimal satu foto");
    const { db, calls, auth } = fakeDb([{ error: null }]);
    const req = new Request("https://x", { headers: { Authorization: "Bearer tok" } });
    await createPost(
      db,
      {
        productKode: "D-1",
        imageUrls: ["a"],
        contentType: "feed_single",
        theme: "promo",
        caption: " Halo ",
        hashtags: [],
        extraNotes: "",
      },
      req,
    );
    expect(auth.getUser).toHaveBeenCalledWith("tok");
    expect(op(calls[0], "insert")[0][0]).toMatchObject({
      caption: "Halo",
      extra_notes: null,
      scheduled_at: null,
      video_url: null,
      status: "draft",
      created_by_email: "a@b.c",
    });
  });
});
