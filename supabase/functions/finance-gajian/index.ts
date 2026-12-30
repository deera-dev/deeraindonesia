import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import {
  addCounts,
  currentCards,
  cutTotal,
  dbError,
  finishedTotal,
  type IntakeBatch,
  type IntakeCard,
  type IntakeCheck,
  listQueryFor,
  parseGajianId,
  parseId,
  parseIntakeChecks,
  parseKancingCandidates,
  parseKodes,
  parseOptionalKode,
  parseRemoveTeamInput,
  parseSaveRequestInput,
  parseSaveTeamInput,
  pickKancingUpdates,
  rincianQueryFor,
  sumUpah,
  tableFor,
  uniqueKaryawanIds,
} from "./gajian.ts";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

async function requireUser(supabase: SupabaseClient) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Sesi login sudah habis. Keluar lalu masuk lagi.");
}

async function saveTeam(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const { team, id, payload } = parseSaveTeamInput(raw);
  const table = tableFor(team);
  const { data, error } = id
    ? await supabase.from(table).update(payload).eq("id", id).select("id").maybeSingle()
    : await supabase.from(table).insert(payload).select("id").single();
  if (error) throw dbError(error);
  const savedId = (data as { id?: string } | null)?.id;
  if (!savedId) throw new Error("Data gaji tidak ditemukan. Muat ulang halaman lalu coba lagi.");
  return { id: savedId };
}

async function removeTeam(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const { team, id } = parseRemoveTeamInput(raw);
  const { error } = await supabase.from(tableFor(team)).delete().eq("id", id);
  if (error) throw dbError(error);
  return { ok: true };
}

async function saveRequest(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const { gajianId, update } = parseSaveRequestInput(raw);
  const { error } = await supabase.from("gajian_minggu").update(update).eq("id", gajianId);
  if (error) throw dbError(error);
  return { ok: true };
}

async function syncKancingHpp(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const candidates = parseKancingCandidates(raw);
  if (candidates.length === 0) return { updated: [] };
  const { data, error } = await supabase
    .from("hpp_template")
    .select("kode_produk, kancing_qty")
    .in(
      "kode_produk",
      candidates.map((c) => c.kode_produk),
    );
  if (error) throw dbError(error);
  const updates = pickKancingUpdates(candidates, data ?? []);
  for (const u of updates) {
    const { error: updErr } = await supabase
      .from("hpp_template")
      .update({ kancing_qty: u.kancing })
      .eq("kode_produk", u.kode_produk);
    if (updErr) throw dbError(updErr);
  }
  return { updated: updates.map((u) => u.kode_produk) };
}

type Rows<T = Record<string, unknown>> = {
  data: T[] | null;
  error: { code?: string; message?: string } | null;
};

function rowsOrThrow<T>(res: Rows<T>): T[] {
  if (res.error) throw dbError(res.error);
  return res.data ?? [];
}

async function listPeriode(supabase: SupabaseClient) {
  await requireUser(supabase);
  return rowsOrThrow(
    await supabase.from("gajian_minggu").select("*").order("tanggal_sabtu", { ascending: false }),
  );
}

async function getPeriode(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const id = parseId((raw as { id?: unknown } | null)?.id, "Periode gajian tidak ditemukan.");
  const { data, error } = await supabase
    .from("gajian_minggu")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw dbError(error);
  if (!data) throw new Error("Periode gajian tidak ditemukan.");
  return data;
}

async function teamRows(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const q = listQueryFor(raw);
  return rowsOrThrow(
    await supabase.from(q.table).select(q.select).eq("gajian_id", q.gajianId).order("created_at"),
  );
}

async function rincianRows(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const q = rincianQueryFor(raw);
  return rowsOrThrow(await supabase.from(q.table).select(q.select).eq("gajian_id", q.gajianId));
}

async function getFinishing(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const gajianId = parseGajianId(raw);
  const { data, error } = await supabase
    .from("gaji_finishing")
    .select("*")
    .eq("gajian_id", gajianId)
    .maybeSingle();
  if (error) throw dbError(error);
  return data ?? null;
}

const TOTAL_TABLES = [
  ["potong", "gaji_potong"],
  ["jahit", "gaji_jahit"],
  ["finishing", "gaji_finishing"],
  ["qa", "gaji_qc"],
  ["kreatif", "gaji_kreatif"],
  ["cmt", "gaji_cmt"],
] as const;

async function totals(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const gajianId = parseGajianId(raw);
  const results = await Promise.all(
    TOTAL_TABLES.map(([, table]) =>
      supabase.from(table).select("total_upah").eq("gajian_id", gajianId),
    ),
  );
  const out: Record<string, number> = {};
  TOTAL_TABLES.forEach(([key], i) => {
    out[key] = sumUpah(rowsOrThrow(results[i] as Rows<{ total_upah: number | null }>));
  });
  return out;
}

