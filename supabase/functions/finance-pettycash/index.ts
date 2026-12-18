import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { parseId, parseSaveInput } from "./pettycash.ts";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

async function requireUser(supabase: SupabaseClient) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Sesi login sudah habis. Keluar lalu masuk lagi.");
}

async function listPettycash(supabase: SupabaseClient) {
  await requireUser(supabase);
  const { data, error } = await supabase
    .from("pettycash")
    .select("*")
    .order("tanggal", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

async function savePettycash(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const { id, payload } = parseSaveInput(raw);
  const { error } = id
    ? await supabase.from("pettycash").update(payload).eq("id", id)
    : await supabase.from("pettycash").insert(payload);
  if (error) throw error;
  return { ok: true };
}

async function removePettycash(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const id = parseId(raw);
  const { error } = await supabase.from("pettycash").delete().eq("id", id);
  if (error) throw error;
  return { ok: true };
}

const handler = createActionHandler(
  {
    list: (_input, { supabase }) => listPettycash(supabase),
    save: (input, { supabase }) => savePettycash(supabase, input),
    remove: (input, { supabase }) => removePettycash(supabase, input),
  },
  getClient,
);

Deno.serve(handler);
