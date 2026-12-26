import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { signedIn } from "../_shared/auth.ts";
import { cancelKeep, createKeep, listKeep, markDelivered, markPaid, updateKeep } from "./keep.ts";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

const handler = createActionHandler<SupabaseClient>(
  {
    list: signedIn(listKeep),
    create: signedIn(createKeep),
    update: signedIn(updateKeep),
    "mark-paid": signedIn(markPaid),
    cancel: signedIn(cancelKeep),
    "mark-delivered": signedIn(markDelivered),
  },
  getClient,
);

Deno.serve(handler);
