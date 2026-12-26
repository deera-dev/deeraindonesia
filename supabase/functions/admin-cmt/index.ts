import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { signedIn } from "../_shared/auth.ts";
import * as cmt from "./cmt.ts";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

const handler = createActionHandler<SupabaseClient>(
  {
    "jahit-kirim": signedIn(cmt.jahitKirim),
    "available-potongan": signedIn(cmt.availablePotongan),
    "update-harga-upah": signedIn(cmt.updateHargaUpah),
    "create-kirim": signedIn(cmt.createKirim),
    "setor-kirim": signedIn(cmt.setorKirim),
    "update-qty": signedIn(cmt.updateQtyRows),
    "resync-qty": signedIn(cmt.resyncKirimQty),
    "batal-kirim": signedIn(cmt.batalKirim),
    "update-kirim": signedIn(cmt.updateKirim),
    "dibayar-langsung": signedIn(cmt.dibayarLangsung),
    "setoran-full": signedIn(cmt.setoranFull),
    "create-setoran-full": signedIn(cmt.createSetoranFull),
    "full-kirim": signedIn(cmt.fullKirim),
    "create-full-kirim": signedIn(cmt.createFullKirim),
    "delete-full-kirim": signedIn(cmt.deleteFullKirim),
    kasbon: signedIn(cmt.kasbon),
    "create-kasbon": signedIn(cmt.createKasbon),
    "delete-kasbon": signedIn(cmt.deleteKasbon),
    "gaji-finalized-ids": signedIn(cmt.gajiFinalizedIds),
    "vendor-sources": signedIn(cmt.vendorSources),
    "save-vendor": signedIn(cmt.saveVendor),
  },
  getClient,
);

Deno.serve(handler);
