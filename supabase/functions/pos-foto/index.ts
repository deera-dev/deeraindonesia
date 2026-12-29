import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { signedIn } from "../_shared/auth.ts";
import { kolasePilihan, productPhotos } from "./foto.ts";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

const handler = createActionHandler<SupabaseClient>(
  {
    "product-photos": signedIn(productPhotos),
    kolase: signedIn(kolasePilihan),
  },
  getClient,
);

Deno.serve(handler);
