import { fetchAllRows } from "@deera/shared/lib/fetchAllRows";
import { supabase } from "@deera/shared/lib/supabase";
import type { StokAdjustment } from "../shared/types";
import { db, type LocalPelanggan, type LocalSale, type LocalStokWarna } from "./db";
import { buyerIdOnServer, isUnsentPelanggan, sendUnsentPelanggan } from "./pelangganSync";

type SalePayload = Partial<LocalSale>;
type SupabaseErrorLike = { code?: string; message?: string } | null | undefined;

let _syncProductsPromise: Promise<Record<string, unknown>[]> | null = null;

export function syncProducts() {
  if (_syncProductsPromise) return _syncProductsPromise;

  _syncProductsPromise = (async () => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false })
      .order("kode", { ascending: true });
    if (error) throw error;
    const rows = (data ?? []) as (Record<string, unknown> & { kode: string })[];

    await db.transaction("rw", db.products, async () => {
      await db.products.clear();
      await db.products.bulkPut(rows);
    });

    return rows;
  })()
    .catch((err) => {
      console.warn("[sync] syncProducts failed:", err.message);
      throw err;
    })
    .finally(() => {
      _syncProductsPromise = null;
    });

  return _syncProductsPromise;
}

let _syncStokPromise: Promise<LocalStokWarna[]> | null = null;

export function syncStok() {
  if (_syncStokPromise) return _syncStokPromise;

  _syncStokPromise = (async () => {
    const { data, error } = await fetchAllRows<LocalStokWarna>((from, to) =>
      supabase.from("stok_warna").select("*").order("id").range(from, to),
    );
    if (error) throw error;
    const rows = data;

    await db.transaction("rw", db.stok_warna, async () => {
      await db.stok_warna.clear();
      await db.stok_warna.bulkPut(rows);
    });

    return rows;
  })()
    .catch((err) => {
      console.warn("[sync] syncStok failed:", err.message);
      throw err;
    })
    .finally(() => {
      _syncStokPromise = null;
    });

  return _syncStokPromise;
}

export async function applyStokToSupabase(
  adjustments: StokAdjustment[] | null | undefined,
): Promise<StokAdjustment[]> {
  if (!adjustments?.length) return [];
  const { data, error } = await supabase.rpc("apply_stok_adjustments", {
    p_adjustments: adjustments,
  });
  if (error) throw error;
  const applied = (data as { applied?: unknown } | null)?.applied;
  return Array.isArray(applied) ? (applied as StokAdjustment[]) : adjustments;
}

async function applyStokBestEffort(adjustments: StokAdjustment[] | null | undefined) {
  try {
    await applyStokToSupabase(adjustments);
  } catch (err) {
    console.warn("[sync] applyStok failed for", adjustments, (err as Error).message);
  }
}

// Fallback ke jalur lama hanya selama migrasi 20261224 belum diterapkan.
function isMissingRpc(error: SupabaseErrorLike) {
  return error?.code === "PGRST202" || error?.code === "42883";
}

export async function applyStokLocal(adjustments: StokAdjustment[]) {
  for (const adj of adjustments) {
    try {
      const row = await db.stok_warna.get([adj.kode, adj.size, adj.warna]);
      if (row) {
        const newVal = Math.max(0, ((row[adj.location] as number | undefined) ?? 0) + adj.delta);
        await db.stok_warna.update([adj.kode, adj.size, adj.warna], {
          [adj.location]: newVal,
        });
      }
    } catch (err) {
      console.warn("[sync] applyStokLocal failed for", adj, (err as Error).message);
    }
  }
}

const _inFlightInserts = new Map<number | undefined, Promise<void>>();

const _inFlightRefs = new Map<string, Promise<unknown>>();

/** Resolves once no request is sending this sale, whoever started it. */
export async function waitForPendingInsert(localSaleId: number | undefined) {
  await _inFlightInserts.get(localSaleId);
  if (localSaleId === undefined || _inFlightRefs.size === 0) return;
  const ref = (await db.sales.get(localSaleId))?.client_ref;
  if (ref) await _inFlightRefs.get(ref)?.catch(() => {});
}

