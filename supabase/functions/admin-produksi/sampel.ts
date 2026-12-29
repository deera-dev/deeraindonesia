import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { getActor } from "../_shared/actor.ts";
import { logHistory } from "../_shared/history.ts";
import { asRaw, text } from "../_shared/input.ts";

type Row = Record<string, unknown>;

function sampelId(value: unknown) {
  return text(value, "Sampel tidak ditemukan.");
}

async function patchSampel(db: SupabaseClient, id: unknown, patch: Row) {
  const { error } = await db.from("sampel").update(patch).eq("id", sampelId(id));
  if (error) throw error;
}

async function rpc(db: SupabaseClient, name: string, args: Row) {
  const { data, error } = await db.rpc(name, args);
  if (error) throw new Error(error.message);
  return data;
}

const label = (r: Row) => ({ kode: String(r.nomor ?? ""), nama: String(r.nama ?? "") });

export async function list(db: SupabaseClient) {
  const { data } = await db.from("sampel").select("*").order("created_at", { ascending: false });
  return data ?? [];
}

export async function update(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  await patchSampel(db, r.id, {
    nama: r.nama,
    tanggal: r.tanggal,
    foto: r.foto,
    updated_at: new Date().toISOString(),
  });
  await logHistory(db, {
    action: "sampel-edit",
    category: "produksi",
    ...label(r),
    snapshot: { nama: r.nama, tanggal: r.tanggal, foto: r.foto },
  });
  return { ok: true };
}

export function createPlanning(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const repeat = r.repeat ? asRaw(r.repeat) : null;
  return rpc(db, "create_sampel_planning", {
    p_nomor: text(r.nomor, "Nomor sampel wajib diisi."),
    p_nama: r.nama,
    p_tanggal: r.tanggal,
    p_bahan_foto_url: r.bahanFotoUrl || null,
    p_model_foto_urls: r.modelFotoUrls ?? [],
    p_bahan_items: r.bahanItems ?? [],
    p_urutan: r.urutan ?? 0,
    p_is_repeat: !!repeat,
    p_repeat_dari_id: repeat?.id ?? null,
    p_repeat_dari_kode: repeat?.kode ?? null,
  });
}

export async function updatePlanning(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const patch = {
    nama: r.nama,
    tanggal: r.tanggal,
    model_foto: r.modelFotoUrls ?? [],
    bahan_items: r.bahanItems ?? [],
    bahan_foto: null,
    updated_at: new Date().toISOString(),
  };
  await patchSampel(db, r.id, patch);
  await logHistory(db, {
    action: "sampel-planning-edit",
    category: "produksi",
    ...label(r),
    snapshot: patch,
  });
  return { ok: true };
}

export async function reorderPlanning(db: SupabaseClient, raw: unknown) {
  const updates = asRaw(raw).updates;
  if (!Array.isArray(updates) || updates.length === 0) return { ok: true };
  await rpc(db, "reorder_sampel_planning", { p_updates: updates });
  return { ok: true };
}

export async function markDibuat(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  await patchSampel(db, r.id, {
    status: "draft",
    foto: r.foto,
    updated_at: new Date().toISOString(),
  });
  await logHistory(db, {
    action: "sampel-tandai-dibuat",
    category: "produksi",
    ...label(r),
    snapshot: { status: "draft", foto: r.foto },
    before: { status: "planning" },
  });
  return { ok: true };
}

export function previousStepPatch(sampel: Row, now: string) {
  if (sampel.status === "approved" && sampel.wo_selesai_at) {
    return { step: "approved", patch: { wo_selesai_at: null } as Row };
  }
  if (sampel.status === "approved") {
    const hasFoto = Array.isArray(sampel.foto) && sampel.foto.length > 0;
    const base = {
      approved_by: null,
      approved_at: null,
      perubahan: null,
      sesuai_sampel: null,
      wo_selesai_at: null,
    };
    return hasFoto
      ? { step: "draft", patch: { ...base, status: "draft" } as Row }
      : {
          step: "draft",
          patch: { ...base, status: "planning", wo_sampel_at: sampel.wo_sampel_at ?? now } as Row,
        };
  }
  if (sampel.status === "draft" || (sampel.status === "planning" && sampel.wo_sampel_at)) {
    return { step: "planning", patch: { status: "planning", wo_sampel_at: null } as Row };
  }
  return null;
}

