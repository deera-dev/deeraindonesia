import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { signedIn } from "../_shared/auth.ts";
import * as bahan from "./bahan.ts";
import * as hpp from "./hpp.ts";
import * as jahit from "./jahit.ts";
import * as record from "./record.ts";
import * as sampel from "./sampel.ts";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

const handler = createActionHandler<SupabaseClient>(
  {
    "hpp-templates": signedIn(hpp.hppTemplates),
    "hpp-config": signedIn(hpp.hppConfig),
    "hpp-config-rows": signedIn(hpp.hppConfigRows),
    "hpp-bahan-options": signedIn(hpp.bahanOptions),
    "hpp-save-templates": signedIn(hpp.saveTemplates),
    "hpp-delete-template": signedIn(hpp.deleteTemplate),
    "hpp-seed-bahan": signedIn(hpp.seedTemplateBahan),
    "hpp-save-config": signedIn(hpp.saveConfigValue),

    "batch-list": signedIn(record.batches),
    "batch-karyawan-potong": signedIn(record.karyawanPotong),
    "batch-hpp-template": signedIn(record.hppTemplate),
    "batch-resync-bahan": signedIn(record.resyncBahan),
    "batch-create": signedIn(record.createBatch),
    "batch-update": signedIn(record.updateBatch),

    "bahan-list": signedIn(bahan.bahanItems),
    "bahan-save": signedIn(bahan.saveBahan),
    "bahan-toggle-lunas": signedIn(bahan.toggleLunas),
    "bahan-delete": signedIn(bahan.deleteBahan),
    "bahan-stok": signedIn(bahan.stokBahan),
    "bahan-dupes": signedIn(bahan.detectDupes),
    "bahan-merge-dupes": signedIn(bahan.mergeDupes),

    "jahit-cards": signedIn(jahit.cards),
    "jahit-done-cards": signedIn(jahit.doneCards),
    "jahit-karyawan": signedIn(jahit.karyawanJahit),
    "jahit-card": signedIn(jahit.cardById),
    "jahit-set-tukang-potong": signedIn(jahit.setTukangPotong),
    "jahit-sync-batch": signedIn(jahit.syncBatchCards),
    "jahit-rename-batch": signedIn(jahit.renameBatchCards),
    "jahit-assign": signedIn(jahit.assignCards),
    "jahit-receive": signedIn(jahit.receiveCard),
    "jahit-unassign": signedIn(jahit.unassignCard),
    "jahit-done": signedIn(jahit.markDone),

    "sampel-list": signedIn(sampel.list),
    "sampel-update": signedIn(sampel.update),
    "sampel-create-planning": signedIn(sampel.createPlanning),
    "sampel-update-planning": signedIn(sampel.updatePlanning),
    "sampel-reorder": signedIn(sampel.reorderPlanning),
    "sampel-dibuat": signedIn(sampel.markDibuat),
    "sampel-mundur": signedIn(sampel.mundurStep),
    "sampel-wo-selesai": signedIn(sampel.woSelesai),
    "sampel-approve-repeat": signedIn(sampel.approveRepeat),
    "sampel-decisions": signedIn(sampel.batchDecisions),
    "sampel-pin": signedIn(sampel.togglePinned),
    "sampel-wo-draft": signedIn(sampel.woDraft),
    "sampel-wo-log": signedIn(sampel.woLog),
    "sampel-delete": signedIn(sampel.remove),
    "sampel-produksi": signedIn(sampel.produksiOf),
  },
  getClient,
);

Deno.serve(handler);