const SALE_COLUMNS: (keyof LocalSale & string)[] = [
  "date",
  "created_at",
  "type",
  "location",
  "buyer_name",
  "buyer_hp",
  "pelanggan_id",
  "items",
  "discount",
  "total",
  "stok_adjustments",
  "edit_history",
  "created_by_email",
  "created_by_name",
  "client_ref",
];

// Baris lokal punya kolom yang tidak ada di tabel sales (status, error_msg,
// supabase_id, dst). Mengirimnya bikin PostgREST menolak (PGRST204).
export function toSalePayload(sale: SalePayload): SalePayload {
  const payload: SalePayload = {};
  for (const col of SALE_COLUMNS) {
    if (sale[col] !== undefined) payload[col] = sale[col];
  }
  return payload;
}

// Index unik client_ref bersifat parsial (WHERE client_ref IS NOT NULL), jadi
// upsert onConflict ditolak Postgres (42P10). Pakai insert biasa: duplikat
// client_ref ditolak dgn 23505, lalu ambil id baris yang sudah ada.
export async function insertSaleIdempotent(
  sale: SalePayload,
): Promise<{ id: string | null; isNew: boolean }> {
  const payload = toSalePayload(sale);
  const { data, error } = await supabase.from("sales").insert(payload).select("id").single();
  if (!error) return { id: data?.id ?? null, isNew: true };
  if (error.code !== "23505" || !payload.client_ref) throw error;

  const { data: existing, error: selectError } = await supabase
    .from("sales")
    .select("id")
    .eq("client_ref", payload.client_ref)
    .maybeSingle();
  if (selectError) throw selectError;
  if (!existing) throw error;
  return { id: existing.id, isNew: false };
}

async function sendSale(
  payload: SalePayload,
  applyStok: boolean,
): Promise<{ id: string | null; isNew: boolean }> {
  const { data, error } = await supabase.rpc("create_sale_with_stok", {
    p_sale: payload,
    p_apply_stok: applyStok,
  });
  if (!error) return { id: data?.id ?? null, isNew: data?.is_new !== false };
  if (!isMissingRpc(error)) throw error;

  const result = await insertSaleIdempotent(payload);
  if (result.isNew && applyStok) await applyStokBestEffort(payload.stok_adjustments);
  return result;
}

function isMissingBuyer(error: unknown, payload: SalePayload) {
  return !!payload.pelanggan_id && (error as SupabaseErrorLike)?.code === "23503";
}

async function sendSaleWithBuyer(
  payload: SalePayload,
  applyStok: boolean,
): Promise<{ id: string | null; isNew: boolean }> {
  if (payload.pelanggan_id && (await isUnsentPelanggan(payload.pelanggan_id))) {
    payload.pelanggan_id = await buyerIdOnServer(payload);
  }
  try {
    return await sendSale(payload, applyStok);
  } catch (err) {
    if (!isMissingBuyer(err, payload)) throw err;
  }
  payload.pelanggan_id = await buyerIdOnServer(payload);
  try {
    return await sendSale(payload, applyStok);
  } catch (err) {
    if (!isMissingBuyer(err, payload)) throw err;
  }
  return sendSale({ ...payload, pelanggan_id: null }, applyStok);
}

export async function saveSaleWithStok(
  sale: SalePayload,
  { applyStok = true }: { applyStok?: boolean } = {},
): Promise<{ id: string | null; isNew: boolean }> {
  const payload = toSalePayload(sale);
  const { client_ref: ref, date } = payload;
  if (!ref || !date) return sendSaleWithBuyer(payload, applyStok);

  const work = (async () => {
    const result = await sendSaleWithBuyer(payload, applyStok);
    // Marked here, before an edit that waits for this request reads the sale again.
    if (result.isNew) {
      await db.sales
        .where("date")
        .equals(date)
        .and((s) => s.client_ref === ref)
        .modify({ status: "synced", supabase_id: result.id, error_msg: null });
    }
    return result;
  })();
  _inFlightRefs.set(ref, work);
  try {
    return await work;
  } finally {
    if (_inFlightRefs.get(ref) === work) _inFlightRefs.delete(ref);
  }
}

