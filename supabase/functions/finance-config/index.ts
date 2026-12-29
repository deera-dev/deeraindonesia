import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { parseSaveInput, toConfigRows } from "./config.ts";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

async function requireUser(supabase: SupabaseClient) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Sesi login sudah habis. Keluar lalu masuk lagi.");
}

async function listConfig(supabase: SupabaseClient) {
  await requireUser(supabase);
  const { data, error } = await supabase.from("finance_config").select("key, nilai");
  if (error) throw error;
  return toConfigRows(data);
}

async function saveConfig(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const { key, nilai } = parseSaveInput(raw);
  const { error } = await supabase
    .from("finance_config")
    .upsert({ key, nilai, updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (error) throw error;
  return { ok: true };
}

const handler = createActionHandler(
  {
    list: (_input, { supabase }) => listConfig(supabase),
    save: (input, { supabase }) => saveConfig(supabase, input),
  },
  getClient,
);

Deno.serve(handler);
