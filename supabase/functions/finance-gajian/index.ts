import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import {
  dbError,
  parseKancingCandidates,
  parseRemoveTeamInput,
  parseSaveRequestInput,
  parseSaveTeamInput,
  pickKancingUpdates,
  tableFor,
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

const handler = createActionHandler(
  {
    "save-team": (input, { supabase }) => saveTeam(supabase, input),
    "remove-team": (input, { supabase }) => removeTeam(supabase, input),
    "save-request": (input, { supabase }) => saveRequest(supabase, input),
    "sync-kancing-hpp": (input, { supabase }) => syncKancingHpp(supabase, input),
  },
  getClient,
);

Deno.serve(handler);