export async function updateSaleWithStok(
  supabaseId: string,
  patch: SalePayload,
  stockDiff?: StokAdjustment[] | null,
) {
  const { error } = await supabase.rpc("update_sale_with_stok", {
    p_id: supabaseId,
    p_patch: patch,
  });
  if (!error) return;
  if (!isMissingRpc(error)) throw new Error(error.message ?? "Gagal update di server");

  const { data, error: updateError } = await supabase
    .from("sales")
    .update(patch)
    .eq("id", supabaseId)
    .select("id");
  if (updateError) throw new Error(updateError.message ?? "Gagal update di server");
  if (!data || data.length === 0) {
    throw new Error(
      "Server tidak mengubah baris ini (0 baris terpengaruh) — kemungkinan policy UPDATE pada tabel sales menolak.",
    );
  }
  if ((stockDiff?.length ?? 0) > 0) await applyStokBestEffort(stockDiff);
}

// Refused before anything was stored, so sending it again cannot record it twice.
const wasRefusedForBuyer = (s: LocalSale) => !!s.error_msg?.includes("sales_pelanggan_id_fkey");

// "error" hanya diretry kalau punya client_ref (aman dari dobel) atau ditolak
// karena pembelinya. Baris lama lain tanpa client_ref tidak diretry otomatis.
// Edited here after its first answer got lost: the server still has the old contents.
async function sendMissedEdits(supabaseId: string, sale: LocalSale) {
  const { items, discount, total, buyer_name, buyer_hp, edit_history, stok_adjustments } = sale;
  await updateSaleWithStok(supabaseId, {
    items,
    discount,
    total,
    buyer_name,
    buyer_hp,
    edit_history,
    stok_adjustments,
  });
}

export async function flushPendingSales({ olderThanMs = 0 }: { olderThanMs?: number } = {}) {
  const candidates = await db.sales.where("status").anyOf(["pending", "error"]).toArray();
  const newest = Date.now() - olderThanMs;
  const pending = candidates.filter(
    (s) =>
      (s.status === "pending" || s.client_ref || wasRefusedForBuyer(s)) &&
      (!olderThanMs || Date.parse(s.created_at) <= newest),
  );
  if (pending.length === 0) return { synced: 0, errors: 0 };

  let synced = 0,
    errors = 0;
  for (const { id } of pending) {
    const insertPromise = (async () => {
      // Read again: the sale may have been edited, deleted or sent since the list was made.
      // One atomic step, so two syncs at once agree on the client_ref.
      await db.sales
        .where("id")
        .equals(id as number)
        .modify((s) => {
          s.client_ref ??= crypto.randomUUID();
        });
      const sale = await db.sales.get(id as number);
      if (!sale || sale.status === "synced") return;
      try {
        const { id: supabaseId, isNew } = await saveSaleWithStok(sale, {
          applyStok: !sale.skip_stok_remote,
        });
        if (!isNew && supabaseId && sale.edit_history?.length) {
          await sendMissedEdits(supabaseId, sale);
        }

        await db.sales.update(id as number, {
          status: "synced",
          supabase_id: supabaseId,
          error_msg: null,
        });
        synced++;
      } catch (err) {
        errors += await db.sales
          .where("id")
          .equals(id as number)
          .and((s) => s.status !== "synced")
          .modify({ status: "error", error_msg: (err as Error).message });
      }
    })();
    _inFlightInserts.set(id, insertPromise);
    try {
      await insertPromise;
    } finally {
      _inFlightInserts.delete(id);
    }
  }
  return { synced, errors };
}

const LS_DELETED = "deera_deleted_sale_ids";

