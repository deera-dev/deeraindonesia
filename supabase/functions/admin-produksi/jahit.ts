import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { logHistory } from "../_shared/history.ts";
import { asRaw, optionalDate, text } from "../_shared/input.ts";

type Row = Record<string, unknown>;

const CARD_SELECT =
  "*, produksi_batch(tanggal_produksi, upah_jahit, tukang_potong_id, tukang_potong_nama)";

function check(error: unknown) {
  if (error) throw error;
}

function cardId(raw: unknown) {
  return text(asRaw(raw).cardId, "Kartu jahit tidak ditemukan.");
}

function produk(raw: unknown) {
  const r = asRaw(raw);
  return { kode: String(r.kode ?? ""), nama: String(r.nama ?? "") };
}

export async function cards(db: SupabaseClient) {
  const { data, error } = await db
    .from("jahit_cards")
    .select(CARD_SELECT)
    .neq("status", "done")
    .is("cmt_jahit_kirim_id", null)
    .order("created_at", { ascending: false });
  check(error);
  return data ?? [];
}

export async function doneCards(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const dateFrom = optionalDate(r.dateFrom);
  const dateTo = optionalDate(r.dateTo);
  const search = typeof r.search === "string" ? r.search.trim() : "";
  let q = db
    .from("jahit_cards")
    .select(CARD_SELECT)
    .eq("status", "done")
    .order("done_at", { ascending: false })
    .limit(200);
  if (dateFrom) q = q.gte("done_at", `${dateFrom}T00:00:00`);
  if (dateTo) q = q.lte("done_at", `${dateTo}T23:59:59`);
  if (search) q = q.ilike("kode_produk", `%${search}%`);
  const { data, error } = await q;
  check(error);
  return data ?? [];
}

export async function karyawanJahit(db: SupabaseClient) {
  const { data, error } = await db
    .from("karyawan")
    .select("id, nama")
    .eq("tim", "jahit")
    .eq("aktif", true)
    .order("nama");
  check(error);
  return data ?? [];
}

export async function cardById(db: SupabaseClient, raw: unknown) {
  const { data, error } = await db
    .from("jahit_cards")
    .select(CARD_SELECT)
    .eq("id", text(asRaw(raw).id, "Kartu jahit tidak ditemukan."))
    .maybeSingle();
  check(error);
  return data ?? null;
}

export async function setTukangPotong(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const { error } = await db
    .from("produksi_batch")
    .update({ tukang_potong_id: r.tukangPotongId, tukang_potong_nama: r.tukangPotongNama })
    .eq("id", text(r.batchId, "Batch tidak ditemukan."));
  check(error);
  return { ok: true };
}

export async function syncBatchCards(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const batchId = typeof r.batchId === "string" ? r.batchId : "";
  const sizes = (Array.isArray(r.sizes) ? r.sizes : []).map(asRaw);
  if (!batchId || sizes.length === 0) return { inserted: [], resyncKirimIds: [] };

  const { data: existing, error: fetchErr } = await db
    .from("jahit_cards")
    .select("id, size, warna, qty, status, cmt_jahit_kirim_id")
    .eq("batch_id", batchId);
  check(fetchErr);
  const byKey: Record<string, Row> = {};
  for (const c of (existing ?? []) as Row[]) byKey[`${c.size}__${c.warna}`] = c;

  const rows: Row[] = [];
  const resync = new Set<string>();
  for (const sz of sizes) {
    for (const w of (Array.isArray(sz.warna) ? sz.warna : []).map(asRaw)) {
      const qty = Number(w.qty) || 0;
      const match = byKey[`${sz.size}__${w.warna}`];
      if (!match) {
        rows.push({
          batch_id: batchId,
          kode_produk: r.kode,
          nama_produk: r.nama,
          size: sz.size,
          warna: w.warna,
          qty,
        });
        continue;
      }
      if (match.status === "belum_assign" && Number(match.qty) !== qty) {
        const { error } = await db
          .from("jahit_cards")
          .update({ qty, updated_at: new Date().toISOString() })
          .eq("id", match.id);
        check(error);
        if (typeof match.cmt_jahit_kirim_id === "string") resync.add(match.cmt_jahit_kirim_id);
      }
    }
  }

  let inserted: unknown[] = [];
  if (rows.length > 0) {
    const { data, error } = await db.from("jahit_cards").insert(rows).select("*");
    check(error);
    inserted = (data ?? rows) as unknown[];
  }
  return { inserted, resyncKirimIds: [...resync] };
}

