import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { stokByLocation } from "./stok.ts";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

const handler = createActionHandler<SupabaseClient>(
  {
    "by-location": (input, { supabase }) => stokByLocation(supabase, input),
  },
  getClient,
);

Deno.serve(handler);
