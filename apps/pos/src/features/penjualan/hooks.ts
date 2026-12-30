import { displayName, useAuth } from "@deera/shared/features/auth/hooks";
import { getMarketLocation } from "@deera/shared/lib/marketDay";
import { supabase } from "@deera/shared/lib/supabase";
import { useCallback, useEffect, useRef, useState } from "react";
import { db, type LocalSale } from "../../lib/db";
import {
  applyStokLocal,
  applyStokToSupabase,
  deleteSaleFromSupabase,
  markSaleDeleted,
  saveSaleWithStok,
  syncSalesForRange,
  updateSaleWithStok,
  waitForPendingInsert,
} from "../../lib/sync";
import { returRefOf, sameSaleContents } from "../../shared/lib/returUtils";
import type {
  PosLocation,
  SaleItem,
  StokAdjustment,
  StokBreakdown,
  WarnaQty,
} from "../../shared/types";
import { saleChanges } from "./saleChanges";

export interface CreateSaleInput {
  items: SaleItem[];
  total: number;
  discount?: number;
  buyerName?: string | null;
  buyerHp?: string | null;
  pelangganId?: string | null;
  location?: PosLocation | null;
  skipStockAdjustment?: boolean;
  stokAdjustments?: StokAdjustment[] | null;
}

export interface CreateReturInput {
  originalSale: LocalSale;
  items: SaleItem[];
  total: number;
  clientRef?: string;
}

export type ReturPart = CreateReturInput & { clientRef: string };

export type UpdateSaleInput = LocalSale & { _editNote?: string };

export function newClientRef() {
  return (
    globalThis.crypto?.randomUUID?.() ?? `c${Date.now()}${Math.random().toString(16).slice(2)}`
  );
}

function localDateStr(d: Date = new Date()) {
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  );
}

function buildAdjustments(items: SaleItem[], fallbackLocation: PosLocation, sign: number) {
  const adjs: StokAdjustment[] = [];
  function pushBreakdown(
    kode: string,
    size: string,
    warna: string,
    qty: number,
    breakdown: StokBreakdown[] | undefined,
  ) {
    const bd =
      Array.isArray(breakdown) && breakdown.length > 0
        ? breakdown
        : [{ location: fallbackLocation, qty }];
    for (const b of bd) {
      if ((b.qty ?? 0) > 0) {
        adjs.push({ kode, size, warna, location: b.location, delta: sign * b.qty });
      }
    }
  }
  for (const item of items) {
    if (Array.isArray(item.warna) && item.warna.length > 0) {
      for (const w of item.warna) {
        if ((w.qty ?? 0) > 0)
          pushBreakdown(item.kode, item.size as string, w.nama, w.qty, w.breakdown);
      }
    } else if ((item.qty ?? 0) > 0) {
      pushBreakdown(item.kode, item.size as string, "_", item.qty as number, item.breakdown);
    }
  }
  return adjs;
}

export async function splitPendingAdjustments(
  adjs: StokAdjustment[],
  reversed: StokAdjustment[] = [],
): Promise<StokAdjustment[]> {
  const cache = new Map<string, number>();
  const keyOf = (kode: string, size: string, warna: string, loc: string) =>
    `${kode}|${size}|${warna}|${loc}`;
  async function get(kode: string, size: string, warna: string, loc: string): Promise<number> {
    const k = keyOf(kode, size, warna, loc);
    if (!cache.has(k)) {
      let v = 0;
      try {
        const row = await db.stok_warna.get([kode, size, warna]);
        v = (row?.[loc] as number | undefined) ?? 0;
      } catch {
        v = 0;
      }
      cache.set(k, v);
    }
    return cache.get(k) as number;
  }
  for (const r of reversed) {
    const cur = await get(r.kode, r.size, r.warna, r.location);
    cache.set(keyOf(r.kode, r.size, r.warna, r.location), Math.max(0, cur + r.delta));
  }
  const out: StokAdjustment[] = [];
  for (const adj of adjs) {
    if (adj.delta >= 0 || adj.warna === "_") {
      out.push(adj);
      continue;
    }
    const need = -adj.delta;
    const own = await get(adj.kode, adj.size, adj.warna, adj.location);
    const short = Math.max(0, need - own);
    const pend = short > 0 ? await get(adj.kode, adj.size, "_", adj.location) : 0;
    const fromPending = Math.min(pend, short);
    const fromColor = need - fromPending;
    cache.set(keyOf(adj.kode, adj.size, adj.warna, adj.location), Math.max(0, own - fromColor));
    if (fromPending > 0) {
      cache.set(keyOf(adj.kode, adj.size, "_", adj.location), pend - fromPending);
    }
    if (fromColor > 0) out.push({ ...adj, delta: -fromColor });
    if (fromPending > 0) {
      out.push({
        kode: adj.kode,
        size: adj.size,
        warna: "_",
        location: adj.location,
        delta: -fromPending,
      });
    }
  }
  return out;
}

