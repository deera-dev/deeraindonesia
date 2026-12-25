import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { parseApp, toLatest } from "./latest.ts";

function getClient(_req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
}

async function latest(supabase: SupabaseClient, input: unknown) {
  const { data, error } = await supabase.rpc("get_app_version", { p_app: parseApp(input) });
  if (error) throw error;
  return toLatest(data);
}

const handler = createActionHandler<SupabaseClient>(
  {
    latest: (input, { supabase }) => latest(supabase, input),
  },
  getClient,
);

Deno.serve(handler);