async function karyawanIds(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const gajianId = parseGajianId(raw);
  const tables = ["gaji_potong", "gaji_jahit", "gaji_qc", "gaji_kreatif", "gaji_finishing"];
  const results = await Promise.all(
    tables.map((t) => supabase.from(t).select("karyawan_id").eq("gajian_id", gajianId)),
  );
  return uniqueKaryawanIds(
    results.map((r) => rowsOrThrow(r as Rows<{ karyawan_id: string | null }>)),
  );
}

async function jahitCard(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const id = parseId((raw as { id?: unknown } | null)?.id, "Kartu jahit tidak ditemukan.");
  const { data, error } = await supabase
    .from("jahit_cards")
    .select("*, produksi_batch(upah_jahit, tukang_potong_nama)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw dbError(error);
  return data ?? null;
}

async function jahitSetoran(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const karyawanId = parseId(
    (raw as { karyawanId?: unknown } | null)?.karyawanId,
    "Pilih karyawan.",
  );
  const { data, error } = await supabase
    .from("jahit_cards")
    .select("*, produksi_batch(upah_jahit, tukang_potong_nama)")
    .eq("karyawan_id", karyawanId)
    .eq("status", "ready_finishing")
    .is("gajian_jahit_id", null)
    .is("cmt_jahit_kirim_id", null)
    .order("created_at");
  if (error) throw dbError(error);
  return data ?? [];
}

async function soldSummary(supabase: SupabaseClient) {
  const [sold, sent] = await Promise.all([
    supabase.rpc("get_sold_summary_by_variant"),
    supabase.rpc("get_keep_terkirim_summary_by_variant"),
  ]);
  const error = sold.error ?? sent.error;
  if (error) throw dbError(error);
  return addCounts(sold.data, sent.data);
}

async function reconciliationData(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const kodes = parseKodes(raw);
  if (kodes.length === 0) return { soldMap: {}, byKode: {} };
  const rawId = (raw as { gajianFinishingId?: unknown } | null)?.gajianFinishingId;
  const finishingId = rawId ? parseId(rawId) : null;
  const [soldMap, finishing] = await Promise.all([
    soldSummary(supabase),
    supabase.from("gaji_finishing").select("items").then(rowsOrThrow),
  ]);
  const byKode: Record<string, Record<string, unknown>> = {};
  for (const kode of kodes) {
    const [cardsRes, cmtRes, stokRes, batchRes, loggedRes] = await Promise.all([
      supabase
        .from("jahit_cards")
        .select("*, stok_masuk_log(id)")
        .eq("kode_produk", kode)
        .order("created_at"),
      supabase
        .from("cmt_jahit_kirim")
        .select("*, stok_masuk_log(id)")
        .eq("kode_produk", kode)
        .eq("status", "setor")
        .order("created_at"),
      supabase.from("stok_warna").select("*").eq("kode", kode),
      supabase.from("produksi_batch").select("id, sizes").eq("kode_produk", kode),
      finishingId
        ? supabase
            .from("stok_masuk_log")
            .select("qty_kartu")
            .eq("gajian_finishing_id", finishingId)
            .eq("kode", kode)
        : { data: [], error: null },
    ]);
    const batches = rowsOrThrow(batchRes) as IntakeBatch[];
    const cmt = rowsOrThrow(cmtRes) as { stok_masuk_log?: unknown[] | null }[];
    byKode[kode] = {
      cards: currentCards(rowsOrThrow(cardsRes) as IntakeCard[], batches).filter(
        (c) => !c.cmt_jahit_kirim_id,
      ),
      cmt: cmt.filter((r) => !r.stok_masuk_log?.length),
      stok: rowsOrThrow(stokRes),
      finished: finishedTotal(finishing, kode),
      cut: cutTotal(batches),
      loggedHere: (rowsOrThrow(loggedRes) as { qty_kartu?: number | null }[]).reduce(
        (sum, r) => sum + (Number(r.qty_kartu) || 0),
        0,
      ),
    };
  }
  return { soldMap, byKode };
}

async function stokMasukLog(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const kode = parseOptionalKode(raw);
  if (!kode) return [];
  return rowsOrThrow(
    await supabase
      .from("stok_masuk_log")
      .select("size, warna, qty_kartu, created_at")
      .eq("kode", kode)
      .order("created_at", { ascending: false }),
  );
}

async function intakeData(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const kodes = parseKodes(raw);
  if (kodes.length === 0) return { soldMap: {}, stok: [] };
  const [soldMap, stokRes] = await Promise.all([
    soldSummary(supabase),
    supabase.from("stok_warna").select("*").in("kode", kodes),
  ]);
  return { soldMap, stok: rowsOrThrow(stokRes) };
}

async function isLogged(
  supabase: SupabaseClient,
  row: IntakeCheck,
  gajianFinishingId: string | null,
): Promise<boolean> {
  let q = supabase.from("stok_masuk_log").select("id");
  if (row.cardId) q = q.eq("jahit_card_id", row.cardId);
  else if (row.cmtKirimId) q = q.eq("cmt_jahit_kirim_id", row.cmtKirimId);
  else if (gajianFinishingId)
    q = q
      .eq("gajian_finishing_id", gajianFinishingId)
      .eq("kode", row.kode)
      .eq("size", row.size)
      .eq("warna", row.warna);
  else return false;
  return rowsOrThrow(await q.limit(1)).length > 0;
}

async function intakeLogged(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const { gajianFinishingId, rows } = parseIntakeChecks(raw);
  const out: boolean[] = [];
  for (const row of rows) out.push(await isLogged(supabase, row, gajianFinishingId));
  return out;
}

async function pendingCmt(supabase: SupabaseClient) {
  await requireUser(supabase);
  const [jahitRes, fullRes] = await Promise.all([
    supabase
      .from("cmt_jahit_kirim")
      .select("*")
      .in("status", ["setor", "selesai"])
      .is("gaji_cmt_id", null)
      .eq("dibayar_langsung", false)
      .order("created_at"),
    supabase.from("cmt_setoran_full").select("*").is("gaji_cmt_id", null).order("created_at"),
  ]);
  return { jahitRows: rowsOrThrow(jahitRes), fullRows: rowsOrThrow(fullRes) };
}

async function lookups(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const name = (raw as { name?: unknown } | null)?.name;
  switch (name) {
    case "produk":
      return rowsOrThrow(
        await supabase.from("products").select("kode, variants, warna").order("kode"),
      );
    case "upah-jahit-batch":
      return rowsOrThrow(
        await supabase
          .from("produksi_batch")
          .select("kode_produk, upah_jahit, tanggal_produksi, created_at")
          .order("tanggal_produksi", { ascending: false })
          .order("created_at", { ascending: false }),
      );
    case "upah-jahit-history":
      return rowsOrThrow(
        await supabase
          .from("gaji_jahit")
          .select("kartu_items, created_at")
          .order("created_at", { ascending: false }),
      );
    case "produksi-sizes":
      return rowsOrThrow(await supabase.from("produksi_batch").select("kode_produk, sizes"));
    case "cmt-vendor":
      return rowsOrThrow(await supabase.from("cmt_vendor").select("nama").order("nama"));
    case "kancing-hpp":
      return rowsOrThrow(await supabase.from("hpp_template").select("kode_produk, kancing_qty"));
    default:
      throw new Error("Data yang diminta tidak dikenal.");
  }
}

const handler = createActionHandler(
  {
    "save-team": (input, { supabase }) => saveTeam(supabase, input),
    "remove-team": (input, { supabase }) => removeTeam(supabase, input),
    "save-request": (input, { supabase }) => saveRequest(supabase, input),
    "sync-kancing-hpp": (input, { supabase }) => syncKancingHpp(supabase, input),
    "list-periode": (_input, { supabase }) => listPeriode(supabase),
    "get-periode": (input, { supabase }) => getPeriode(supabase, input),
    "team-rows": (input, { supabase }) => teamRows(supabase, input),
    "rincian-rows": (input, { supabase }) => rincianRows(supabase, input),
    "get-finishing": (input, { supabase }) => getFinishing(supabase, input),
    totals: (input, { supabase }) => totals(supabase, input),
    "karyawan-ids": (input, { supabase }) => karyawanIds(supabase, input),
    "jahit-card": (input, { supabase }) => jahitCard(supabase, input),
    "jahit-setoran": (input, { supabase }) => jahitSetoran(supabase, input),
    "reconciliation-data": (input, { supabase }) => reconciliationData(supabase, input),
    "stok-masuk-log": (input, { supabase }) => stokMasukLog(supabase, input),
    "intake-data": (input, { supabase }) => intakeData(supabase, input),
    "intake-logged": (input, { supabase }) => intakeLogged(supabase, input),
    "pending-cmt": (_input, { supabase }) => pendingCmt(supabase),
    lookup: (input, { supabase }) => lookups(supabase, input),
  },
  getClient,
);

Deno.serve(handler);