function buildReturnAdjustments(
  originalSale: LocalSale,
  returnItems: SaleItem[],
  fallbackLocation: PosLocation,
) {
  const origAdjs = originalSale.stok_adjustments ?? [];
  const adjs: StokAdjustment[] = [];

  function distribute(kode: string, size: string, warna: string, qtyToReturn: number) {
    const matches = origAdjs.filter(
      (a) => a.kode === kode && a.size === size && a.warna === warna && a.delta < 0,
    );
    if (!matches.length) {
      adjs.push({ kode, size, warna, location: fallbackLocation, delta: qtyToReturn });
      return;
    }
    const totalOriginal = matches.reduce((s, a) => s + Math.abs(a.delta), 0);
    const shares = matches.map((a) => {
      const originalQty = Math.abs(a.delta);
      const raw = totalOriginal > 0 ? (originalQty / totalOriginal) * qtyToReturn : 0;
      return {
        location: a.location,
        cap: originalQty,
        floor: Math.min(originalQty, Math.floor(raw)),
        frac: raw - Math.floor(raw),
      };
    });
    let leftover = qtyToReturn - shares.reduce((s, x) => s + x.floor, 0);
    const order = [...shares].sort((a, b) => b.frac - a.frac);
    for (const s of order) {
      if (leftover <= 0) break;
      const room = s.cap - s.floor;
      if (room <= 0) continue;
      const add = Math.min(room, leftover);
      s.floor += add;
      leftover -= add;
    }
    for (const s of shares) {
      if (s.floor > 0) adjs.push({ kode, size, warna, location: s.location, delta: s.floor });
    }
    if (leftover > 0) {
      adjs.push({ kode, size, warna, location: fallbackLocation, delta: leftover });
    }
  }

  for (const item of returnItems) {
    if (Array.isArray(item.warna) && item.warna.length > 0) {
      for (const w of item.warna) {
        if ((w.qty ?? 0) > 0) distribute(item.kode, item.size as string, w.nama, w.qty);
      }
    } else if ((item.qty ?? 0) > 0) {
      distribute(item.kode, item.size as string, "_", item.qty as number);
    }
  }
  return adjs;
}

const RETUR_COLUMNS =
  "id, date, created_at, type, location, items, discount, total, buyer_name, buyer_hp, pelanggan_id, client_ref";

async function loadRetursSince(from: string): Promise<LocalSale[]> {
  let local: LocalSale[] = [];
  try {
    local = await db.sales
      .where("date")
      .aboveOrEqual(from)
      .filter((s) => s.type === "retur")
      .toArray();
  } catch {
    local = [];
  }
  if (!navigator.onLine) return local;
  try {
    const { data, error } = await supabase
      .from("sales")
      .select(RETUR_COLUMNS)
      .eq("type", "retur")
      .gte("date", from);
    if (error) throw error;
    return [...local, ...((data ?? []) as LocalSale[])];
  } catch {
    return local;
  }
}

