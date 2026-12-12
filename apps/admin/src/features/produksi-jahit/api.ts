import { supabase } from "@deera/shared/lib/supabase";
import { resyncKirimQtyFromCards } from "../cmt/api";
import { logHistory } from "../history/api";
import type { BatchSizeInput, DoneJahitCardsFilter, JahitCard, KaryawanJahit } from "./schema";

const JAHIT_CARD_SELECT =
  "*, produksi_batch(tanggal_produksi, upah_jahit, tukang_potong_id, tukang_potong_nama)";

export async function fetchJahitCards(): Promise<JahitCard[]> {
  const { data, error } = await supabase
    .from("jahit_cards")
    .select(JAHIT_CARD_SELECT)
    .neq("status", "done")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchDoneJahitCards({
  dateFrom = null,
  dateTo = null,
  search = "",
}: DoneJahitCardsFilter = {}): Promise<JahitCard[]> {
  let q = supabase
    .from("jahit_cards")
    .select(JAHIT_CARD_SELECT)
    .eq("status", "done")
    .order("done_at", { ascending: false })
    .limit(200);
  if (dateFrom) q = q.gte("done_at", `${dateFrom}T00:00:00`);
  if (dateTo) q = q.lte("done_at", `${dateTo}T23:59:59`);
  if (search?.trim()) q = q.ilike("kode_produk", `%${search.trim()}%`);

  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function fetchKaryawanJahit(): Promise<KaryawanJahit[]> {
  const { data, error } = await supabase
    .from("karyawan")
    .select("id, nama")
    .eq("tim", "jahit")
    .eq("aktif", true)
    .order("nama");
  if (error) throw error;
  return data ?? [];
}

export async function setTukangPotongForBatch({
  batchId,
  tukangPotongId,
  tukangPotongNama,
}: {
  batchId: string;
  tukangPotongId: string;
  tukangPotongNama: string;
}): Promise<void> {
  const { error } = await supabase
    .from("produksi_batch")
    .update({ tukang_potong_id: tukangPotongId, tukang_potong_nama: tukangPotongNama })
    .eq("id", batchId);
  if (error) throw error;
}

export async function createJahitCardsForBatch({
  batchId,
  kode,
  nama,
  sizes,
}: {
  batchId: string;
  kode: string;
  nama: string;
  sizes: BatchSizeInput[];
}): Promise<JahitCard[]> {
  if (!batchId || !sizes?.length) return [];

  const { data: existing, error: fetchErr } = await supabase
    .from("jahit_cards")
    .select("id, size, warna, qty, status, cmt_jahit_kirim_id")
    .eq("batch_id", batchId);
  if (fetchErr) throw fetchErr;

  interface ExistingCard {
    id: string;
    size: string;
    warna: string;
    qty: number | string | null;
    status: string;
    cmt_jahit_kirim_id: string | null;
  }
  const existingByKey: Record<string, ExistingCard> = {};
  for (const r of (existing ?? []) as ExistingCard[]) {
    existingByKey[`${r.size}__${r.warna}`] = r;
  }

  const rows: Array<{
    batch_id: string;
    kode_produk: string;
    nama_produk: string;
    size: string;
    warna: string;
    qty: number;
  }> = [];
  const kirimIdsToResync = new Set<string>();
  for (const sz of sizes) {
    for (const w of sz.warna ?? []) {
      const key = `${sz.size}__${w.warna}`;
      const qty = Number(w.qty) || 0;
      const match = existingByKey[key];

      if (!match) {
        rows.push({
          batch_id: batchId,
          kode_produk: kode,
          nama_produk: nama,
          size: sz.size,
          warna: w.warna,
          qty,
        });
        continue;
      }

      if (match.status === "belum_assign" && Number(match.qty) !== qty) {
        const { error: updErr } = await supabase
          .from("jahit_cards")
          .update({ qty, updated_at: new Date().toISOString() })
          .eq("id", match.id);
        if (updErr) throw updErr;
        if (match.cmt_jahit_kirim_id) kirimIdsToResync.add(match.cmt_jahit_kirim_id);
      }
    }
  }

  let inserted: JahitCard[] = [];
  if (rows.length > 0) {
    const { data, error } = await supabase.from("jahit_cards").insert(rows).select("*");
    if (error) throw error;
    inserted = (data ?? rows) as JahitCard[];
  }

  if (kirimIdsToResync.size > 0) {
    await resyncKirimQtyFromCards([...kirimIdsToResync]);
  }

  return inserted;
}

export async function renameJahitCardsForBatch({
  batchId,
  kode,
  nama,
}: {
  batchId: string;
  kode: string;
  nama: string;
}): Promise<void> {
  if (!batchId) return;
  const { error } = await supabase
    .from("jahit_cards")
    .update({ kode_produk: kode, nama_produk: nama, updated_at: new Date().toISOString() })
    .eq("batch_id", batchId);
  if (error) throw error;
}

export async function fetchJahitCardById(id: string): Promise<JahitCard | null> {
  const { data, error } = await supabase
    .from("jahit_cards")
    .select(JAHIT_CARD_SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ?? null;
}

export async function receiveCard({
  cardId,
  karyawanId,
  karyawanNama,
  qty,
  kode,
  nama,
}: {
  cardId: string;
  karyawanId: string;
  karyawanNama: string;
  qty: number;
  kode: string;
  nama: string;
}): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("jahit_cards")
    .update({
      karyawan_id: karyawanId,
      karyawan_nama: karyawanNama,
      qty,
      status: "ready_finishing",
      assigned_at: now,
      moved_to_progress_at: now,
      moved_to_finishing_at: now,
      updated_at: now,
    })
    .eq("id", cardId);
  if (error) throw error;

  logHistory({
    action: "jahit-terima-setoran",
    category: "produksi",
    kode,
    nama,
    snapshot: { karyawan: karyawanNama, qty, status: "ready_finishing" },
  }).catch(() => {});
}

export async function unassignCard({
  cardId,
  kode,
  nama,
}: {
  cardId: string;
  kode: string;
  nama: string;
}): Promise<void> {
  const { error } = await supabase
    .from("jahit_cards")
    .update({
      status: "belum_assign",
      karyawan_id: null,
      karyawan_nama: null,
      assigned_at: null,
      moved_to_progress_at: null,
      moved_to_finishing_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", cardId);
  if (error) throw error;

  logHistory({
    action: "jahit-batal-terima",
    category: "produksi",
    kode,
    nama,
    snapshot: { status: "belum_assign" },
  }).catch(() => {});
}

export async function markCardDone({
  cardId,
  kode,
  nama,
}: {
  cardId: string;
  kode: string;
  nama: string;
}): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("jahit_cards")
    .update({ status: "done", done_at: now, updated_at: now })
    .eq("id", cardId);
  if (error) throw error;

  logHistory({
    action: "jahit-tandai-selesai",
    category: "produksi",
    kode,
    nama,
    snapshot: { status: "done" },
  }).catch(() => {});
}

export async function markCardsDone({
  cardIds,
  kode,
  nama,
}: {
  cardIds: string[];
  kode: string;
  nama: string;
}): Promise<void> {
  if (!cardIds?.length) return;
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("jahit_cards")
    .update({ status: "done", done_at: now, updated_at: now })
    .in("id", cardIds);
  if (error) throw error;

  logHistory({
    action: "jahit-tandai-selesai",
    category: "produksi",
    kode,
    nama,
    snapshot: { status: "done", kartu: cardIds.length },
  }).catch(() => {});
}