export async function renameBatchCards(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  if (typeof r.batchId !== "string" || !r.batchId) return { ok: true };
  const { error } = await db
    .from("jahit_cards")
    .update({ kode_produk: r.kode, nama_produk: r.nama, updated_at: new Date().toISOString() })
    .eq("batch_id", r.batchId);
  check(error);
  return { ok: true };
}

export async function assignCards(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const ids = Array.isArray(r.cardIds) ? r.cardIds.filter((x) => typeof x === "string") : [];
  if (ids.length === 0) throw new Error("Pilih kartu jahit dulu.");
  const karyawanId =
    r.karyawanId == null || r.karyawanId === ""
      ? null
      : text(r.karyawanId, "Penjahit tidak valid.");
  const now = new Date().toISOString();
  const { error } = await db
    .from("jahit_cards")
    .update({
      karyawan_id: karyawanId,
      karyawan_nama: karyawanId ? String(r.karyawanNama ?? "") : null,
      assigned_at: karyawanId ? now : null,
      updated_at: now,
    })
    .in("id", ids)
    .eq("status", "belum_assign");
  check(error);
  await logHistory(db, {
    action: "jahit-bagikan",
    category: "produksi",
    ...produk(raw),
    snapshot: { karyawan: karyawanId ? r.karyawanNama : null, kartu: ids.length },
  });
  return { ok: true };
}

export async function receiveCard(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const id = cardId(raw);
  const now = new Date().toISOString();
  const { data: current, error: readError } = await db
    .from("jahit_cards")
    .select("karyawan_id, assigned_at")
    .eq("id", id)
    .maybeSingle();
  check(readError);
  const cur = (current ?? {}) as Row;
  const sameKaryawan = cur.karyawan_id && cur.karyawan_id === r.karyawanId;
  const { error } = await db
    .from("jahit_cards")
    .update({
      karyawan_id: r.karyawanId,
      karyawan_nama: r.karyawanNama,
      qty: r.qty,
      status: "ready_finishing",
      assigned_at: sameKaryawan && cur.assigned_at ? cur.assigned_at : now,
      moved_to_progress_at: now,
      moved_to_finishing_at: now,
      updated_at: now,
    })
    .eq("id", id);
  check(error);
  await logHistory(db, {
    action: "jahit-terima-setoran",
    category: "produksi",
    ...produk(raw),
    snapshot: { karyawan: r.karyawanNama, qty: r.qty, status: "ready_finishing" },
  });
  return { ok: true };
}

export async function unassignCard(db: SupabaseClient, raw: unknown) {
  const { error } = await db
    .from("jahit_cards")
    .update({
      status: "belum_assign",
      moved_to_progress_at: null,
      moved_to_finishing_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", cardId(raw))
    .eq("status", "ready_finishing");
  check(error);
  await logHistory(db, {
    action: "jahit-batal-terima",
    category: "produksi",
    ...produk(raw),
    snapshot: { status: "belum_assign" },
  });
  return { ok: true };
}

export async function markDone(db: SupabaseClient, raw: unknown) {
  const ids = asRaw(raw).cardIds;
  const list = Array.isArray(ids) ? ids.filter((x) => typeof x === "string") : [cardId(raw)];
  if (list.length === 0) return { ok: true };
  const now = new Date().toISOString();
  const { error } = await db
    .from("jahit_cards")
    .update({ status: "done", done_at: now, updated_at: now })
    .in("id", list);
  check(error);
  await logHistory(db, {
    action: "jahit-tandai-selesai",
    category: "produksi",
    ...produk(raw),
    snapshot: Array.isArray(ids) ? { status: "done", kartu: list.length } : { status: "done" },
  });
  return { ok: true };
}
