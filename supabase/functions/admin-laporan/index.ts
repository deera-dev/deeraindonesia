import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { signedIn } from "../_shared/auth.ts";
import { analytics, tagihanJatuhTempo } from "./analytics.ts";
import * as laporan from "./laporan.ts";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

const handler = createActionHandler<SupabaseClient>(
  {
    analytics: signedIn(analytics),
    "tagihan-jatuh-tempo": signedIn(tagihanJatuhTempo),
    "history-list": signedIn(laporan.historyList),
    "history-by-kode": signedIn(laporan.historyByKode),
    "history-delete": signedIn(laporan.historyDelete),
    "notif-list": signedIn(laporan.notifList),
    "notif-seen": signedIn(laporan.notifSeen),
    "notif-read": signedIn(laporan.notifRead),
    "visit-stats": signedIn(laporan.visitStats),
    "bep-sources": signedIn(laporan.bepSources),
    "bep-save-biaya": signedIn(laporan.bepSaveBiaya),
    "keuangan-sales": signedIn(laporan.keuanganSales),
  },
  getClient,
);

Deno.serve(handler);
