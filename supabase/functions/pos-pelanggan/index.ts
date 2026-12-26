import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { signedIn } from "../_shared/auth.ts";
import {
  addPelanggan,
  deletePelanggan,
  salesByBuyer,
  salesByPelanggan,
  updatePelanggan,
} from "./pelanggan.ts";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

const handler = createActionHandler<SupabaseClient>(
  {
    "sales-by-pelanggan": signedIn(salesByPelanggan),
    "sales-by-buyer": signedIn(salesByBuyer),
    add: signedIn(addPelanggan),
    update: signedIn(updatePelanggan),
    delete: signedIn(deletePelanggan),
  },
  getClient,
);

Deno.serve(handler);