export async function mundurStep(db: SupabaseClient, raw: unknown) {
  const id = sampelId(asRaw(raw).id);
  const { data, error } = await db
    .from("sampel")
    .select("id, nomor, nama, status, foto, wo_selesai_at, wo_sampel_at")
    .eq("id", id)
    .single();
  if (error || !data) throw new Error("Sampel tidak ditemukan.");
  const sampel = data as Row;
  const now = new Date().toISOString();
  const plan = previousStepPatch(sampel, now);
  if (!plan) return null;
  await patchSampel(db, id, { ...plan.patch, updated_at: now });
  await logHistory(db, {
    action: "sampel-mundur-step",
    category: "produksi",
    ...label(sampel),
    snapshot: { step: plan.step },
    before: { status: sampel.status },
  });
  return plan.step;
}

export async function woSelesai(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const now = new Date().toISOString();
  const selesai = r.selesai === true;
  await patchSampel(db, r.id, { wo_selesai_at: selesai ? now : null, updated_at: now });
  await logHistory(db, {
    action: selesai ? "sampel-wo-selesai" : "sampel-wo-batal-selesai",
    category: "produksi",
    ...label(r),
    snapshot: { wo_selesai_at: selesai ? now : null },
  });
  return { ok: true };
}

export async function approveRepeat(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  await rpc(db, "approve_sampel_repeat", {
    p_id: sampelId(r.id),
    p_foto: r.foto ?? [],
    p_catatan: r.catatan || null,
  });
  return { ok: true };
}

const STATUS: Record<string, string> = { approve: "approved", ditahan: "ditahan" };

export async function batchDecisions(db: SupabaseClient, raw: unknown) {
  const list = asRaw(raw).decisions;
  const decisions = (Array.isArray(list) ? list : []).map(asRaw).filter((d) => d.choice != null);
  if (decisions.length === 0) return { ok: true };
  await rpc(db, "save_batch_decisions_sampel", {
    p_decisions: decisions.map((d) => ({
      id: sampelId(d.id),
      choice: d.choice,
      catatan: d.catatan || null,
      alasan: d.alasan || null,
    })),
  });
  const actor = await getActor(db);
  await Promise.allSettled(
    decisions.map((d) =>
      db.functions.invoke("notify-sampel-status", {
        body: {
          sampelId: d.id,
          sampelNomor: d.nomor,
          sampelNama: d.nama,
          newStatus: STATUS[String(d.choice)] ?? "rejected",
          creatorEmail: d.createdBy,
          actorEmail: actor.email,
        },
      }),
    ),
  );
  return { ok: true };
}

export async function togglePinned(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  await patchSampel(db, r.id, { pinned: r.pinned === true });
  return { ok: true };
}

export async function woDraft(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  await patchSampel(db, r.id, { wo_sizes: r.sizes ?? [], wo_catatan_zona: r.zonaCatatan ?? null });
  return { ok: true };
}

export async function woLog(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const sampel = asRaw(r.sampel);
  const patch: Row = { wo_sizes: r.sizes ?? [], wo_catatan_zona: r.zonaCatatan ?? null };
  if (sampel.status === "planning" && !sampel.wo_sampel_at) {
    patch.wo_sampel_at = new Date().toISOString();
  }
  await patchSampel(db, sampel.id, patch);
  await logHistory(db, {
    action: "sampel-wo-buat",
    category: "produksi",
    ...label(sampel),
    snapshot: { sizes: r.sizes ?? [], zonaCatatan: patch.wo_catatan_zona },
  });
  return { ok: true };
}

export async function remove(db: SupabaseClient, raw: unknown) {
  const { error } = await db
    .from("sampel")
    .delete()
    .eq("id", sampelId(asRaw(raw).id));
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function produksiOf(db: SupabaseClient, raw: unknown) {
  const id = sampelId(asRaw(raw).id);
  const empty = { batches: [] as Row[], jahit: { total: 0, disetor: 0, selesai: 0, diCmt: 0 } };
  const { data: batches, error } = await db
    .from("produksi_batch")
    .select("id, batch_no, kode_produk, total_kain, tanggal_produksi")
    .eq("sampel_id", id)
    .order("tanggal_produksi", { ascending: true });
  if (error || !batches?.length) return empty;
  const { data: cards } = await db
    .from("jahit_cards")
    .select("qty, status, cmt_jahit_kirim_id")
    .in(
      "batch_id",
      batches.map((b: Row) => b.id),
    );
  const jahit = { ...empty.jahit };
  for (const c of (cards ?? []) as Row[]) {
    const q = Number(c.qty) || 0;
    jahit.total += q;
    if (c.status === "done") jahit.selesai += q;
    else if (c.status === "ready_finishing") jahit.disetor += q;
    else if (c.cmt_jahit_kirim_id) jahit.diCmt += q;
  }
  return { batches, jahit };
}
