import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { listProfiles, upsertOwnProfile } from "./profiles.ts";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

const handler = createActionHandler<SupabaseClient>(
  {
    list: (_input, { supabase }) => listProfiles(supabase),
    upsert: (input, { supabase }) => upsertOwnProfile(supabase, input),
  },
  getClient,
);

Deno.serve(handler);