function _loadDeletedIds() {
  try {
    const raw = localStorage.getItem(LS_DELETED);
    return new Set<string>(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set<string>();
  }
}
function _saveDeletedIds(set: Set<string>) {
  try {
    localStorage.setItem(LS_DELETED, JSON.stringify([...set]));
  } catch {}
}

const _deletedIds = _loadDeletedIds();

export function markSaleDeleted(supabaseId: string | number | null | undefined) {
  if (!supabaseId) return;
  _deletedIds.add(String(supabaseId));
  _saveDeletedIds(_deletedIds);
}

export async function syncSalesForRange(
  from: string,
  to: string,
  _currentUserEmail?: string | null,
) {
  if (!navigator.onLine) return;
  try {
    // Read before asking the server: a sale sent meanwhile is not in its answer.
    const sentIds = new Set(
      (await db.sales.where("date").between(from, to, true, true).toArray()).flatMap((s) =>
        s.supabase_id ? [String(s.supabase_id)] : [],
      ),
    );
    let query = supabase.from("sales").select("*");
    if (from === to) {
      query = query.eq("date", from);
    } else {
      query = query.gte("date", from).lte("date", to);
    }
    const { data, error } = await query;
    if (error || !data) return;

    const remoteIds = new Set(data.map((s) => String(s.id)));

    let localForRange;
    if (from === to) {
      localForRange = await db.sales.where("date").equals(from).toArray();
    } else {
      localForRange = await db.sales.where("date").between(from, to, true, true).toArray();
    }
    for (const local of localForRange) {
      if (
        local.supabase_id &&
        sentIds.has(String(local.supabase_id)) &&
        !remoteIds.has(String(local.supabase_id))
      ) {
        await db.sales.delete(local.id as number);
        markSaleDeleted(local.supabase_id);
      }
    }

    for (const remoteSale of data) {
      if (_deletedIds.has(String(remoteSale.id))) continue;

      await db.transaction("rw", db.sales, async () => {
        const copies = await db.sales.where("supabase_id").equals(remoteSale.id).primaryKeys();
        // An older version could keep the same sale twice on the phone.
        if (copies.length > 1) await db.sales.bulkDelete(copies.slice(1));
        if (copies.length > 0) return;

        const { id: supabaseId, ...saleData } = remoteSale;
        // Its answer got lost: the server has the sale, this phone still calls it unsent.
        const unconfirmed = remoteSale.client_ref
          ? await db.sales
              .where("date")
              .equals(remoteSale.date)
              .and((s) => s.client_ref === remoteSale.client_ref)
              .first()
          : undefined;
        if (unconfirmed?.edit_history?.length) return;
        if (unconfirmed) {
          await db.sales.update(unconfirmed.id as number, {
            status: "synced",
            supabase_id: supabaseId,
            error_msg: null,
          });
          return;
        }
        await db.sales.add({
          ...saleData,
          supabase_id: supabaseId,
          status: "synced",
        });
      });
    }
  } catch (err) {
    console.warn("[sync] syncSalesForRange failed:", (err as Error).message);
  }
}

export async function deleteSaleFromSupabase(sale: LocalSale) {
  if (!navigator.onLine) {
    throw new Error(
      "Tidak ada koneksi internet. Pastikan online untuk menghapus transaksi yang sudah tersync.",
    );
  }
  if (!sale.supabase_id) return;

  const { error } = await supabase.rpc("delete_sale_with_stok", { p_id: sale.supabase_id });
  if (!error) return;
  if (!isMissingRpc(error)) throw new Error(error.message ?? "Gagal hapus dari server");

  const { data, error: deleteError } = await supabase
    .from("sales")
    .delete()
    .eq("id", sale.supabase_id)
    .select("id");
  if (deleteError) throw new Error(deleteError.message ?? "Gagal hapus dari server");
  if (!data || data.length === 0) {
    throw new Error(
      "Server tidak menghapus baris ini (0 baris terpengaruh) — kemungkinan policy akses (RLS) di Supabase menolak. Cek policy DELETE pada tabel sales.",
    );
  }
  const reversed = (sale.stok_adjustments ?? []).map((a) => ({ ...a, delta: -a.delta }));
  if (reversed.length > 0) await applyStokBestEffort(reversed);
}

export async function syncPelanggan() {
  try {
    await sendUnsentPelanggan();
    const { data, error } = await supabase
      .from("pelanggan")
      .select("*")
      .order("nama", { ascending: true });
    if (error) throw error;
    await db.transaction("rw", db.pelanggan, async () => {
      const unsent = await db.pelanggan.filter((p) => !!p.sync_state).toArray();
      await db.pelanggan.clear();
      await db.pelanggan.bulkPut([...((data ?? []) as LocalPelanggan[]), ...unsent]);
    });
    return data ?? [];
  } catch (err) {
    console.warn("[sync] syncPelanggan failed:", (err as Error).message);
    return [];
  }
}

export async function initSync() {
  if (!navigator.onLine) return;
  await Promise.all([syncProducts(), syncStok(), syncPelanggan()]);
  await flushPendingSales();
}
