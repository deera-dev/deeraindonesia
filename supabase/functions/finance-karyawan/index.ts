import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { parseListInput, parseSaveInput, parseSetAktifInput } from "./karyawan.ts";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

async function requireUser(supabase: SupabaseClient) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Sesi login sudah habis. Keluar lalu masuk lagi.");
}

async function listKaryawan(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const { onlyActive } = parseListInput(raw);
  let query = supabase.from("karyawan").select("*");
  if (onlyActive) query = query.eq("aktif", true);
  const { data, error } = await query.order("tim").order("nama");
  if (error) throw error;
  return data ?? [];
}

async function saveKaryawan(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const { id, payload } = parseSaveInput(raw);
  const { error } = id
    ? await supabase.from("karyawan").update(payload).eq("id", id)
    : await supabase.from("karyawan").insert(payload);
  if (error) throw error;
  return { ok: true };
}

async function setAktif(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const { id, aktif } = parseSetAktifInput(raw);
  const { error } = await supabase.from("karyawan").update({ aktif }).eq("id", id);
  if (error) throw error;
  return { ok: true };
}

const handler = createActionHandler(
  {
    list: (input, { supabase }) => listKaryawan(supabase, input),
    save: (input, { supabase }) => saveKaryawan(supabase, input),
    "set-aktif": (input, { supabase }) => setAktif(supabase, input),
  },
  getClient,
);

Deno.serve(handler);