export function useSalesReport(dateFilter: string) {
  const [sales, setSales] = useState<LocalSale[]>([]);
  const [returs, setReturs] = useState<LocalSale[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const shownFilter = useRef(dateFilter);
  shownFilter.current = dateFilter;

  function resolveDates() {
    const now = new Date();
    const todayStr = localDateStr(now);
    let from: string, to: string;
    if (dateFilter === "today") {
      from = to = todayStr;
    } else if (dateFilter === "week") {
      const d = new Date(now);
      d.setDate(d.getDate() - 7);
      from = localDateStr(d);
      to = todayStr;
    } else if (dateFilter === "month") {
      const d = new Date(now.getFullYear(), now.getMonth(), 1);
      from = localDateStr(d);
      to = todayStr;
    } else if (dateFilter === "year") {
      from = `${now.getFullYear()}-01-01`;
      to = todayStr;
    } else if (dateFilter.includes(":")) {
      [from, to] = dateFilter.split(":") as [string, string];
    } else {
      from = to = dateFilter;
    }
    return { from, to };
  }

  const reload = useCallback(async () => {
    const { from, to } = resolveDates();
    let all: LocalSale[];
    if (from === to) {
      all = await db.sales.where("date").equals(from).reverse().sortBy("created_at");
    } else {
      all = await db.sales
        .where("date")
        .between(from, to, true, true)
        .reverse()
        .sortBy("created_at");
    }
    const returRows = await loadRetursSince(from);
    if (shownFilter.current !== dateFilter) return;
    setSales(all);
    setReturs(returRows);
  }, [dateFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const syncAndLoad = useCallback(async () => {
    setLoading(true);
    const { from, to } = resolveDates();
    if (navigator.onLine) {
      await syncSalesForRange(from, to, user?.email ?? null);
    }
    let all: LocalSale[];
    if (from === to) {
      all = await db.sales.where("date").equals(from).reverse().sortBy("created_at");
    } else {
      all = await db.sales
        .where("date")
        .between(from, to, true, true)
        .reverse()
        .sortBy("created_at");
    }
    const returRows = await loadRetursSince(from);
    if (shownFilter.current !== dateFilter) return;
    setSales(all);
    setReturs(returRows);
    setLoading(false);
  }, [dateFilter, user]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    syncAndLoad();
  }, [syncAndLoad]);

  return { sales, returs, loading, reload };
}

const RECENT_DAYS = 60;

/** Sales of the last two months kept on this phone, newest first. Works offline. */
export function useRecentSales() {
  const [recentSales, setRecentSales] = useState<LocalSale[]>([]);
  const reloadRecent = useCallback(async () => {
    const from = new Date();
    from.setDate(from.getDate() - RECENT_DAYS);
    try {
      const rows = await db.sales
        .where("date")
        .aboveOrEqual(localDateStr(from))
        .filter((s) => s.type !== "retur")
        .reverse()
        .sortBy("created_at");
      setRecentSales(rows);
    } catch {
      setRecentSales([]);
    }
  }, []);
  useEffect(() => {
    void reloadRecent();
  }, [reloadRecent]);
  return { recentSales, reloadRecent };
}

export async function isSaleSynced(localId: number): Promise<boolean> {
  return (await db.sales.get(localId))?.status === "synced";
}

export function useCreateSale() {
  const { user } = useAuth();

  return async function createSale({
    items,
    total,
    discount = 0,
    buyerName,
    buyerHp,
    pelangganId,
    location,
    skipStockAdjustment = false,
    stokAdjustments,
  }: CreateSaleInput): Promise<number> {
    const now = new Date();
    const loc = location ?? getMarketLocation(now);
    const adjs = skipStockAdjustment
      ? (stokAdjustments ?? [])
      : await splitPendingAdjustments(buildAdjustments(items, loc, -1));

    const sale: LocalSale = {
      date: localDateStr(now),
      created_at: now.toISOString(),
      type: "sale",
      location: loc,
      buyer_name: buyerName || null,
      buyer_hp: buyerHp || null,
      pelanggan_id: pelangganId || null,
      items,
      discount,
      total,
      status: "pending",
      stok_adjustments: adjs,
      created_by_email: user?.email ?? null,
      created_by_name: displayName(user),
      client_ref: newClientRef(),
      ...(skipStockAdjustment ? { skip_stok_remote: true } : {}),
    };

    const localId = await db.sales.add(sale);
    if (!skipStockAdjustment) await applyStokLocal(adjs);

    if (navigator.onLine) {
      try {
        const { id: _lid, status, supabase_id: _sid, ...payload } = { ...sale, id: localId };
        const { id: supaId, isNew } = await saveSaleWithStok(payload, {
          applyStok: !skipStockAdjustment,
        });
        await db.sales.update(localId, { status: "synced", supabase_id: supaId });

        if (isNew) {
          supabase.functions
            .invoke("notify-sale", {
              body: { sale: { ...sale, id: supaId }, createdBy: displayName(user) },
            })
            .catch(() => {});
        }
      } catch {}
    }

    return localId;
  };
}

// Dipakai khusus utk keep "terkirim": stok sudah dikurangi lebih dulu
// (lihat useAdjustStokOnly), jadi createSale dipanggil dgn
// skipStockAdjustment agar tidak dikurangi dobel; stok_adjustments yang
// disimpan di sales tetap persis sama dgn yang diterapkan saat terkirim,
// supaya retur nanti tetap mengembalikan ke lokasi yang benar.
const OFFLINE_STOK_MSG = "Tidak ada koneksi internet. Sambungkan internet lalu coba lagi.";

export function useAdjustStokOnly() {
  return async function adjustStokOnly({
    items,
    location,
    sign = -1,
  }: {
    items: SaleItem[];
    location: PosLocation;
    sign?: number;
  }) {
    const adjs = await splitPendingAdjustments(buildAdjustments(items, location, sign));
    if (adjs.length === 0) return adjs;
    if (!navigator.onLine) throw new Error(OFFLINE_STOK_MSG);
    const applied = await applyStokToSupabase(adjs);
    await applyStokLocal(applied);
    return applied;
  };
}

export function useReverseStokAdjustments() {
  return async function reverseStokAdjustments(
    stokAdjustments: StokAdjustment[] | null | undefined,
  ) {
    const reversed = (stokAdjustments ?? []).map((a) => ({ ...a, delta: -a.delta }));
    if (reversed.length === 0) return reversed;
    if (!navigator.onLine) throw new Error(OFFLINE_STOK_MSG);
    await applyStokToSupabase(reversed);
    await applyStokLocal(reversed);
    return reversed;
  };
}

const ORIGINAL_SALE_SYNC_MS = 3000;

/** Newest copy of a sale from the server, kept on this phone so it can be edited. Null when deleted. */
export async function loadSaleForEdit(sale: LocalSale): Promise<LocalSale | null> {
  let remoteId = sale.supabase_id;
  if (!remoteId && typeof sale.id === "number") {
    // The list may be older than the last sync, which can have sent this sale.
    const current = await db.sales.get(sale.id);
    if (!current?.supabase_id) return current ?? null;
    remoteId = current.supabase_id;
  }
  remoteId ??= String(sale.id);
  const { data, error } = await supabase.from("sales").select("*").eq("id", remoteId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const { id, ...rest } = data;
  const row: LocalSale = { ...rest, supabase_id: id, status: "synced", error_msg: null };
  return db.transaction("rw", db.sales, async () => {
    const local =
      (await db.sales.where("supabase_id").equals(id).first()) ??
      (row.client_ref
        ? await db.sales.filter((s) => s.client_ref === row.client_ref).first()
        : undefined);
    // Edited here before the server's answer arrived: that edit still has to be sent.
    if (local && !local.supabase_id && local.edit_history?.length) return local;
    if (local) {
      await db.sales.update(local.id as number, row);
      return { ...local, ...row };
    }
    return { ...row, id: await db.sales.add(row) };
  });
}

async function findLocalSale({ id, supabase_id: supabaseId }: LocalSale) {
  const synced = supabaseId
    ? await db.sales.where("supabase_id").equals(supabaseId).first()
    : undefined;
  return synced ?? (await db.sales.get(id as number));
}

export async function isSaleUnchanged(sale: LocalSale): Promise<boolean> {
  await Promise.race([
    syncSalesForRange(sale.date, sale.date),
    new Promise((resolve) => setTimeout(resolve, ORIGINAL_SALE_SYNC_MS)),
  ]);
  const current = await findLocalSale(sale);
  return !!current && sameSaleContents(current, sale);
}

const RETUR_UPLOAD_MS = 8000;

async function sendReturs(ids: number[]) {
  for (const id of ids) {
    try {
      // Sending an earlier part can change the customer id, and the sync may have sent this one.
      const row = await db.sales.get(id);
      if (!row || row.status === "synced") continue;
      const { id: supaId } = await saveSaleWithStok(row);
      await db.sales.update(id, { status: "synced", supabase_id: supaId });
    } catch {}
  }
}

/** One return over one or more sales. Every sale gets its own row, so totals, stock and location stay with it. */
export function useCreateReturs() {
  const { user } = useAuth();

  return async function createReturs(parts: ReturPart[]): Promise<number[]> {
    const now = new Date();
    const rows = parts.map(({ originalSale, items, total, clientRef }): LocalSale => {
      const location = originalSale.location ?? getMarketLocation(now);
      const returDari = returRefOf(originalSale);
      const marks = {
        ...(returDari ? { retur_dari: returDari } : {}),
        ...(parts.length > 1
          ? { return_group: parts[0]?.clientRef, return_from_date: originalSale.date }
          : {}),
      };
      return {
        date: localDateStr(now),
        created_at: now.toISOString(),
        type: "retur",
        location,
        buyer_name: originalSale.buyer_name ?? null,
        buyer_hp: originalSale.buyer_hp ?? null,
        pelanggan_id: originalSale.pelanggan_id ?? null,
        items: items.map((item) => ({ ...item, ...marks })),
        discount: 0,
        total,
        status: "pending",
        stok_adjustments: buildReturnAdjustments(originalSale, items, location),
        created_by_email: user?.email ?? null,
        created_by_name: displayName(user),
        client_ref: clientRef,
      };
    });

    const refs = rows.map((r) => r.client_ref);
    const added: (LocalSale & { id: number })[] = [];
    const ids = await db.transaction("rw", db.sales, async () => {
      const recorded = await db.sales.filter((s) => refs.includes(s.client_ref)).toArray();
      const result: number[] = [];
      for (const row of rows) {
        const existing = recorded.find((s) => s.client_ref === row.client_ref);
        const id = existing?.id ?? (await db.sales.add(row));
        if (!existing) added.push({ ...row, id });
        result.push(id);
      }
      return result;
    });

    for (const row of added) await applyStokLocal(row.stok_adjustments ?? []);

    if (navigator.onLine) {
      const slow = new Promise((resolve) => setTimeout(resolve, RETUR_UPLOAD_MS));
      await Promise.race([sendReturs(added.map((row) => row.id)), slow]);
    }

    return ids;
  };
}

export function useCreateRetur() {
  const createReturs = useCreateReturs();
  return async function createRetur(input: CreateReturInput): Promise<number> {
    const [id] = await createReturs([{ ...input, clientRef: input.clientRef ?? newClientRef() }]);
    return id as number;
  };
}

export function useUpdateSale() {
  const { user } = useAuth();

  return async function updateSale(updatedSale: UpdateSaleInput) {
    await waitForPendingInsert(updatedSale.id);

    const freshSale = (await db.sales.get(updatedSale.id as number)) ?? updatedSale;

    const items = updatedSale.items ?? [];
    const subtotal = items.reduce((s, item) => {
      const qty = Array.isArray(item.warna)
        ? (item.warna as WarnaQty[]).reduce((ss, w) => ss + (w.qty ?? 0), 0)
        : (item.qty ?? 0);

      return s + qty * (item.harga as number);
    }, 0);

    const discount = updatedSale.discount ?? 0;
    const total = Math.max(0, subtotal - discount);

    const editEntry = {
      at: new Date().toISOString(),
      by: user?.email ?? "unknown",
      note: updatedSale._editNote?.trim() ?? "",
      changes: saleChanges(freshSale, { ...updatedSale, items, discount, total }),
    };

    const editHistory = [...(updatedSale.edit_history ?? []), editEntry];

    const saleLocation = freshSale.location ?? updatedSale.location;
    const reversedOldAdjustments = (freshSale.stok_adjustments ?? []).map((a) => ({
      ...a,
      delta: -a.delta,
    }));
    const newAdjustments = await splitPendingAdjustments(
      buildAdjustments(items, saleLocation, -1),
      reversedOldAdjustments,
    );
    const stockDiff = [...reversedOldAdjustments, ...newAdjustments];

    const patch = {
      items,
      discount,
      total,
      buyer_name: updatedSale.buyer_name ?? null,
      buyer_hp: updatedSale.buyer_hp ?? null,
      edit_history: editHistory,
      stok_adjustments: newAdjustments,
    };

    if (freshSale.supabase_id) {
      if (!navigator.onLine) {
        throw new Error("Tidak ada koneksi internet. Sambungkan internet lalu coba edit lagi.");
      }

      const supabasePayload = {
        items,
        discount,
        total,
        buyer_name: updatedSale.buyer_name ?? null,
        buyer_hp: updatedSale.buyer_hp ?? null,
        edit_history: editHistory,
        stok_adjustments: newAdjustments,
      };

      await updateSaleWithStok(freshSale.supabase_id, supabasePayload, stockDiff);
    }

    if (stockDiff.length > 0) await applyStokLocal(stockDiff);

    await db.sales.update(freshSale.id as number, patch);
  };
}

export function useDeleteSale() {
  return async function deleteSale(sale: LocalSale) {
    await waitForPendingInsert(sale.id);

    const freshSale = (await db.sales.get(sale.id as number)) ?? sale;

    const reversed = (freshSale.stok_adjustments ?? []).map((a) => ({ ...a, delta: -a.delta }));

    if (freshSale.supabase_id) {
      if (!navigator.onLine) {
        throw new Error("Tidak ada koneksi internet. Sambungkan internet lalu coba hapus lagi.");
      }
      await deleteSaleFromSupabase(freshSale);
    }

    await db.sales.delete(freshSale.id as number);

    markSaleDeleted(freshSale.supabase_id);

    await applyStokLocal(reversed);
  };
}
