import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import {
  benarkanSumber,
  bukuPotongan,
  createPengiriman,
  deletePengiriman,
  listPengiriman,
  moveLokasi,
  pasarRestock,
  requireUser,
  saveExpected,
  updatePengiriman,
} from "./stok.ts";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

type Run = (db: SupabaseClient, input: unknown) => unknown;

function signedIn(run: Run) {
  return async (input: unknown, { supabase }: { supabase: SupabaseClient }) => {
    await requireUser(supabase);
    return run(supabase, input);
  };
}

const handler = createActionHandler<SupabaseClient>(
  {
    "pasar-restock": signedIn(pasarRestock),
    "move-lokasi": signedIn(moveLokasi),
    "buku-potongan": signedIn(bukuPotongan),
    "save-expected": signedIn(saveExpected),
    "benarkan-sumber": signedIn(benarkanSumber),
    "pengiriman-list": signedIn(listPengiriman),
    "pengiriman-create": signedIn(createPengiriman),
    "pengiriman-update": signedIn(updatePengiriman),
    "pengiriman-delete": signedIn(deletePengiriman),
  },
  getClient,
);

Deno.serve(handler);
